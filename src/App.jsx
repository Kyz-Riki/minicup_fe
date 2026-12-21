import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BarChart3, Calendar, Network, UserPlus } from 'lucide-react';
import {
  getBracket,
  getMatchDetail,
  getMatches,
  getSports,
  getStandings,
} from './api/minicupApi.js';
import HeroHeader from './components/HeroHeader.jsx';
import LeaderboardView from './components/LeaderboardView.jsx';
import BracketView from './components/BracketView.jsx';
import MatchesView from './components/MatchesView.jsx';
import MatchDetailModal from './components/MatchDetailModal.jsx';
import RegistrationView from './components/RegistrationView.jsx';

const DEFAULT_SPORT = import.meta.env.VITE_DEFAULT_SPORT || 'table_tennis';
const REFRESH_SECONDS = Number(import.meta.env.VITE_AUTO_REFRESH_SECONDS || 15);

function readInitialQuery() {
  const sp = new URLSearchParams(window.location.search);
  return {
    sport: sp.get('sport') || DEFAULT_SPORT,
    tournamentId: sp.get('tournament_id') ? Number(sp.get('tournament_id')) : null,
    tab: sp.get('tab') || 'leaderboard',
    division: sp.get('division') || 'all',
    matchId: sp.get('match') ? Number(sp.get('match')) : null,
    demo: sp.get('demo') === '1',
  };
}

