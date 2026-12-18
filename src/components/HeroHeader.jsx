import React from 'react';
import {
  MapPin,
  Radio,
  RefreshCw,
  Sliders,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { FORMAT_META, TOURNAMENT_STATE_META } from '../utils/formatters.js';

export default function HeroHeader({
  sports,
  selectedSport,
  onSelectSport,
  tournaments,
  tournament,
  onSelectTournament,
  demoMode,
  onToggleDemo,
  autoRefresh,
  onToggleAutoRefresh,
  refreshSeconds,
  loading,
  onRefreshNow,
}) {
  const formatInfo = tournament ? FORMAT_META[tournament.format] || FORMAT_META.league : null;
  const stateInfo = tournament
    ? TOURNAMENT_STATE_META[tournament.state] || TOURNAMENT_STATE_META.draft
    : null;

  return (
    <header className="bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 text-white shadow-lg">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Row: Brand & Controls */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/20">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-300">
                  MINI CUP LIVE CENTER
                </span>
                {stateInfo && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${stateInfo.pillClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${stateInfo.dotClass}`} />
                    {stateInfo.label}
                  </span>
                )}
                {formatInfo && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${formatInfo.badgeClass}`}
                    title={formatInfo.desc}
                  >
                    <Sparkles className="h-3 w-3" />
                    Format: {formatInfo.label}
                  </span>
                )}
              </div>

              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {tournament ? tournament.name : 'Mini Cup Multi-Cabor'}
              </h1>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleDemo}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                demoMode
                  ? 'border-amber-400/50 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                  : 'border-white/15 bg-white/10 text-slate-100 hover:bg-white/20'
              }`}
              title="Beralih antara data Live dari server Odoo dan data Simulasi Demo"
            >
              <Radio className={`h-3.5 w-3.5 ${demoMode ? 'text-amber-300' : 'text-emerald-400'}`} />
              {demoMode ? 'Mode Demo' : 'Live Odoo'}
            </button>

            <button
              type="button"
              onClick={onToggleAutoRefresh}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                autoRefresh
                  ? 'border-teal-400/40 bg-teal-400/20 text-teal-100 hover:bg-teal-400/30'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/15'
              }`}
              title="Auto-refresh otomatis setiap beberapa detik (cocok untuk Live Board TV)"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  autoRefresh ? 'bg-teal-300 animate-pulse' : 'bg-slate-500'
                }`}
              />
              {autoRefresh ? `Auto ${refreshSeconds}s` : 'Auto Off'}
            </button>

            <button
              type="button"
              onClick={onRefreshNow}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Sport Tabs (Multi-Cabor) + Tournament Dropdown */}
        <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Cabang Olahraga">
            {sports.map((sp) => {
              const active = sp.code === selectedSport;
              return (
                <button
                  key={sp.code}
                  type="button"
                  onClick={() => onSelectSport(sp.code)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-teal-400 text-slate-950 shadow-md shadow-teal-500/25'
                      : 'border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {sp.name}
                </button>
              );
            })}
          </div>

          {tournaments.length > 1 && (
            <div className="flex items-center gap-2">
              <label htmlFor="tournament-select" className="text-xs font-medium text-slate-300">
                Turnamen:
              </label>
              <select
                id="tournament-select"
                value={tournament?.id || ''}
                onChange={(e) => onSelectTournament(Number(e.target.value))}
                className="rounded-xl border border-white/20 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white focus:border-teal-400 focus:outline-none"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Tournament Rules & Venue Strip */}
        {tournament && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-200">
            {tournament.best_of_label && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                <Sliders className="h-3.5 w-3.5 text-teal-300" />
                {tournament.best_of_label}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
              <Star className="h-3.5 w-3.5 text-amber-300" />
              Poin: Menang {tournament.win_points}
              {tournament.allow_draw ? ` / Seri ${tournament.draw_points}` : ''} / Kalah{' '}
              {tournament.loss_points} / WO {tournament.forfeit_loss_points}
            </span>
            {tournament.location && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                <MapPin className="h-3.5 w-3.5 text-rose-300" />
                {tournament.location}
              </span>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
