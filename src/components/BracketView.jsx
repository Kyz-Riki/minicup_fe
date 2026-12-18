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
const CENTER_W = 248;
const CONN_W = 38;
const HEADER_H = 38;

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
          {match.participant_a?.grade && (
            <GradeBadge
              grade={match.participant_a.grade}
              gradeCode={match.participant_a.grade_code}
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
          {match.participant_b?.grade && (
            <GradeBadge
              grade={match.participant_b.grade}
              gradeCode={match.participant_b.grade_code}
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
              {r.grade && (
                <span className="shrink-0 text-[9px] font-bold text-slate-400">{r.grade}</span>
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
  const poolsLeft = bracket.pools_left || [];
  const poolsRight = bracket.pools_right || [];
  const hasLeftPools = poolsLeft.length > 0;
  const hasRightPools = poolsRight.length > 0;
  const hasKO = bracket.has_knockout;

  // Determine vertical geometry
  const n0Left = leftRounds[0]?.matches.length || 0;
  const n0Right = rightRounds[0]?.matches.length || 0;
  const n0 = Math.max(n0Left, n0Right, 1);

  // If 2 pools feed each round-0 match (BCM Cup style: 8 pools left -> 4 R16 matches)
  const maxPoolsOneSide = Math.max(poolsLeft.length, poolsRight.length);
  const poolsPerFirstMatch = n0 > 0 && maxPoolsOneSide > n0 ? Math.ceil(maxPoolsOneSide / n0) : 1;

  const baseSlotH =
    maxPoolsOneSide > 0
      ? Math.max(CARD_H + 34, poolsPerFirstMatch * (POOL_H + 14) + 10)
      : CARD_H + 38;

  const minBodyH = Math.max(n0 * baseSlotH, hasKO ? 460 : 220);
  const bodyH = minBodyH;
  const centerMidY = HEADER_H + bodyH / 2;
  const podiumReserve = thirdMatch ? 320 : 230;
  const totalH = Math.max(HEADER_H + bodyH + 24, centerMidY + CARD_H / 2 + 16 + podiumReserve);

  // Y center for match `i` in round `r` (0 = outermost knockout round)
  const getMatchCenterY = (r, i) => {
    const span = baseSlotH * Math.pow(2, r);
    const totalRoundH = span * (n0 / Math.pow(2, r));
    const offsetY = (bodyH - totalRoundH) / 2;
    return HEADER_H + offsetY + (i + 0.5) * span;
  };

  // Y center for pool `idx` on a side with `count` pools
  const getPoolCenterY = (idx, count) => {
    if (count <= 0) return HEADER_H + bodyH / 2;
    const step = bodyH / count;
    return HEADER_H + (idx + 0.5) * step;
  };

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
    const r0Matches = leftRounds[0].matches;
    poolsLeft.forEach((pool, pIdx) => {
      const targetIdx = Math.min(Math.floor(pIdx / poolsPerFirstMatch), r0Matches.length - 1);
      const yFrom = getPoolCenterY(pIdx, poolsLeft.length);
      const yTo =
        poolsPerFirstMatch === 2
          ? getMatchCenterY(0, targetIdx) + (pIdx % 2 === 0 ? -16 : 16)
          : getMatchCenterY(0, targetIdx);
      pushElbow(
        leftPoolX + POOL_W,
        yFrom,
        leftRoundXs[0],
        yTo,
        Boolean(pool.is_completed),
        `lp-${pIdx}`
      );
    });
  } else if (hasLeftPools && leftRounds.length === 0 && centerX !== null && finalMatch) {
    poolsLeft.forEach((pool, pIdx) => {
      pushElbow(
        leftPoolX + POOL_W,
        getPoolCenterY(pIdx, poolsLeft.length),
        centerX,
        centerMidY - 12,
        Boolean(pool.is_completed),
        `lp-final-${pIdx}`
      );
    });
  }

  // 2. Left Knockout Rounds -> Next Left Round -> Center Final
  leftRounds.forEach((rnd, rIdx) => {
    const xFrom = leftRoundXs[rIdx] + CARD_W;
    if (rIdx < leftRounds.length - 1) {
      const xTo = leftRoundXs[rIdx + 1];
      rnd.matches.forEach((m, mIdx) => {
        const yFrom = getMatchCenterY(rIdx, mIdx);
        const yTo = getMatchCenterY(rIdx + 1, Math.floor(mIdx / 2));
        pushElbow(xFrom, yFrom, xTo, yTo, m.state === 'done', `lr-${rIdx}-${mIdx}`);
      });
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
    const r0Matches = rightRounds[0].matches;
    poolsRight.forEach((pool, pIdx) => {
      const targetIdx = Math.min(Math.floor(pIdx / poolsPerFirstMatch), r0Matches.length - 1);
      const yFrom = getPoolCenterY(pIdx, poolsRight.length);
      const yTo =
        poolsPerFirstMatch === 2
          ? getMatchCenterY(0, targetIdx) + (pIdx % 2 === 0 ? -16 : 16)
          : getMatchCenterY(0, targetIdx);
      pushElbow(
        rightPoolX,
        yFrom,
        rightRoundXs[0] + CARD_W,
        yTo,
        Boolean(pool.is_completed),
        `rp-${pIdx}`
      );
    });
  } else if (hasRightPools && rightRounds.length === 0 && centerX !== null && finalMatch) {
    poolsRight.forEach((pool, pIdx) => {
      pushElbow(
        rightPoolX,
        getPoolCenterY(pIdx, poolsRight.length),
        centerX + CENTER_W,
        centerMidY + 12,
        Boolean(pool.is_completed),
        `rp-final-${pIdx}`
      );
    });
  }

  // 4. Right Knockout Rounds -> Next Right Round -> Center Final (mirrored: Right -> Left)
  rightRounds.forEach((rnd, rIdx) => {
    const xFrom = rightRoundXs[rIdx];
    if (rIdx < rightRounds.length - 1) {
      const xTo = rightRoundXs[rIdx + 1] + CARD_W;
      rnd.matches.forEach((m, mIdx) => {
        const yFrom = getMatchCenterY(rIdx, mIdx);
        const yTo = getMatchCenterY(rIdx + 1, Math.floor(mIdx / 2));
        pushElbow(xFrom, yFrom, xTo, yTo, m.state === 'done', `rr-${rIdx}-${mIdx}`);
      });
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

  return (
    <div className="bracket-scroll overflow-x-auto bg-gradient-to-b from-cream-100 to-cream-50 p-4">
      <div
        style={{
          width: totalW * zoom,
          height: totalH * zoom,
          margin: '0 auto',
          position: 'relative',
        }}
      >
        <div
          style={{
            width: totalW,
            height: totalH,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            position: 'relative',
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
                stroke={line.active ? '#7a241b' : '#c5bba8'}
                strokeWidth={line.active ? 2.5 : 1.8}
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
              className="absolute rounded-lg bg-olive-900 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-gold-300"
            >
              {rnd.label}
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
              className="absolute rounded-lg bg-olive-900 py-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-gold-300"
            >
              {rnd.label}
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
            poolsLeft.map((pool, pIdx) => (
              <div
                key={`pool-l-${pool.id}`}
                style={{
                  left: leftPoolX,
                  top: getPoolCenterY(pIdx, poolsLeft.length) - POOL_H / 2,
                }}
                className="absolute"
              >
                <PoolNodeCard pool={pool} />
              </div>
            ))}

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
            poolsRight.map((pool, pIdx) => (
              <div
                key={`pool-r-${pool.id}`}
                style={{
                  left: rightPoolX,
                  top: getPoolCenterY(pIdx, poolsRight.length) - POOL_H / 2,
                }}
                className="absolute"
              >
                <PoolNodeCard pool={pool} />
              </div>
            ))}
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

  return (
    <div className="space-y-8">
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
            className="overflow-hidden rounded-2xl border border-cream-300 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-300 bg-olive-900 px-5 py-3.5 text-white">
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
        );
      })}
    </div>
  );
}
