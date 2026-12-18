import {
  DEMO_BRACKET_RESPONSE,
  DEMO_MATCHES,
  DEMO_SPORTS_RESPONSE,
  DEMO_STANDINGS_RESPONSE,
} from './demoData.js';

/**
 * By default uses same-origin relative path (`/api/minicup/*`), which is proxied
 * cleanly by Vite (`vite.config.js`) in dev and Nginx (`nginx.conf`) in Docker,
 * avoiding browser CORS and expired/self-signed SSL certificate errors.
 */
function getApiBase() {
  if (import.meta.env.DEV) {
    return '';
  }
  return (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
}

function buildUrl(path, params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const query = qs.toString();
  return `${getApiBase()}${path}${query ? `?${query}` : ''}`;
}

async function fetchJson(path, params = {}) {
  const url = buildUrl(path, params);
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengambil ${path}`);
  }
  const data = await res.json();
  if (data && data.ok === false) {
    throw new Error(data.error || 'Respons API gagal');
  }
  return data;
}

export async function getSports({ demo = false } = {}) {
  if (demo) return DEMO_SPORTS_RESPONSE;
  return fetchJson('/api/minicup/sports');
}

export async function getStandings({ sport, tournamentId, division = 'all', demo = false } = {}) {
  if (demo) {
    const divs =
      division && division !== 'all'
        ? DEMO_STANDINGS_RESPONSE.divisions.filter((d) => d.code === division)
        : DEMO_STANDINGS_RESPONSE.divisions;
    return { ...DEMO_STANDINGS_RESPONSE, divisions: divs };
  }
  return fetchJson('/api/minicup/standings', {
    sport,
    tournament_id: tournamentId,
    division,
  });
}

export async function getBracket({ sport, tournamentId, division = 'all', demo = false } = {}) {
  if (demo) {
    const brackets =
      division && division !== 'all'
        ? DEMO_BRACKET_RESPONSE.brackets.filter((b) => b.division.code === division)
        : DEMO_BRACKET_RESPONSE.brackets;
    return { ...DEMO_BRACKET_RESPONSE, brackets };
  }
  return fetchJson('/api/minicup/bracket', {
    sport,
    tournament_id: tournamentId,
    division,
  });
}

export async function getMatches({
  sport,
  tournamentId,
  division = 'all',
  stage = 'all',
  state = 'all',
  demo = false,
} = {}) {
  if (demo) {
    let list = [...DEMO_MATCHES];
    if (division && division !== 'all') list = list.filter((m) => m.division_code === division);
    if (stage && stage !== 'all') list = list.filter((m) => m.stage === stage);
    if (state && state !== 'all') list = list.filter((m) => m.state === state);
    return {
      ok: true,
      tournament: DEMO_STANDINGS_RESPONSE.tournament,
      count: list.length,
      matches: list,
    };
  }
  return fetchJson('/api/minicup/matches', {
    sport,
    tournament_id: tournamentId,
    division,
    stage,
    state,
  });
}

export async function getMatchDetail(matchId, { demo = false } = {}) {
  if (demo) {
    const found = DEMO_MATCHES.find((m) => Number(m.id) === Number(matchId));
    if (!found) throw new Error('Pertandingan demo tidak ditemukan');
    return { ok: true, tournament: DEMO_STANDINGS_RESPONSE.tournament, match: found };
  }
  return fetchJson(`/api/minicup/match/${matchId}`);
}
