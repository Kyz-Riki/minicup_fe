import React, { useState } from 'react';
import { Award, Medal, Network, Printer, Trophy, ZoomIn, ZoomOut } from 'lucide-react';
import GradeBadge from './GradeBadge.jsx';
import {
  KO_ROUND_LABELS,
  formatDateTimeLabel,
  getParticipantLabel,
} from '../utils/formatters.js';

const CARD_W = 210;
const CARD_H = 86;
const POOL_W = 214;
const POOL_H = 104;
const POOL_GAP = 16;
const POOL_STEP = POOL_H + POOL_GAP;
const SLOT_A_OFFSET = -4;
const SLOT_B_OFFSET = 27;
const CENTER_W = 248;
const CONN_W = 38;
const HEADER_H = 38;
// Printable inner canvas box inside A4 Landscape (297x209.5mm minus 6mm page padding, header bar & inner padding at 96 DPI)
const PRINT_AVAIL_W = 1052;
const PRINT_AVAIL_H = 678;
const PRINT_MAX_SCALE = 1.35;

function isMatchSlotBye(match, slot) {
  const rawLabel = (slot === 'a' ? match.slot_a_label : match.slot_b_label) || '';
  if (rawLabel.trim().toUpperCase() === 'BYE') return true;
  if (!match.is_bye) return false;

  const otherLabel = (slot === 'a' ? match.slot_b_label : match.slot_a_label) || '';
  if (otherLabel.trim().toUpperCase() === 'BYE') return false;

  const participant = slot === 'a' ? match.participant_a : match.participant_b;
  const otherParticipant = slot === 'a' ? match.participant_b : match.participant_a;
  if (!participant && otherParticipant) return true;
  if (participant && !otherParticipant) return false;

  return slot === 'b';
}

function findPoolForMatchSlot(match, slot, poolsById, poolsSortedByNameLen) {
  const isA = slot === 'a';

  // 1. Explicit source_pool_*_id from Odoo API (when available)
  const sourcePoolId = isA ? match.source_pool_a_id : match.source_pool_b_id;
  if (sourcePoolId && poolsById.has(Number(sourcePoolId))) {
    return poolsById.get(Number(sourcePoolId));
  }

  // 2. Assigned participant's pool_id
  const participant = isA ? match.participant_a : match.participant_b;
  if (participant?.pool_id && poolsById.has(Number(participant.pool_id))) {
    return poolsById.get(Number(participant.pool_id));
  }

  // 3. Slot label matching pool name (e.g. "Juara Pool 2", "Runner-up Pool 5")
  const rawLabel = (isA ? match.slot_a_label : match.slot_b_label) || '';
  const label = rawLabel.trim();
  if (label && label.toUpperCase() !== 'BYE') {
    for (const pool of poolsSortedByNameLen) {
      const pName = (pool.name || '').trim();
      if (!pName) continue;
      const escaped = pName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
      if (regex.test(label)) {
        return pool;
      }
    }
  }

  // 4. Assigned participant's pool_name fallback
  if (participant?.pool_name) {
    const targetName = participant.pool_name.trim().toLowerCase();
    const matched = poolsSortedByNameLen.find(
      (p) => (p.name || '').trim().toLowerCase() === targetName
    );
    if (matched) return matched;
  }

  return null;
}

function resolveSidePoolLinks(sidePools, r0Matches, poolsById, poolsSortedByNameLen) {
  const linksByPoolId = new Map();
  if (!sidePools.length || !r0Matches.length) {
    return linksByPoolId;
  }

  const sidePoolIds = new Set(sidePools.map((p) => Number(p.id)));
  const claimedSlots = new Set();

  // Pass 1: Match explicitly via source_pool_id -> participant.pool_id -> slot_label
  r0Matches.forEach((match, matchIdx) => {
    ['a', 'b'].forEach((slot) => {
      if (isMatchSlotBye(match, slot)) return;
      const matchedPool = findPoolForMatchSlot(match, slot, poolsById, poolsSortedByNameLen);
      if (!matchedPool) return;
      claimedSlots.add(`${matchIdx}:${slot}`);
      const pid = Number(matchedPool.id);
      if (!sidePoolIds.has(pid)) return;
      if (!linksByPoolId.has(pid)) linksByPoolId.set(pid, []);
      linksByPoolId.get(pid).push({ matchIdx, slot });
    });
  });

  // Pass 2: Sequential fallback for unlinked pools using unclaimed non-BYE slots
  const unmatchedPools = sidePools.filter((p) => !linksByPoolId.has(Number(p.id)));
  if (unmatchedPools.length > 0) {
    const unclaimedSlots = [];
    r0Matches.forEach((match, matchIdx) => {
      ['a', 'b'].forEach((slot) => {
        if (isMatchSlotBye(match, slot)) return;
        const key = `${matchIdx}:${slot}`;
        if (!claimedSlots.has(key)) {
          unclaimedSlots.push({ matchIdx, slot });
        }
      });
    });

    unmatchedPools.forEach((pool, idx) => {
      if (idx < unclaimedSlots.length) {
        linksByPoolId.set(Number(pool.id), [unclaimedSlots[idx]]);
      }
    });
  }

  return linksByPoolId;
}

