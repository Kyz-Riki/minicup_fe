import React, { useEffect, useState } from 'react';
import { Check, Clock, Hash, Link2, MapPin, Trophy, X } from 'lucide-react';
import GradeBadge from './GradeBadge.jsx';
import {
  MATCH_STATE_META,
  formatDateTimeLabel,
  getParticipantLabel,
} from '../utils/formatters.js';

export default function MatchDetailModal({ match, tournament, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!match) return null;

  const st = MATCH_STATE_META[match.state] || MATCH_STATE_META.draft;
  const paName = getParticipantLabel(match.participant_a, match.slot_a_label, match.is_bye);
  const pbName = getParticipantLabel(match.participant_b, match.slot_b_label, match.is_bye);
  const aWon = match.winner_id && match.participant_a?.id === match.winner_id;
  const bWon = match.winner_id && match.participant_b?.id === match.winner_id;

  const handleCopyLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('match', String(match.id));
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked by browser policy
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gold-400/30 bg-olive-900 px-5 py-4 text-white">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gold-300">
              <span>{match.division_name}</span>
              <span>•</span>
              <span>
                {match.stage === 'knockout' && match.knockout_round_label
                  ? match.knockout_round_label
                  : match.pool_name || `Ronde ${match.round_number}`}
              </span>
            </div>
            <h3 className="mt-1 text-base font-extrabold">Detail Pertandingan</h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Link2 className="h-3.5 w-3.5" />}
              {copied ? 'Tersalin' : 'Salin Link'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              aria-label="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scoreboard Body */}
        <div className="border-b border-cream-300 bg-cream-100 px-6 py-6 text-center">
          <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
            <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${st.badgeClass}`}>
              {st.label}
            </span>
            {match.has_deuce_set && (
              <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                ADA DEUCE / JUS
              </span>
            )}
            {match.is_walkover && (
              <span className="rounded-full border border-purple-200 bg-purple-100 px-2.5 py-0.5 text-[11px] font-extrabold text-purple-800">
                WALKOVER (WO)
              </span>
            )}
            {match.is_bye && (
              <span className="rounded-full border border-purple-200 bg-purple-100 px-2.5 py-0.5 text-[11px] font-extrabold text-purple-800">
                BYE
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
            <div>
              <div className="mb-1 flex justify-center">
                <GradeBadge
                  grade={match.participant_a?.grade}
                  gradeCode={match.participant_a?.grade_code}
                  partnerGrade={match.participant_a?.partner_grade}
                  partnerGradeCode={match.participant_a?.partner_grade_code}
                  prefix={match.participant_a?.partner_grade ? '' : 'Grade '}
                />
              </div>
              <div
                className={`text-lg font-extrabold ${
                  aWon ? 'text-emerald-700' : 'text-slate-900'
                }`}
              >
                {paName}
              </div>
              {match.participant_a?.members?.length === 2 ? (
                <div className="mt-1 space-y-0.5 text-[11px] text-slate-500">
                  {match.participant_a.members.map((mb, idx) => (
                    <div key={idx}>
                      {mb.name}
                      {mb.grade ? ` (${mb.grade})` : ''}
                      {mb.department ? ` • ${mb.department}` : ''}
                    </div>
                  ))}
                </div>
              ) : (
                match.participant_a?.department && (
                  <div className="text-xs text-slate-500">{match.participant_a.department}</div>
                )
              )}
            </div>

            <div className="px-3">
              <div className="text-4xl font-black tracking-tight tabular-nums text-slate-950">
                {match.score_display}
              </div>
              {match.scoring_type === 'set_based' && !match.is_bye && (
                <div className="mt-1 text-xs text-slate-500">
                  Total Poin:{' '}
                  <strong className="tabular-nums text-slate-800">
                    {match.total_points_a} - {match.total_points_b}
                  </strong>
                </div>
              )}
            </div>

            <div>
              <div className="mb-1 flex justify-center">
                <GradeBadge
                  grade={match.participant_b?.grade}
                  gradeCode={match.participant_b?.grade_code}
                  partnerGrade={match.participant_b?.partner_grade}
                  partnerGradeCode={match.participant_b?.partner_grade_code}
                  prefix={match.participant_b?.partner_grade ? '' : 'Grade '}
                />
              </div>
              <div
                className={`text-lg font-extrabold ${
                  bWon ? 'text-emerald-700' : 'text-slate-900'
                }`}
              >
                {pbName}
              </div>
              {match.participant_b?.members?.length === 2 ? (
                <div className="mt-1 space-y-0.5 text-[11px] text-slate-500">
                  {match.participant_b.members.map((mb, idx) => (
                    <div key={idx}>
                      {mb.name}
                      {mb.grade ? ` (${mb.grade})` : ''}
                      {mb.department ? ` • ${mb.department}` : ''}
                    </div>
                  ))}
                </div>
              ) : (
                match.participant_b?.department && (
                  <div className="text-xs text-slate-500">{match.participant_b.department}</div>
                )
              )}
            </div>
          </div>

          {match.winner_name && (
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-extrabold text-emerald-800">
              <Trophy className="h-3.5 w-3.5" />
              Pemenang: {match.winner_name}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Hash className="h-3.5 w-3.5" />
              {match.reference}
            </span>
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
        </div>

        {/* Set Breakdown Table */}
        <div className="p-6">
          {match.is_bye ? (
            <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 text-sm text-purple-900">
              <strong>Lolos Otomatis (BYE):</strong> {match.winner_name || paName} langsung maju ke
              babak berikutnya tanpa bertanding.
            </div>
          ) : match.is_walkover ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <strong>Kemenangan Walkover (WO):</strong> {match.winner_name} menang otomatis dengan
              skor <strong>{match.score_display}</strong>.
            </div>
          ) : match.scoring_type === 'set_based' ? (
            <div>
              <h4 className="mb-3 text-sm font-extrabold text-slate-900">
                Rincian Skor Per Set{' '}
                {tournament?.best_of_label && (
                  <span className="font-normal text-slate-500">({tournament.best_of_label})</span>
                )}
              </h4>
              {!match.sets || match.sets.length === 0 ? (
                <p className="text-sm text-slate-500">Skor per set belum diinput.</p>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-center text-sm">
                    <thead>
                      <tr className="bg-olive-900 text-xs font-bold uppercase text-gold-100">
                        <th className="px-3 py-2.5">Set</th>
                        <th className="px-3 py-2.5">{paName}</th>
                        <th className="px-3 py-2.5">{pbName}</th>
                        <th className="px-3 py-2.5">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {match.sets.map((s) => (
                        <tr key={s.set_number} className={s.is_deuce ? 'bg-amber-50/60' : ''}>
                          <td className="px-3 py-2.5 font-bold text-slate-700">
                            Set {s.set_number}
                          </td>
                          <td
                            className={`px-3 py-2.5 tabular-nums ${
                              s.winner_side === 'a'
                                ? 'font-extrabold text-emerald-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {s.score_a}
                          </td>
                          <td
                            className={`px-3 py-2.5 tabular-nums ${
                              s.winner_side === 'b'
                                ? 'font-extrabold text-emerald-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {s.score_b}
                          </td>
                          <td className="px-3 py-2.5">
                            {s.is_deuce ? (
                              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                                DEUCE / JUS
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">Normal</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-slate-200 bg-slate-50 font-extrabold text-slate-900">
                        <td className="px-3 py-2.5">Total Poin</td>
                        <td className="px-3 py-2.5 tabular-nums">{match.total_points_a}</td>
                        <td className="px-3 py-2.5 tabular-nums">{match.total_points_b}</td>
                        <td className="px-3 py-2.5 text-xs text-slate-600">
                          Set: {match.sets_won_a} - {match.sets_won_b}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {match.notes && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <div className="mb-1 font-bold uppercase tracking-wide text-slate-500">
                Catatan Pertandingan
              </div>
              <p>{match.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
