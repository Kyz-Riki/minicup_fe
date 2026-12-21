import React from 'react';
import { Calendar, Clock, MapPin, Search, X } from 'lucide-react';
import GradeBadge from './GradeBadge.jsx';
import {
  MATCH_STATE_META,
  formatDateTimeLabel,
  getParticipantLabel,
} from '../utils/formatters.js';

function MatchRowCard({ match, onSelectMatch }) {
  const st = MATCH_STATE_META[match.state] || MATCH_STATE_META.draft;
  const paName = getParticipantLabel(match.participant_a, match.slot_a_label, match.is_bye);
  const pbName = getParticipantLabel(match.participant_b, match.slot_b_label, match.is_bye);
  const aWon = match.winner_id && match.participant_a?.id === match.winner_id;
  const bWon = match.winner_id && match.participant_b?.id === match.winner_id;

  return (
    <button
      type="button"
      onClick={() => onSelectMatch(match.id)}
      className={`block w-full border-b border-slate-100 px-5 py-4 text-left transition last:border-b-0 hover:bg-slate-50 ${
        match.state === 'in_progress' ? 'bg-rose-50/40' : ''
      }`}
    >
      {/* Top Meta Line */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {match.stage === 'knockout' && match.knockout_round_label ? (
            <span className="rounded-md bg-olive-900 px-2 py-0.5 text-[11px] font-bold text-gold-300">
              {match.knockout_round_label}
            </span>
          ) : match.pool_name ? (
            <span className="rounded-md border border-gold-300 bg-gold-100 px-2 py-0.5 text-[11px] font-bold text-gold-900">
              {match.pool_name}
            </span>
          ) : (
            <span className="rounded-md bg-cream-200 px-2 py-0.5 text-[11px] font-bold text-olive-700">
              Ronde {match.round_number}
            </span>
          )}

          {match.match_date && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatDateTimeLabel(match.match_date)}
            </span>
          )}

          {match.table_number && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {match.table_number}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {match.has_deuce_set && (
            <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
              DEUCE / JUS
            </span>
          )}
          {match.is_walkover && (
            <span className="rounded-full border border-purple-200 bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800">
              WO
            </span>
          )}
          {match.is_bye && (
            <span className="rounded-full border border-purple-200 bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800">
              BYE
            </span>
          )}
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.badgeClass}`}>
            {match.state === 'in_progress' && (
              <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
            )}
            {st.label}
          </span>
        </div>
      </div>

      {/* Main Scoreboard */}
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
        <div className="flex items-center justify-center gap-2 sm:justify-end">
          <GradeBadge
            grade={match.participant_a?.grade}
            gradeCode={match.participant_a?.grade_code}
            partnerGrade={match.participant_a?.partner_grade}
            partnerGradeCode={match.participant_a?.partner_grade_code}
          />
          <span
            className={`text-sm sm:text-base ${
              aWon ? 'font-extrabold text-emerald-800' : 'font-semibold text-slate-700'
            }`}
          >
            {paName}
          </span>
        </div>

        <div className="text-center">
          {match.state === 'done' || match.state === 'in_progress' ? (
            <span
              className={`inline-block min-w-[82px] rounded-xl px-3.5 py-1 text-base font-black tabular-nums ${
                match.state === 'in_progress'
                  ? 'bg-crimson-700 text-white'
                  : 'bg-olive-900 text-gold-100'
              }`}
            >
              {match.score_display}
            </span>
          ) : (
            <span className="inline-block min-w-[60px] rounded-xl bg-slate-100 px-3 py-1 text-xs font-extrabold text-slate-500">
              VS
            </span>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 sm:justify-start">
          <span
            className={`text-sm sm:text-base ${
              bWon ? 'font-extrabold text-emerald-800' : 'font-semibold text-slate-700'
            }`}
          >
            {pbName}
          </span>
          <GradeBadge
            grade={match.participant_b?.grade}
            gradeCode={match.participant_b?.grade_code}
            partnerGrade={match.participant_b?.partner_grade}
            partnerGradeCode={match.participant_b?.partner_grade_code}
          />
        </div>
      </div>

      {/* Set Chips */}
      {match.sets && match.sets.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          {match.sets.map((s) => (
            <span
              key={s.set_number}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] tabular-nums ${
                s.is_deuce
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <span className="text-slate-400">S{s.set_number}</span>
              <strong className="font-bold">
                {s.score_a}-{s.score_b}
              </strong>
              {s.is_deuce && (
                <span className="rounded bg-amber-500 px-1 text-[9px] font-extrabold text-white">
                  JUS
                </span>
              )}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

export default function MatchesView({
  tournament,
  matches,
  stateFilter,
  onChangeStateFilter,
  stageFilter,
  onChangeStageFilter,
  searchQuery,
  onChangeSearchQuery,
  onSelectMatch,
}) {
  const showStageFilter = tournament && tournament.format !== 'league';

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = matches.filter((m) => {
    if (stateFilter !== 'all' && m.state !== stateFilter) return false;
    if (stageFilter !== 'all' && m.stage !== stageFilter) return false;
    if (!normalizedQuery) return true;
    const hay = [
      m.participant_a?.name,
      m.participant_b?.name,
      m.slot_a_label,
      m.slot_b_label,
      m.pool_name,
      m.knockout_round_label,
      m.table_number,
      m.reference,
      m.division_name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(normalizedQuery);
  });

  // Group filtered matches strictly per division
  const groupedByDiv = [];
  const divMap = new Map();
  filtered.forEach((m) => {
    if (!divMap.has(m.division_id)) {
      const bucket = {
        id: m.division_id,
        code: m.division_code,
        name: m.division_name,
        matches: [],
      };
      divMap.set(m.division_id, bucket);
      groupedByDiv.push(bucket);
    }
    divMap.get(m.division_id).matches.push(m);
  });

  const liveCount = matches.filter((m) => m.state === 'in_progress').length;
  const doneCount = matches.filter((m) => m.state === 'done').length;
  const draftCount = matches.filter((m) => m.state === 'draft').length;

  return (
    <div className="space-y-5">
      {/* Filters & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-cream-300 bg-cream-50 p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `Semua (${matches.length})` },
            { id: 'in_progress', label: `Live (${liveCount})` },
            { id: 'done', label: `History Selesai (${doneCount})` },
            { id: 'draft', label: `Terjadwal (${draftCount})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeStateFilter(item.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                stateFilter === item.id
                  ? item.id === 'in_progress'
                    ? 'bg-crimson-700 text-white'
                    : 'bg-olive-900 text-gold-100'
                  : 'bg-cream-200/80 text-olive-800 hover:bg-cream-300'
              }`}
            >
              {item.label}
            </button>
          ))}

          {showStageFilter && (
            <>
              <span className="mx-1 hidden h-4 w-px bg-cream-300 sm:inline-block" />
              {[
                { id: 'all', label: 'Semua Babak' },
                { id: 'group', label: 'Pool / Liga' },
                { id: 'knockout', label: 'Knockout' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChangeStageFilter(st.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    stageFilter === st.id
                      ? 'bg-crimson-700 text-white'
                      : 'bg-cream-200/80 text-olive-800 hover:bg-cream-300'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </>
          )}
        </div>

        {/* Instant Search */}
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-olive-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder="Cari nama peserta, pool, meja..."
            className="w-full rounded-xl border border-cream-300 bg-white py-2 pl-9 pr-8 text-xs font-medium text-olive-950 placeholder:text-olive-400 focus:border-olive-700 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="Hapus pencarian"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Matches Grouped Per Class */}
      {groupedByDiv.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Calendar className="mx-auto mb-2 h-9 w-9 text-slate-400" />
          <h4 className="font-bold text-slate-800">Tidak Ada Pertandingan Ditemukan</h4>
          <p className="mt-1 text-xs text-slate-500">
            Coba ganti filter Kelas, Status, Babak, atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        groupedByDiv.map((group) => (
          <div
            key={group.id}
            className="overflow-hidden rounded-2xl border border-cream-300 bg-white shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-cream-300 bg-cream-100 px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-crimson-700 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                  KELAS
                </span>
                <h3 className="text-base font-extrabold text-olive-950">{group.name}</h3>
              </div>
              <span className="rounded-full border border-cream-300 bg-white px-2.5 py-0.5 text-xs font-bold text-olive-700">
                {group.matches.length} Pertandingan
              </span>
            </div>

            <div>
              {group.matches.map((m) => (
                <MatchRowCard key={m.id} match={m} onSelectMatch={onSelectMatch} />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