function getSlotOffsetY(slot) {
  return slot === 'b' ? SLOT_B_OFFSET : SLOT_A_OFFSET;
}

function buildSidePoolYMap(sidePools, linksByPoolId, getMatchCenterY, getEvenPoolCenterY) {
  const yMap = new Map();
  if (!sidePools.length) return yMap;

  const groupedByMatch = new Map();
  let allMatched = true;

  sidePools.forEach((pool, idx) => {
    const targets = linksByPoolId.get(Number(pool.id)) || [];
    if (!targets.length) {
      allMatched = false;
      return;
    }
    const primary = targets[0];
    if (!groupedByMatch.has(primary.matchIdx)) {
      groupedByMatch.set(primary.matchIdx, []);
    }
    groupedByMatch.get(primary.matchIdx).push({
      pool,
      slot: primary.slot,
      order: idx,
    });
  });

  if (allMatched && groupedByMatch.size > 0) {
    groupedByMatch.forEach((items, matchIdx) => {
      items.sort((a, b) => {
        if (a.slot !== b.slot) return a.slot === 'a' ? -1 : 1;
        return a.order - b.order;
      });
      const matchCenterY = getMatchCenterY(0, matchIdx);
      if (items.length === 1) {
        yMap.set(Number(items[0].pool.id), matchCenterY + getSlotOffsetY(items[0].slot));
      } else {
        items.forEach((item, j) => {
          const offset = (j - (items.length - 1) / 2) * POOL_STEP;
          yMap.set(Number(item.pool.id), matchCenterY + offset);
        });
      }
    });

    // Guard against any overlap or header clipping in unusual bracket shapes
    const sortedYs = [...yMap.values()].sort((a, b) => a - b);
    const hasClipping = sortedYs.length > 0 && sortedYs[0] - POOL_H / 2 < HEADER_H + 4;
    const hasOverlap = sortedYs.some((y, i) => i > 0 && y - sortedYs[i - 1] < POOL_H + 8);
    if (!hasClipping && !hasOverlap) {
      return yMap;
    }
    yMap.clear();
  }

  sidePools.forEach((pool, idx) => {
    yMap.set(Number(pool.id), getEvenPoolCenterY(idx, sidePools.length));
  });
  return yMap;
}

function MatchNodeCard({ match, isFinal = false, onSelectMatch }) {
  const paName = getParticipantLabel(match.participant_a, match.slot_a_label, match.is_bye);
  const pbName = getParticipantLabel(match.participant_b, match.slot_b_label, match.is_bye);
  const aWon = Boolean(match.winner_id && match.participant_a?.id === match.winner_id);
  const bWon = Boolean(match.winner_id && match.participant_b?.id === match.winner_id);
  const showScore = match.state === 'done' || match.state === 'in_progress';
  const scoreA = match.is_bye
    ? 'BYE'
    : match.scoring_type === 'set_based'
    ? match.sets_won_a
    : match.total_points_a;
  const scoreB = match.is_bye
    ? '-'
    : match.scoring_type === 'set_based'
    ? match.sets_won_b
    : match.total_points_b;

  const shortTime = match.match_date
    ? formatDateTimeLabel(match.match_date).split(', ')[1] || ''
    : '';

  return (
    <button
      type="button"
      onClick={() => onSelectMatch(match.id)}
      style={{ width: isFinal ? CENTER_W : CARD_W, height: CARD_H }}
      className={`group flex flex-col justify-between overflow-hidden rounded-xl border bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-crimson-700 hover:shadow-md ${
        isFinal
          ? 'border-2 border-gold-500 shadow-gold-200/60'
          : match.state === 'in_progress'
          ? 'border-2 border-crimson-600 ring-2 ring-crimson-100'
          : match.state === 'done'
          ? 'border-olive-700/45'
          : 'border-cream-300'
      }`}
    >
      {/* Card Top Meta Strip */}
      <div
        className={`flex h-6 shrink-0 items-center justify-between gap-1 px-2 text-[10px] font-bold ${
          isFinal
            ? 'bg-gradient-to-r from-gold-400 to-gold-300 text-olive-950'
            : 'border-b border-cream-200 bg-cream-100 text-olive-700'
        }`}
      >
        <div className="flex items-center gap-1 truncate">
          {!isFinal && match.bracket_position ? (
            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[9px] font-extrabold text-white">
              {match.bracket_position}
            </span>
          ) : null}
          <span className="truncate">
            {isFinal ? 'FINAL' : match.table_number || match.reference}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {match.has_deuce_set && (
            <span className="rounded bg-amber-200 px-1 py-0.2 text-[9px] font-black text-amber-900">
              JUS
            </span>
          )}
          {match.is_walkover && (
            <span className="rounded bg-purple-100 px-1 text-[9px] font-black text-purple-800">
              WO
            </span>
          )}
          {match.state === 'in_progress' ? (
            <span className="rounded bg-rose-600 px-1.5 text-[9px] font-black text-white animate-pulse">
              LIVE
            </span>
          ) : (
            shortTime && <span className="opacity-75">{shortTime}</span>
          )}
        </div>
      </div>

      {/* Player A Slot */}
      <div
        className={`flex flex-1 items-center justify-between gap-1.5 border-b border-slate-100 px-2.5 text-xs ${
          aWon ? 'bg-emerald-50 font-extrabold text-emerald-950' : 'text-slate-700'
        }`}
      >
        <div className="flex min-w-0 items-center gap-1">
          <span className="truncate" title={paName}>
            {paName}
          </span>
          {(match.participant_a?.grade || match.participant_a?.partner_grade) && (
            <GradeBadge
              grade={match.participant_a.grade}
              gradeCode={match.participant_a.grade_code}
              partnerGrade={match.participant_a.partner_grade}
              partnerGradeCode={match.participant_a.partner_grade_code}
            />
          )}
        </div>
        {showScore && (
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-extrabold leading-none tabular-nums ${
              aWon ? 'bg-emerald-700 text-white' : 'bg-slate-700 text-white'
            }`}
          >
            {scoreA}
          </span>
        )}
      </div>

      {/* Player B Slot */}
      <div
        className={`flex flex-1 items-center justify-between gap-1.5 px-2.5 text-xs ${
          bWon ? 'bg-emerald-50 font-extrabold text-emerald-950' : 'text-slate-700'
        }`}
      >
        <div className="flex min-w-0 items-center gap-1">
          <span className="truncate" title={pbName}>
            {pbName}
          </span>
          {(match.participant_b?.grade || match.participant_b?.partner_grade) && (
            <GradeBadge
              grade={match.participant_b.grade}
              gradeCode={match.participant_b.grade_code}
              partnerGrade={match.participant_b.partner_grade}
              partnerGradeCode={match.participant_b.partner_grade_code}
            />
          )}
        </div>
        {showScore && (
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-extrabold leading-none tabular-nums ${
              bWon ? 'bg-emerald-700 text-white' : 'bg-slate-700 text-white'
            }`}
          >
            {scoreB}
          </span>
        )}
      </div>
    </button>
  );
}

