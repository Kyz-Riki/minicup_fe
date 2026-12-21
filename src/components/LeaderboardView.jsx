import React from 'react';
import { ArrowRight, CheckCircle2, Layers, Network, Trophy, Users } from 'lucide-react';
import GradeBadge from './GradeBadge.jsx';
import { FORMAT_META, formatDateTimeLabel, formatSigned } from '../utils/formatters.js';

function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-xs font-extrabold text-amber-950 shadow-sm">
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-slate-400 text-xs font-extrabold text-slate-900">
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-orange-300 to-orange-600 text-xs font-extrabold text-white">
        3
      </span>
    );
  }
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
      {rank}
    </span>
  );
}

export default function LeaderboardView({
  tournament,
  divisions,
  matches,
  onSelectPlayerHistory,
  onOpenBracket,
  onOpenMatches,
}) {
  if (!tournament) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Trophy className="mx-auto mb-3 h-10 w-10 text-slate-400" />
        <h3 className="text-lg font-bold text-slate-800">Belum Ada Turnamen Aktif</h3>
        <p className="mt-1 text-sm text-slate-500">
          Buat turnamen di Odoo Mini Cup agar klasemen otomatis tampil di sini.
        </p>
      </div>
    );
  }

  const totalParticipants = divisions.reduce((sum, d) => sum + (d.standings?.length || 0), 0);
  const doneMatches = matches.filter((m) => m.state === 'done').length;
  const liveMatches = matches.filter((m) => m.state === 'in_progress').length;
  const formatInfo = FORMAT_META[tournament.format] || FORMAT_META.league;
  const isSetBased = tournament.scoring_type === 'set_based';

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-olive-600">
            <span>Format Aktif</span>
            <Layers className="h-4 w-4 text-crimson-700" />
          </div>
          <div className="mt-1.5 text-base font-extrabold text-olive-950">
            {formatInfo.shortLabel}
          </div>
          <p className="mt-0.5 text-[11px] text-olive-600">{formatInfo.desc}</p>
        </div>

        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-olive-600">
            <span>Total Peserta</span>
            <Users className="h-4 w-4 text-olive-700" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-olive-950">
            {totalParticipants}
          </div>
          <p className="mt-0.5 text-[11px] text-olive-600">
            Tersebar di {divisions.length} kelas terpisah
          </p>
        </div>

        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-olive-600">
            <span>Match Selesai</span>
            <CheckCircle2 className="h-4 w-4 text-gold-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-olive-950">
            {doneMatches}{' '}
            <span className="text-sm font-semibold text-olive-400">/ {matches.length}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cream-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-olive-700 to-gold-500 transition-all"
              style={{
                width: `${matches.length ? Math.round((doneMatches / matches.length) * 100) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-olive-600">
            <span>Sedang Main</span>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                liveMatches > 0 ? 'bg-crimson-600 animate-pulse' : 'bg-cream-300'
              }`}
            />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-olive-950">
            {liveMatches}{' '}
            <span className="text-xs font-bold text-crimson-700">{liveMatches > 0 ? 'LIVE' : ''}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-olive-600">
            Klik nama peserta untuk lihat riwayat match
          </p>
        </div>
      </div>

      {/* Division Standings Cards (Strictly Separated) */}
      {divisions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cream-300 bg-cream-50 p-10 text-center text-sm text-olive-600">
          Belum ada kelas / peserta terdaftar pada turnamen ini.
        </div>
      ) : (
        divisions.map((div) => (
          <div
            key={div.id}
            className="overflow-hidden rounded-2xl border border-cream-300 bg-white shadow-sm"
          >
            {/* Division Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-300 bg-gradient-to-r from-cream-100 to-cream-50 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-crimson-700 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                  KELAS
                </span>
                <h2 className="text-lg font-extrabold text-olive-950">{div.name}</h2>
                <span className="rounded-full bg-cream-200/80 px-2.5 py-0.5 text-xs font-semibold text-olive-800">
                  {div.standings?.length || 0}{' '}
                  {tournament.play_mode === 'double' ? 'Tim' : 'Peserta'}
                </span>
                {div.has_pools && (
                  <span className="rounded-full border border-gold-300 bg-gold-100 px-2.5 py-0.5 text-xs font-bold text-gold-900">
                    {div.pools.length} Pool Penyisihan
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(div.has_pools || tournament.format !== 'league') && (
                  <button
                    type="button"
                    onClick={() => onOpenBracket(div.code)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gold-400 bg-gold-100 px-3 py-1.5 text-xs font-bold text-olive-950 transition hover:bg-gold-200"
                  >
                    <Network className="h-3.5 w-3.5" />
                    Bagan Knockout
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenMatches(div.code)}
                  className="inline-flex items-center gap-1 rounded-xl border border-cream-300 bg-white px-3 py-1.5 text-xs font-bold text-olive-800 transition hover:bg-cream-100"
                >
                  Jadwal &amp; History
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Content: Either Per-Pool Grid OR Full League Table */}
            {!div.standings || div.standings.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada peserta di kelas <strong>{div.name}</strong>.
              </div>
            ) : div.has_pools ? (
              <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
                {div.pools.map((pool) => (
                  <div
                    key={pool.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-olive-900 px-4 py-2.5 text-white">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm">{pool.name}</span>
                        <span className="rounded bg-gold-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gold-200">
                          {pool.bracket_side === 'right' ? 'Kanan' : 'Kiri'}
                        </span>
                        {pool.table_number && (
                          <span className="text-xs text-cream-200">• {pool.table_number}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-300">
                        {pool.schedule && <span>{formatDateTimeLabel(pool.schedule)}</span>}
                        {pool.is_completed && (
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">
                            Selesai
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                            <th className="px-3 py-2 text-center w-10">Pos</th>
                            <th className="px-3 py-2">Peserta</th>
                            <th className="px-2 py-2 text-center">Main</th>
                            <th className="px-2 py-2 text-center">M-K</th>
                            {isSetBased && <th className="px-2 py-2 text-center">Set</th>}
                            <th className="px-2 py-2 text-center">Sel. Poin</th>
                            <th className="px-3 py-2 text-center">Poin</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {pool.standings.map((row) => (
                            <tr
                              key={row.participant_id}
                              className={`transition hover:bg-slate-50 ${
                                row.is_qualified ? 'bg-emerald-50/70' : ''
                              }`}
                            >
                              <td className="px-3 py-2.5 text-center font-extrabold text-slate-700 tabular-nums">
                                {row.rank}
                              </td>
                              <td className="px-3 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => onSelectPlayerHistory(row.name, div.code)}
                                  className="group text-left"
                                >
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-olive-950 group-hover:text-crimson-700 group-hover:underline">
                                      {row.name}
                                    </span>
                                    <GradeBadge
                                      grade={row.grade}
                                      gradeCode={row.grade_code}
                                      partnerGrade={row.partner_grade}
                                      partnerGradeCode={row.partner_grade_code}
                                    />
                                    {row.is_qualified && (
                                      <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                        LOLOS
                                      </span>
                                    )}
                                  </div>
                                  {row.department && (
                                    <div className="text-[11px] text-slate-500">{row.department}</div>
                                  )}
                                </button>
                              </td>
                              <td className="px-2 py-2.5 text-center tabular-nums text-slate-700">
                                {row.matches_played}
                              </td>
                              <td className="px-2 py-2.5 text-center tabular-nums">
                                <span className="font-bold text-emerald-700">{row.wins}</span>-
                                <span className="text-rose-600">{row.losses}</span>
                              </td>
                              {isSetBased && (
                                <td className="px-2 py-2.5 text-center tabular-nums text-slate-700">
                                  {row.sets_won}-{row.sets_lost}
                                </td>
                              )}
                              <td
                                className={`px-2 py-2.5 text-center font-semibold tabular-nums ${
                                  row.point_diff > 0
                                    ? 'text-emerald-700'
                                    : row.point_diff < 0
                                    ? 'text-rose-600'
                                    : 'text-slate-500'
                                }`}
                              >
                                {formatSigned(row.point_diff)}
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                <span className="inline-block min-w-[28px] rounded-lg bg-olive-900 px-2 py-0.5 text-xs font-extrabold tabular-nums text-gold-100">
                                  {row.standing_points}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Full League Standings Table */
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-olive-900 text-[11px] font-bold uppercase tracking-wider text-gold-100">
                      <th className="px-4 py-3 text-center w-14">Pos</th>
                      <th className="px-4 py-3">Peserta / Tim</th>
                      <th className="px-3 py-3 text-center">Main</th>
                      <th className="px-3 py-3 text-center">M</th>
                      {tournament.allow_draw && <th className="px-3 py-3 text-center">S</th>}
                      <th className="px-3 py-3 text-center">K</th>
                      <th className="px-3 py-3 text-center">WO</th>
                      {isSetBased && (
                        <>
                          <th className="px-3 py-3 text-center">Set (+)</th>
                          <th className="px-3 py-3 text-center">Set (-)</th>
                          <th className="px-3 py-3 text-center">Sel. Set</th>
                        </>
                      )}
                      <th className="px-3 py-3 text-center">Poin (+)</th>
                      <th className="px-3 py-3 text-center">Poin (-)</th>
                      <th className="px-3 py-3 text-center">Sel. Poin</th>
                      <th className="px-4 py-3 text-center">Poin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {div.standings.map((row) => (
                      <tr
                        key={row.participant_id}
                        className={`transition hover:bg-slate-50 ${
                          row.rank === 1
                            ? 'bg-amber-50/70'
                            : row.rank <= 3
                            ? 'bg-slate-50/50'
                            : ''
                        }`}
                      >
                        <td className="px-4 py-3 text-center">
                          <RankBadge rank={row.rank} />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => onSelectPlayerHistory(row.name, div.code)}
                            className="group text-left"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-olive-950 group-hover:text-crimson-700 group-hover:underline">
                                {row.name}
                              </span>
                              <GradeBadge
                                      grade={row.grade}
                                      gradeCode={row.grade_code}
                                      partnerGrade={row.partner_grade}
                                      partnerGradeCode={row.partner_grade_code}
                                    />
                            </div>
                            {row.department && (
                              <div className="text-xs text-slate-500">{row.department}</div>
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-center tabular-nums">{row.matches_played}</td>
                        <td className="px-3 py-3 text-center font-bold tabular-nums text-emerald-700">
                          {row.wins}
                        </td>
                        {tournament.allow_draw && (
                          <td className="px-3 py-3 text-center tabular-nums">{row.draws}</td>
                        )}
                        <td className="px-3 py-3 text-center tabular-nums text-rose-600">
                          {row.losses}
                        </td>
                        <td className="px-3 py-3 text-center tabular-nums text-slate-400">
                          {row.walkover_losses}
                        </td>
                        {isSetBased && (
                          <>
                            <td className="px-3 py-3 text-center tabular-nums">{row.sets_won}</td>
                            <td className="px-3 py-3 text-center tabular-nums">{row.sets_lost}</td>
                            <td
                              className={`px-3 py-3 text-center font-bold tabular-nums ${
                                row.set_diff > 0
                                  ? 'text-emerald-700'
                                  : row.set_diff < 0
                                  ? 'text-rose-600'
                                  : 'text-slate-500'
                              }`}
                            >
                              {formatSigned(row.set_diff)}
                            </td>
                          </>
                        )}
                        <td className="px-3 py-3 text-center tabular-nums">{row.points_scored}</td>
                        <td className="px-3 py-3 text-center tabular-nums">{row.points_conceded}</td>
                        <td
                          className={`px-3 py-3 text-center font-semibold tabular-nums ${
                            row.point_diff > 0
                              ? 'text-emerald-700'
                              : row.point_diff < 0
                              ? 'text-rose-600'
                              : 'text-slate-500'
                          }`}
                        >
                          {formatSigned(row.point_diff)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-block min-w-[36px] rounded-lg bg-olive-900 px-2.5 py-1 text-sm font-extrabold tabular-nums text-gold-100">
                            {row.standing_points}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}

      {/* Tiebreaker Info Footer */}
      <div className="rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 text-xs text-olive-700 shadow-sm">
        <strong className="text-olive-950">Urutan Tiebreaker Resmi:</strong> Poin Klasemen &rarr;
        Head-to-Head (antar peserta poin sama) &rarr; Jumlah Menang &rarr; Selisih &amp; Rasio Set
        &rarr; Selisih &amp; Rasio Poin.
      </div>
    </div>
  );
}