export default function App() {
  const initial = useMemo(() => readInitialQuery(), []);

  const [demoMode, setDemoMode] = useState(initial.demo);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [sports, setSports] = useState([]);
  const [selectedSport, setSelectedSport] = useState(initial.sport);
  const [selectedTournamentId, setSelectedTournamentId] = useState(initial.tournamentId);
  const [activeTab, setActiveTab] = useState(initial.tab);
  const [selectedDivision, setSelectedDivision] = useState(initial.division);

  const [tournament, setTournament] = useState(null);
  const [divisionsData, setDivisionsData] = useState([]);
  const [bracketsData, setBracketsData] = useState([]);
  const [matchesData, setMatchesData] = useState([]);

  const [stateFilter, setStateFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeModalMatch, setActiveModalMatch] = useState(null);

  const initialAutoTabApplied = useRef(Boolean(new URLSearchParams(window.location.search).get('tab')));

  const currentSportObj = useMemo(
    () => sports.find((s) => s.code === selectedSport) || sports[0] || null,
    [sports, selectedSport]
  );

  const availableTournaments = useMemo(
    () => currentSportObj?.tournaments || [],
    [currentSportObj]
  );

  const loadAllData = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setErrorMsg('');

      try {
        const sportsRes = await getSports({ demo: demoMode });
        const sportsList = sportsRes.sports || [];
        setSports(sportsList);

        const resolvedSport =
          sportsList.find((s) => s.code === selectedSport)?.code ||
          sportsList.find((s) => s.code === DEFAULT_SPORT)?.code ||
          sportsList[0]?.code ||
          selectedSport;

        if (resolvedSport && resolvedSport !== selectedSport) {
          setSelectedSport(resolvedSport);
        }

        const sportEntry = sportsList.find((s) => s.code === resolvedSport);
        const tList = sportEntry?.tournaments || [];
        const validTid = tList.some((t) => t.id === selectedTournamentId)
          ? selectedTournamentId
          : null;

        const [standingsRes, bracketRes, matchesRes] = await Promise.all([
          getStandings({
            sport: resolvedSport,
            tournamentId: validTid,
            division: selectedDivision,
            demo: demoMode,
          }),
          getBracket({
            sport: resolvedSport,
            tournamentId: validTid,
            division: selectedDivision,
            demo: demoMode,
          }),
          getMatches({
            sport: resolvedSport,
            tournamentId: validTid,
            division: selectedDivision,
            demo: demoMode,
          }),
        ]);

        const resolvedTournament =
          standingsRes.tournament || bracketRes.tournament || matchesRes.tournament || null;

        setTournament(resolvedTournament);
        if (resolvedTournament && !validTid) {
          setSelectedTournamentId(resolvedTournament.id);
        }

        setDivisionsData(standingsRes.divisions || []);
        setBracketsData(bracketRes.brackets || []);
        setMatchesData(matchesRes.matches || []);
        setLastUpdated(new Date());

        // Auto-pick best landing tab for knockout_only tournaments
        if (!initialAutoTabApplied.current && resolvedTournament) {
          initialAutoTabApplied.current = true;
          if (resolvedTournament.format === 'knockout_only') {
            setActiveTab('bracket');
          }
        }
      } catch (err) {
        setErrorMsg(
          err?.message ||
            'Gagal terhubung ke API Odoo Mini Cup. Pastikan server aktif dan endpoint /api/minicup/* tersedia.'
        );
      } finally {
        setLoading(false);
      }
    },
    [demoMode, selectedSport, selectedTournamentId, selectedDivision]
  );

  // Initial + dependency load
  useEffect(() => {
    loadAllData({ silent: false });
  }, [loadAllData]);

  // Live Auto-Refresh polling
  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      loadAllData({ silent: true });
    }, Math.max(5, REFRESH_SECONDS) * 1000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadAllData]);

  // Open match modal if `?match=<id>` present in URL
  const handleSelectMatch = useCallback(
    async (matchId) => {
      const cached = matchesData.find((m) => Number(m.id) === Number(matchId));
      if (cached) setActiveModalMatch(cached);
      try {
        const res = await getMatchDetail(matchId, { demo: demoMode });
        if (res.match) setActiveModalMatch(res.match);
      } catch {
        // Keep cached match if fetch fails
      }
    },
    [matchesData, demoMode]
  );

  useEffect(() => {
    if (initial.matchId) {
      handleSelectMatch(initial.matchId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showBracketTab = useMemo(() => {
    if (!tournament) return false;
    if (tournament.format !== 'league') return true;
    return bracketsData.some(
      (b) => b.has_knockout || b.pools_left?.length > 0 || b.pools_right?.length > 0
    );
  }, [tournament, bracketsData]);

  // If user switches to a league-only tournament while on bracket tab, fall back cleanly
  useEffect(() => {
    if (activeTab === 'bracket' && tournament && !showBracketTab) {
      setActiveTab('leaderboard');
    }
  }, [activeTab, tournament, showBracketTab]);

  const liveMatchCount = useMemo(
    () => matchesData.filter((m) => m.state === 'in_progress').length,
    [matchesData]
  );

  const allDivisions = tournament?.divisions || [];

  const handleSelectSport = (code) => {
    setSelectedSport(code);
    setSelectedTournamentId(null);
    setSelectedDivision('all');
  };

  const handleSelectTournament = (tid) => {
    setSelectedTournamentId(tid);
    setSelectedDivision('all');
  };

  const handleToggleDemo = () => {
    setDemoMode((prev) => !prev);
    setSelectedTournamentId(null);
    setSelectedDivision('all');
  };

  const handleSelectPlayerHistory = (playerName, divCode) => {
    setSelectedDivision(divCode || 'all');
    setSearchQuery(playerName);
    setStateFilter('all');
    setStageFilter('all');
    setActiveTab('matches');
  };

  const handleOpenBracketForDivision = (divCode) => {
    setSelectedDivision(divCode || 'all');
    setActiveTab('bracket');
  };

  const handleOpenMatchesForDivision = (divCode) => {
    setSelectedDivision(divCode || 'all');
    setSearchQuery('');
    setActiveTab('matches');
  };

  return (
    <div className="app-shell flex min-h-screen flex-col bg-cream-100">
      <HeroHeader
        sports={sports}
        selectedSport={selectedSport}
        onSelectSport={handleSelectSport}
        tournaments={availableTournaments}
        tournament={tournament}
        onSelectTournament={handleSelectTournament}
        demoMode={demoMode}
        onToggleDemo={handleToggleDemo}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
        refreshSeconds={REFRESH_SECONDS}
        loading={loading}
        onRefreshNow={() => loadAllData({ silent: false })}
      />

      {/* Sticky Sub-Navigation: Main Tabs + 3 Separate Class Filters */}
      <nav className="sticky top-0 z-30 border-b border-cream-300 bg-cream-50/95 backdrop-blur-sm shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            <button
              type="button"
              onClick={() => setActiveTab('registrasi')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === 'registrasi'
                  ? 'bg-crimson-700 text-white shadow-sm'
                  : 'border border-crimson-200 bg-crimson-50 text-crimson-800 hover:bg-crimson-100'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Registrasi
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === 'leaderboard'
                  ? 'bg-olive-900 text-gold-100 shadow-sm'
                  : 'text-olive-700 hover:bg-cream-200/70 hover:text-olive-950'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Leaderboard
            </button>

            {showBracketTab && (
              <button
                type="button"
                onClick={() => setActiveTab('bracket')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  activeTab === 'bracket'
                    ? 'bg-olive-900 text-gold-100 shadow-sm'
                    : 'text-olive-700 hover:bg-cream-200/70 hover:text-olive-950'
                }`}
              >
                <Network className="h-4 w-4" />
                Bagan &amp; Pool
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('matches')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === 'matches'
                  ? 'bg-olive-900 text-gold-100 shadow-sm'
                  : 'text-olive-700 hover:bg-cream-200/70 hover:text-olive-950'
              }`}
            >
              <Calendar className="h-4 w-4" />
              Live &amp; History
              {liveMatchCount > 0 && (
                <span className="ml-0.5 rounded-full bg-crimson-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white animate-pulse">
                  {liveMatchCount} LIVE
                </span>
              )}
            </button>
          </div>

          {/* 3 Separate Class Filter Pills */}
          {allDivisions.length > 0 && activeTab !== 'registrasi' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-bold text-olive-500">Kelas:</span>
              <button
                type="button"
                onClick={() => setSelectedDivision('all')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  selectedDivision === 'all'
                    ? 'bg-crimson-700 text-white shadow-sm'
                    : 'bg-cream-200/80 text-olive-800 hover:bg-cream-300'
                }`}
              >
                Semua Kelas
              </button>
              {allDivisions.map((div) => (
                <button
                  key={div.code}
                  type="button"
                  onClick={() => setSelectedDivision(div.code)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    selectedDivision === div.code
                      ? 'bg-crimson-700 text-white shadow-sm'
                      : 'bg-cream-200/80 text-olive-800 hover:bg-cream-300'
                  }`}
                >
                  {div.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {errorMsg && activeTab !== 'registrasi' && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-crimson-200 bg-crimson-50 px-4 py-3.5 text-sm text-crimson-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-crimson-700" />
              <div>
                <div className="font-bold">Tidak dapat memuat data dari Odoo</div>
                <div className="text-xs text-crimson-700">{errorMsg}</div>
              </div>
            </div>
            {!demoMode && (
              <button
                type="button"
                onClick={() => setDemoMode(true)}
                className="rounded-xl bg-crimson-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-crimson-800"
              >
                Lihat Mode Demo
              </button>
            )}
          </div>
        )}

        {activeTab === 'registrasi' ? (
          <RegistrationView />
        ) : loading && !tournament ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-cream-300 bg-cream-50 py-20">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-cream-200 border-t-crimson-700" />
            <p className="mt-3 text-sm font-medium text-olive-700">
              Mengambil data turnamen Mini Cup...
            </p>
          </div>
        ) : activeTab === 'leaderboard' ? (
          <LeaderboardView
            tournament={tournament}
            divisions={divisionsData}
            matches={matchesData}
            onSelectPlayerHistory={handleSelectPlayerHistory}
            onOpenBracket={handleOpenBracketForDivision}
            onOpenMatches={handleOpenMatchesForDivision}
          />
        ) : activeTab === 'bracket' ? (
          <BracketView
            tournament={tournament}
            brackets={bracketsData}
            onSelectMatch={handleSelectMatch}
          />
        ) : (
          <MatchesView
            tournament={tournament}
            matches={matchesData}
            stateFilter={stateFilter}
            onChangeStateFilter={setStateFilter}
            stageFilter={stageFilter}
            onChangeStageFilter={setStageFilter}
            searchQuery={searchQuery}
            onChangeSearchQuery={setSearchQuery}
            onSelectMatch={handleSelectMatch}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-cream-300 bg-cream-50 py-4 text-xs text-olive-600">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div>
            <strong className="text-olive-900">Mini Cup Live Center • PTM DGV Club</strong> • React + Vite •{' '}
            {demoMode ? 'Menampilkan Data Simulasi Demo' : 'Sumber: Odoo 16 Mini Cup API'}
          </div>
          {lastUpdated && (
            <div className="tabular-nums">
              Terakhir diperbarui: {lastUpdated.toLocaleTimeString('id-ID')}
            </div>
          )}
        </div>
      </footer>

      {/* Match Detail Modal */}
      {activeModalMatch && (
        <MatchDetailModal
          match={activeModalMatch}
          tournament={tournament}
          onClose={() => setActiveModalMatch(null)}
        />
      )}
    </div>
  );
}