function PoolNodeCard({ pool }) {
  const shortTime = pool.schedule
    ? formatDateTimeLabel(pool.schedule).split(', ')[1] || ''
    : '';
  return (
    <div
      style={{ width: POOL_W, height: POOL_H }}
      className="flex flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm"
    >
      <div className="flex h-6 shrink-0 items-center justify-between bg-olive-900 px-2.5 text-[10px] font-bold text-white">
        <span className="flex items-center gap-1">
          <span className="rounded bg-gold-400 px-1 text-[9px] font-black text-olive-950">
            {pool.code}
          </span>
          <span>{pool.name}</span>
        </span>
        <span className="truncate text-cream-200">
          {[pool.table_number, shortTime].filter(Boolean).join(' • ')}
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-center divide-y divide-slate-100">
        {pool.standings.length === 0 ? (
          <div className="px-2.5 text-[11px] italic text-slate-400">Belum ada peserta</div>
        ) : (
          pool.standings.slice(0, 4).map((r) => (
            <div
              key={r.participant_id}
              className={`flex flex-1 items-center gap-1.5 px-2 text-[11px] leading-tight ${
                r.is_qualified ? 'bg-emerald-50 font-extrabold text-emerald-950' : 'text-slate-700'
              }`}
            >
              <span className="w-3.5 shrink-0 text-center text-[10px] font-bold text-slate-400 tabular-nums">
                {r.rank}
              </span>
              <span className="flex-1 truncate" title={r.name}>
                {r.name}
              </span>
              {(r.grade_display || r.grade) && (
                <span className="shrink-0 text-[9px] font-bold text-slate-400">
                  {r.partner_grade ? `${r.grade}/${r.partner_grade}` : r.grade}
                </span>
              )}
              <span className="w-4 shrink-0 text-right font-extrabold tabular-nums text-slate-900">
                {r.standing_points}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/**
 * Symmetrical BCM-Cup style Tournament Bracket Tree with exact SVG elbow connectors.
 */
function DivisionBracketCanvas({ bracket, tournament, zoom, onSelectMatch }) {
  const roundKeys = ['r32', 'r16', 'qf', 'sf'];
  const leftRounds = [];
  const rightRounds = [];

  roundKeys.forEach((rk) => {
    const rMatches = bracket.knockout_rounds?.[rk] || [];
    if (!rMatches.length) return;
    const lMs = rMatches.filter((m) => m.bracket_side !== 'right');
    const rMs = rMatches.filter((m) => m.bracket_side === 'right');
    if (lMs.length) leftRounds.push({ code: rk, label: KO_ROUND_LABELS[rk], matches: lMs });
    if (rMs.length) rightRounds.push({ code: rk, label: KO_ROUND_LABELS[rk], matches: rMs });
  });

  // Right rounds run inward from outer round -> SF (same indexing as leftRounds, mirrored in X!)
  const finalMatch = bracket.knockout_rounds?.final?.[0] || null;
  const thirdMatch = bracket.knockout_rounds?.third_place?.[0] || null;
  const rawPoolsLeft = bracket.pools_left || [];
  const rawPoolsRight = bracket.pools_right || [];
  const hasKO = bracket.has_knockout;

  const allPools = [...rawPoolsLeft, ...rawPoolsRight];
  const poolsById = new Map(allPools.map((p) => [Number(p.id), p]));
  const poolsSortedByNameLen = [...allPools].sort(
    (a, b) => (b.name?.length || 0) - (a.name?.length || 0)
  );

  // Reconcile pool side when an odd pool count causes a pool to feed exclusively
  // the opposite side's Round-0 knockout match (e.g. 3, 5, or 7 pools with BYEs).
  const leftR0Matches = leftRounds[0]?.matches || [];
  const rightR0Matches = rightRounds[0]?.matches || [];
  let poolsLeft = rawPoolsLeft;
  let poolsRight = rawPoolsRight;

  if (allPools.length > 0 && leftR0Matches.length > 0 && rightR0Matches.length > 0) {
    const feedsLeft = new Set();
    const feedsRight = new Set();

    leftR0Matches.forEach((m) => {
      ['a', 'b'].forEach((slot) => {
        if (isMatchSlotBye(m, slot)) return;
        const p = findPoolForMatchSlot(m, slot, poolsById, poolsSortedByNameLen);
        if (p) feedsLeft.add(Number(p.id));
      });
    });

    rightR0Matches.forEach((m) => {
      ['a', 'b'].forEach((slot) => {
        if (isMatchSlotBye(m, slot)) return;
        const p = findPoolForMatchSlot(m, slot, poolsById, poolsSortedByNameLen);
        if (p) feedsRight.add(Number(p.id));
      });
    });

    const sortPools = (list) =>
      [...list].sort((a, b) => (a.sequence || a.id) - (b.sequence || b.id));
    const reconciledLeft = [];
    const reconciledRight = [];

    rawPoolsLeft.forEach((p) => {
      const pid = Number(p.id);
      if (feedsRight.has(pid) && !feedsLeft.has(pid)) {
        reconciledRight.push(p);
      } else {
        reconciledLeft.push(p);
      }
    });
    rawPoolsRight.forEach((p) => {
      const pid = Number(p.id);
      if (feedsLeft.has(pid) && !feedsRight.has(pid)) {
        reconciledLeft.push(p);
      } else {
        reconciledRight.push(p);
      }
    });

    poolsLeft = sortPools(reconciledLeft);
    poolsRight = sortPools(reconciledRight);
  }

  const hasLeftPools = poolsLeft.length > 0;
  const hasRightPools = poolsRight.length > 0;

  const leftPoolLinks = resolveSidePoolLinks(
    poolsLeft,
    leftR0Matches,
    poolsById,
    poolsSortedByNameLen
  );
  const rightPoolLinks = resolveSidePoolLinks(
    poolsRight,
    rightR0Matches,
    poolsById,
    poolsSortedByNameLen
  );

  // Determine vertical geometry
  const n0Left = leftR0Matches.length;
  const n0Right = rightR0Matches.length;
  const n0 = Math.max(n0Left, n0Right, 1);

  const countMaxPoolsPerMatch = (linksMap) => {
    const counts = new Map();
    linksMap.forEach((targets) => {
      if (!targets.length) return;
      const mIdx = targets[0].matchIdx;
      counts.set(mIdx, (counts.get(mIdx) || 0) + 1);
    });
    return counts.size ? Math.max(...counts.values()) : 0;
  };

  const maxPoolsOneSide = Math.max(poolsLeft.length, poolsRight.length);
  const maxLinkedPerMatch = Math.max(
    countMaxPoolsPerMatch(leftPoolLinks),
    countMaxPoolsPerMatch(rightPoolLinks)
  );
  const poolsPerFirstMatch =
    maxLinkedPerMatch > 0
      ? maxLinkedPerMatch
      : n0 > 0 && maxPoolsOneSide > n0
      ? Math.ceil(maxPoolsOneSide / n0)
      : 1;

  const baseSlotH =
    maxPoolsOneSide > 0
      ? Math.max(CARD_H + 34, poolsPerFirstMatch * POOL_STEP + 32)
      : CARD_H + 38;

  const minBodyH = Math.max(
    n0 * baseSlotH,
    maxPoolsOneSide > 0 ? maxPoolsOneSide * POOL_STEP + 24 : 0,
    hasKO ? 460 : 220
  );
  const bodyH = minBodyH;
  const centerMidY = HEADER_H + bodyH / 2;
  const podiumReserve = thirdMatch ? 320 : 230;

  // Y center for match `i` in round `r` (0 = outermost knockout round)
  const getMatchCenterY = (r, i) => {
    const span = baseSlotH * Math.pow(2, r);
    const totalRoundH = span * (n0 / Math.pow(2, r));
    const offsetY = (bodyH - totalRoundH) / 2;
    return HEADER_H + offsetY + (i + 0.5) * span;
  };

  // Fallback Y center for evenly spaced pools (when no Round-0 knockout matches exist)
  const getEvenPoolCenterY = (idx, count) => {
    if (count <= 0) return HEADER_H + bodyH / 2;
    const step = bodyH / count;
    return HEADER_H + (idx + 0.5) * step;
  };

  const leftPoolYMap = buildSidePoolYMap(
    poolsLeft,
    leftPoolLinks,
    getMatchCenterY,
    getEvenPoolCenterY
  );
  const rightPoolYMap = buildSidePoolYMap(
    poolsRight,
    rightPoolLinks,
    getMatchCenterY,
    getEvenPoolCenterY
  );

  const maxPoolBottom = Math.max(
    0,
    ...[...leftPoolYMap.values(), ...rightPoolYMap.values()].map((y) => y + POOL_H / 2)
  );
  const totalH = Math.max(
    HEADER_H + bodyH + 24,
    maxPoolBottom + 24,
    centerMidY + CARD_H / 2 + 16 + podiumReserve
  );

  // Compute exact X coordinates of every column from Left -> Center -> Right
  let cursorX = 16;
  const leftPoolX = hasLeftPools ? cursorX : null;
  if (hasLeftPools) cursorX += POOL_W + CONN_W;

  const leftRoundXs = leftRounds.map(() => {
    const x = cursorX;
    cursorX += CARD_W + CONN_W;
    return x;
  });

  const centerX = hasKO ? cursorX : null;
  if (hasKO) cursorX += CENTER_W + (rightRounds.length > 0 || hasRightPools ? CONN_W : 0);

  // Right rounds displayed inner -> outer (SF -> QF -> 16B -> 32B)
  const rightRoundsMirrored = [...rightRounds].reverse();
  const rightRoundXsMirrored = rightRoundsMirrored.map((_, idx) => {
    const x = cursorX;
    cursorX += CARD_W + (idx < rightRoundsMirrored.length - 1 || hasRightPools ? CONN_W : 0);
    return x;
  });
  // Map back to original outer->inner index
  const rightRoundXs = [...rightRoundXsMirrored].reverse();

  const rightPoolX = hasRightPools ? cursorX : null;
  if (hasRightPools) cursorX += POOL_W;

  const totalW = cursorX + 16;

  // Build SVG orthogonal bracket connector paths
  const svgPaths = [];

  const pushElbow = (xStart, yStart, xEnd, yEnd, active = false, key) => {
    const xMid = (xStart + xEnd) / 2;
    const d = `M ${xStart} ${yStart} H ${xMid} V ${yEnd} H ${xEnd}`;
    svgPaths.push({ d, active, key });
  };

  // 1. Left Pools -> Left Round 0 (or Center Final if 2-pool Final-only)
  if (hasLeftPools && leftRounds.length > 0) {
    poolsLeft.forEach((pool, pIdx) => {
      const pid = Number(pool.id);
      const targets = leftPoolLinks.get(pid) || [];
      const yFrom = leftPoolYMap.get(pid) ?? getEvenPoolCenterY(pIdx, poolsLeft.length);
      targets.forEach((target, tIdx) => {
        const yTo = getMatchCenterY(0, target.matchIdx) + getSlotOffsetY(target.slot);
        pushElbow(
          leftPoolX + POOL_W,
          yFrom,
          leftRoundXs[0],
          yTo,
          Boolean(pool.is_completed),
          `lp-${pid}-${tIdx}`
        );
      });
    });
  } else if (hasLeftPools && leftRounds.length === 0 && centerX !== null && finalMatch) {
    poolsLeft.forEach((pool, pIdx) => {
      const pid = Number(pool.id);
      const yFrom = leftPoolYMap.get(pid) ?? getEvenPoolCenterY(pIdx, poolsLeft.length);
      pushElbow(
        leftPoolX + POOL_W,
        yFrom,
        centerX,
        centerMidY + SLOT_A_OFFSET,
        Boolean(pool.is_completed),
        `lp-final-${pid}`
      );
    });
  }

  const hasCrossSideLinks = (prevMatches, nextMatches) => {
    if (!prevMatches?.length || !nextMatches?.length) return false;
    const nextIds = new Set(nextMatches.map((m) => Number(m.id)));
    return prevMatches.some(
      (m) => m.next_match_id && !nextIds.has(Number(m.next_match_id))
    );
  };

  // Detect knockout round transitions whose pairings were randomly re-drawn across left/right sides
  const shuffledTransitionIndices = new Set();
  const shuffledIntoRoundCodes = new Set();
  const maxTransitionCount = Math.max(leftRounds.length - 1, rightRounds.length - 1, 0);
  for (let rIdx = 0; rIdx < maxTransitionCount; rIdx += 1) {
    const leftShuffled =
      rIdx < leftRounds.length - 1 &&
      hasCrossSideLinks(leftRounds[rIdx].matches, leftRounds[rIdx + 1].matches);
    const rightShuffled =
      rIdx < rightRounds.length - 1 &&
      hasCrossSideLinks(rightRounds[rIdx].matches, rightRounds[rIdx + 1].matches);
    if (leftShuffled || rightShuffled) {
      shuffledTransitionIndices.add(rIdx);
      if (leftRounds[rIdx + 1]) shuffledIntoRoundCodes.add(leftRounds[rIdx + 1].code);
      if (rightRounds[rIdx + 1]) shuffledIntoRoundCodes.add(rightRounds[rIdx + 1].code);
    }
  }

  // 2. Left Knockout Rounds -> Next Left Round -> Center Final
  leftRounds.forEach((rnd, rIdx) => {
    const xFrom = leftRoundXs[rIdx] + CARD_W;
    if (rIdx < leftRounds.length - 1) {
      const xTo = leftRoundXs[rIdx + 1];
      if (shuffledTransitionIndices.has(rIdx)) {
        const xMid = (xFrom + xTo) / 2;
        svgPaths.push({
          d: `M ${xMid} ${HEADER_H + 16} V ${HEADER_H + bodyH - 16}`,
          dashed: true,
          key: `lr-shuffle-${rIdx}`,
        });
      } else {
        const nextMatches = leftRounds[rIdx + 1].matches;
        rnd.matches.forEach((m, mIdx) => {
          const yFrom = getMatchCenterY(rIdx, mIdx);
          const explicitIdx = m.next_match_id
            ? nextMatches.findIndex((nm) => Number(nm.id) === Number(m.next_match_id))
            : -1;
          const targetIdx = explicitIdx >= 0 ? explicitIdx : Math.floor(mIdx / 2);
          const yTo = getMatchCenterY(rIdx + 1, targetIdx);
          pushElbow(xFrom, yFrom, xTo, yTo, m.state === 'done', `lr-${rIdx}-${mIdx}`);
        });
      }
    } else if (centerX !== null && finalMatch) {
      // Connect Left Semifinal straight into Center Final left edge
      rnd.matches.forEach((m, mIdx) => {
        const yFrom = getMatchCenterY(rIdx, mIdx);
        pushElbow(xFrom, yFrom, centerX, centerMidY, m.state === 'done', `lr-final-${mIdx}`);
      });
    }
  });

  // 3. Right Pools -> Right Round 0 (mirrored: Right -> Left)
  if (hasRightPools && rightRounds.length > 0) {
    poolsRight.forEach((pool, pIdx) => {
      const pid = Number(pool.id);
      const targets = rightPoolLinks.get(pid) || [];
      const yFrom = rightPoolYMap.get(pid) ?? getEvenPoolCenterY(pIdx, poolsRight.length);
      targets.forEach((target, tIdx) => {
        const yTo = getMatchCenterY(0, target.matchIdx) + getSlotOffsetY(target.slot);
        pushElbow(
          rightPoolX,
          yFrom,
          rightRoundXs[0] + CARD_W,
          yTo,
          Boolean(pool.is_completed),
          `rp-${pid}-${tIdx}`
        );
      });
    });
  } else if (hasRightPools && rightRounds.length === 0 && centerX !== null && finalMatch) {
    poolsRight.forEach((pool, pIdx) => {
      const pid = Number(pool.id);
      const yFrom = rightPoolYMap.get(pid) ?? getEvenPoolCenterY(pIdx, poolsRight.length);
      pushElbow(
        rightPoolX,
        yFrom,
        centerX + CENTER_W,
        centerMidY + SLOT_B_OFFSET,
        Boolean(pool.is_completed),
        `rp-final-${pid}`
      );
    });
  }

  // 4. Right Knockout Rounds -> Next Right Round -> Center Final (mirrored: Right -> Left)
  rightRounds.forEach((rnd, rIdx) => {
    const xFrom = rightRoundXs[rIdx];
    if (rIdx < rightRounds.length - 1) {
      const xTo = rightRoundXs[rIdx + 1] + CARD_W;
      if (shuffledTransitionIndices.has(rIdx)) {
        const xMid = (xFrom + xTo) / 2;
        svgPaths.push({
          d: `M ${xMid} ${HEADER_H + 16} V ${HEADER_H + bodyH - 16}`,
          dashed: true,
          key: `rr-shuffle-${rIdx}`,
        });
      } else {
        const nextMatches = rightRounds[rIdx + 1].matches;
        rnd.matches.forEach((m, mIdx) => {
          const yFrom = getMatchCenterY(rIdx, mIdx);
          const explicitIdx = m.next_match_id
            ? nextMatches.findIndex((nm) => Number(nm.id) === Number(m.next_match_id))
            : -1;
          const targetIdx = explicitIdx >= 0 ? explicitIdx : Math.floor(mIdx / 2);
          const yTo = getMatchCenterY(rIdx + 1, targetIdx);
          pushElbow(xFrom, yFrom, xTo, yTo, m.state === 'done', `rr-${rIdx}-${mIdx}`);
        });
      }
    } else if (centerX !== null && finalMatch) {
      rnd.matches.forEach((m, mIdx) => {
        const yFrom = getMatchCenterY(rIdx, mIdx);
        pushElbow(
          xFrom,
          yFrom,
          centerX + CENTER_W,
          centerMidY,
          m.state === 'done',
          `rr-final-${mIdx}`
        );
      });
    }
  });

  const podium = bracket.podium || {};
  const thirdPlaces = podium.third_places || [];

  // Auto-fit scale dedicated to A4 Landscape (independent of web zoom & viewport size)
  const printScale = Math.min(
    PRINT_AVAIL_W / Math.max(totalW, 1),
    PRINT_AVAIL_H / Math.max(totalH, 1),
    PRINT_MAX_SCALE
  );

  return (
    <div className="bracket-scroll overflow-x-auto bg-gradient-to-b from-cream-100 to-cream-50 p-4">
      <div
        className="bracket-scale-frame"
        style={{
          '--web-w': `${totalW * zoom}px`,
          '--web-h': `${totalH * zoom}px`,
          '--web-scale': zoom,
          '--print-w': `${totalW * printScale}px`,
          '--print-h': `${totalH * printScale}px`,
          '--print-scale': printScale,
        }}
      >
        <div
          className="bracket-scale-canvas"
          style={{
            width: totalW,
            height: totalH,
          }}
        >
          {/* SVG Orthogonal Connector Layer */}
          <svg
            width={totalW}
            height={totalH}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            {svgPaths.map((line) => (
              <path
                key={line.key}
                d={line.d}
                fill="none"
                stroke={line.dashed ? '#c8ae7d' : line.active ? '#7a241b' : '#c5bba8'}
                strokeWidth={line.dashed ? 1.8 : line.active ? 2.5 : 1.8}
                strokeDasharray={line.dashed ? '6 6' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>

          {/* Column Headers */}
          {hasLeftPools && (
            <div
              style={{ left: leftPoolX, top: 0, width: POOL_W }}
              className="absolute rounded-lg bg-olive-900 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-cream-50 shadow-sm"
            >
              POOL KIRI
            </div>
          )}

          {leftRounds.map((rnd, rIdx) => (
            <div
              key={`hdr-l-${rnd.code}`}
              style={{ left: leftRoundXs[rIdx], top: 0, width: CARD_W }}
              className="absolute flex items-center justify-center gap-1.5 rounded-lg bg-olive-900 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-gold-300"
            >
              <span>{rnd.label}</span>
              {shuffledIntoRoundCodes.has(rnd.code) && (
                <span className="rounded bg-gold-400 px-1.5 py-0.5 text-[9px] font-black leading-none text-olive-950">
                  UNDIAN ACAK
                </span>
              )}
            </div>
          ))}

          {centerX !== null && (
            <div
              style={{ left: centerX, top: 0, width: CENTER_W }}
              className="absolute rounded-lg bg-gradient-to-r from-gold-400 to-gold-300 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-olive-950"
            >
              FINAL &amp; PODIUM
            </div>
          )}

          {rightRounds.map((rnd, rIdx) => (
            <div
              key={`hdr-r-${rnd.code}`}
              style={{ left: rightRoundXs[rIdx], top: 0, width: CARD_W }}
              className="absolute flex items-center justify-center gap-1.5 rounded-lg bg-olive-900 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-gold-300"
            >
              <span>{rnd.label}</span>
              {shuffledIntoRoundCodes.has(rnd.code) && (
                <span className="rounded bg-gold-400 px-1.5 py-0.5 text-[9px] font-black leading-none text-olive-950">
                  UNDIAN ACAK
                </span>
              )}
            </div>
          ))}

          {hasRightPools && (
            <div
              style={{ left: rightPoolX, top: 0, width: POOL_W }}
              className="absolute rounded-lg bg-olive-900 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-cream-50"
            >
              POOL KANAN
            </div>
          )}

          {/* Left Pools */}
          {hasLeftPools &&
            poolsLeft.map((pool, pIdx) => {
              const yCenter =
                leftPoolYMap.get(Number(pool.id)) ?? getEvenPoolCenterY(pIdx, poolsLeft.length);
              return (
                <div
                  key={`pool-l-${pool.id}`}
                  style={{
                    left: leftPoolX,
                    top: yCenter - POOL_H / 2,
                  }}
                  className="absolute"
                >
                  <PoolNodeCard pool={pool} />
                </div>
              );
            })}

          {/* Left Knockout Matches */}
          {leftRounds.map((rnd, rIdx) =>
            rnd.matches.map((m, mIdx) => (
              <div
                key={`lm-${m.id}`}
                style={{
                  left: leftRoundXs[rIdx],
                  top: getMatchCenterY(rIdx, mIdx) - CARD_H / 2,
                }}
                className="absolute"
              >
                <MatchNodeCard match={m} onSelectMatch={onSelectMatch} />
              </div>
            ))
          )}

          {/* Center Final & Podium Stack */}
          {centerX !== null && (
            <>
              {/* Final Match strictly aligned with centerMidY so SF lines hit dead-center! */}
              {finalMatch && (
                <div
                  style={{
                    left: centerX,
                    top: centerMidY - CARD_H / 2,
                  }}
                  className="absolute z-10"
                >
                  <MatchNodeCard match={finalMatch} isFinal onSelectMatch={onSelectMatch} />
                </div>
              )}

              {/* Podium Box positioned cleanly above/below Final */}
              <div
                style={{
                  left: centerX,
                  top: Math.max(HEADER_H + 8, centerMidY + CARD_H / 2 + 16),
                  width: CENTER_W,
                }}
                className="absolute z-10 space-y-2"
              >
                <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-md">
                  <div className="rounded-xl bg-gradient-to-r from-amber-300 to-yellow-200 px-3 py-1.5 text-center text-amber-950">
                    <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-wider">
                      <Trophy className="h-3 w-3" /> JUARA 1
                    </div>
                    <div className="text-sm font-black truncate">
                      {podium.champion?.name || 'TBD'}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-200/80 px-3 py-1.5 text-center text-slate-900">
                    <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                      <Medal className="h-3 w-3" /> JUARA 2
                    </div>
                    <div className="text-xs font-bold truncate">
                      {podium.runner_up?.name || 'TBD'}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {thirdPlaces.length > 0 ? (
                      thirdPlaces.map((tp, idx) => (
                        <div
                          key={tp.id || idx}
                          className="rounded-xl bg-orange-100 px-2.5 py-1 text-center text-orange-950"
                        >
                          <div className="flex items-center justify-center gap-1 text-[9px] font-extrabold uppercase tracking-wider text-orange-700">
                            <Award className="h-3 w-3" />
                            {tournament.third_place_mode === 'shared'
                              ? 'JUARA 3 B'
                              : 'JUARA 3'}
                          </div>
                          <div className="text-xs font-bold truncate">{tp.name}</div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-xl bg-orange-50 px-2.5 py-1 text-center text-orange-900/60">
                        <div className="text-[9px] font-extrabold uppercase tracking-wider">
                          {tournament.third_place_mode === 'shared'
                            ? 'JUARA 3 BERSAMA'
                            : 'JUARA 3'}
                        </div>
                        <div className="text-xs font-bold">TBD</div>
                      </div>
                    )}
                  </div>
                </div>

                {thirdMatch && (
                  <div>
                    <div className="mb-1 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Perebutan Juara 3
                    </div>
                    <MatchNodeCard match={thirdMatch} onSelectMatch={onSelectMatch} />
                  </div>
                )}
              </div>
            </>
          )}

          {/* Right Knockout Matches */}
          {rightRounds.map((rnd, rIdx) =>
            rnd.matches.map((m, mIdx) => (
              <div
                key={`rm-${m.id}`}
                style={{
                  left: rightRoundXs[rIdx],
                  top: getMatchCenterY(rIdx, mIdx) - CARD_H / 2,
                }}
                className="absolute"
              >
                <MatchNodeCard match={m} onSelectMatch={onSelectMatch} />
              </div>
            ))
          )}

          {/* Right Pools */}
          {hasRightPools &&
            poolsRight.map((pool, pIdx) => {
              const yCenter =
                rightPoolYMap.get(Number(pool.id)) ?? getEvenPoolCenterY(pIdx, poolsRight.length);
              return (
                <div
                  key={`pool-r-${pool.id}`}
                  style={{
                    left: rightPoolX,
                    top: yCenter - POOL_H / 2,
                  }}
                  className="absolute"
                >
                  <PoolNodeCard pool={pool} />
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

export default function BracketView({ tournament, brackets, onSelectMatch }) {
  const [zoom, setZoom] = useState(0.92);

  if (!tournament || !brackets || brackets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Network className="mx-auto mb-3 h-10 w-10 text-slate-400" />
        <h3 className="text-lg font-bold text-slate-800">Bagan Belum Tersedia</h3>
        <p className="mt-1 text-sm text-slate-500">
          Turnamen ini menggunakan format Liga (Round Robin) atau belum memiliki bagan Knockout.
        </p>
      </div>
    );
  }

  const hasPrintableBracket = brackets.some(
    (b) => (b.pools_left?.length || 0) > 0 || (b.pools_right?.length || 0) > 0 || b.has_knockout
  );

  return (
    <div className="bracket-print-stack space-y-8">
      {/* Zoom & Print Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-300 bg-cream-50 px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 text-xs text-olive-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-5 rounded bg-crimson-700" />
            Lolos / Selesai
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-5 rounded bg-cream-300" />
            Belum Selesai
          </span>
          <span className="hidden text-olive-500 sm:inline">
            • Klik kotak pertandingan untuk detail skor Set 1–5
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
            className="rounded-lg border border-cream-300 bg-white p-1.5 text-olive-800 transition hover:bg-cream-100"
            title="Perkecil Bagan"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[44px] text-center text-xs font-bold tabular-nums text-olive-800">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
            className="rounded-lg border border-cream-300 bg-white p-1.5 text-olive-800 transition hover:bg-cream-100"
            title="Perbesar Bagan"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(0.92)}
            className="rounded-lg border border-cream-300 bg-white px-2.5 py-1 text-xs font-semibold text-olive-800 transition hover:bg-cream-100"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-olive-900 px-3 py-1.5 text-xs font-bold text-gold-100 transition hover:bg-olive-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Bagan
          </button>
        </div>
      </div>

      {brackets.map((b) => {
        const hasAnyContent =
          (b.pools_left?.length || 0) > 0 ||
          (b.pools_right?.length || 0) > 0 ||
          b.has_knockout;

        return (
          <div
            key={b.division.id}
            className={
              hasAnyContent
                ? 'bracket-print-page'
                : hasPrintableBracket
                ? 'no-print'
                : 'bracket-print-page'
            }
          >
            <div className="bracket-print-card overflow-hidden rounded-2xl border border-cream-300 bg-white shadow-sm">
              <div className="bracket-print-header flex flex-wrap items-center justify-between gap-2 border-b border-cream-300 bg-olive-900 px-5 py-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg bg-gold-400 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-olive-950">
                    BAGAN KNOCKOUT
                  </span>
                  <h2 className="text-lg font-extrabold">{b.division.name}</h2>
                </div>
                <span className="text-xs text-cream-200">
                  {tournament.name} • {tournament.best_of_label}
                </span>
              </div>

              {!hasAnyContent ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Belum ada Pool atau Bagan Knockout yang di-generate untuk kelas{' '}
                  <strong>{b.division.name}</strong>.
                </div>
              ) : (
                <DivisionBracketCanvas
                  bracket={b}
                  tournament={tournament}
                  zoom={zoom}
                  onSelectMatch={onSelectMatch}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
