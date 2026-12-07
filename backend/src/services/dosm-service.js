// Live labour-market signals from OpenDOSM (https://open.dosm.gov.my, API at
// https://api.data.gov.my/opendosm). No key required; responses are cached in
// memory because the atlas needs the same few datasets on every page load and
// DOSM publishes quarterly/monthly — the numbers cannot change within a cache
// window worth caring about.

const API_BASE = 'https://api.data.gov.my/opendosm';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

// DOSM state names -> the atlas' state codes (matches seed-data.js locations).
const STATE_BY_DOSM_NAME = {
  Johor: 'JHR', Kedah: 'KDH', Kelantan: 'KTN', Melaka: 'MLK',
  'Negeri Sembilan': 'NSN', Pahang: 'PHG', 'Pulau Pinang': 'PNG', Perak: 'PRK',
  Perlis: 'PLS', Selangor: 'SEL', Terengganu: 'TRG', Sabah: 'SBH',
  Sarawak: 'SWK', 'W.P. Kuala Lumpur': 'KUL'
};

// National youth unemployment and skills-related underemployment come without a
// state dimension, so they adjust the whole map rather than individual states.
let cache = null;
const fetchImpls = { default: null };

async function fetchDataset(id, fetchImpl = null, timeoutMs = FETCH_TIMEOUT_MS) {
  const url = `${API_BASE}?id=${encodeURIComponent(id)}`;
  const doFetch = fetchImpl || fetchImpls.default || fetch;
  const response = await doFetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`OpenDOSM '${id}' returned HTTP ${response.status}`);
  return response.json();
}

// Latest row per group (e.g. latest quarter for each state).
function latestBy(rows, key) {
  const latest = {};
  for (const row of rows) {
    const k = row[key];
    if (k == null) continue;
    if (!latest[k] || row.date > latest[k].date) latest[k] = row;
  }
  return latest;
}

/*
 * Demand index per state (0-100, 100 = strongest hiring pressure), derived
 * from three OpenDOSM signals blended with the seed atlas' sector profile:
 *
 *  - employment size (lf_employed): absolute labour demand in the state
 *  - labour market tightness ((100 - u_rate) / 100): low unemployment means
 *    employers have already absorbed available talent — demand outstrips supply
 *  - participation rate (p_rate / 100): a hot labour market pulls people in
 *
 * Each state's index is relative to the national average so a state reads as
 * "above/below the country's demand level", then rescaled to 0-100.
 */
function demandIndex({ lfEmployed, uRate, pRate }, national) {
  const tightness = (100 - uRate) / 100;
  const participation = pRate / 100;
  const relative = (lfEmployed / national.lfEmployed)
    * (tightness / national.tightness)
    * (participation / national.participation);
  return relative;
}

async function loadLive(fetchImpl = null) {
  const [lfsState, youth, sru] = await Promise.all([
    fetchDataset('lfs_qtr_state', fetchImpl),
    fetchDataset('lfs_month_youth', fetchImpl),
    fetchDataset('lfs_qtr_sru_age', fetchImpl).catch(() => null)
  ]);

  const byState = latestBy(lfsState, 'state');
  const states = {};
  let totalEmployed = 0;
  let totalLabourForce = 0;
  let totalUnemployed = 0;

  for (const [name, row] of Object.entries(byState)) {
    const code = STATE_BY_DOSM_NAME[name];
    if (!code || row.lf_employed == null || row.u_rate == null || row.p_rate == null) continue;
    states[code] = {
      state: name.replace(/^W\.P\. /, ''),
      date: row.date,
      labourForce: row.lf,
      employed: row.lf_employed,
      unemployed: row.lf_unemployed,
      unemploymentRate: row.u_rate,
      participationRate: row.p_rate
    };
    totalEmployed += row.lf_employed;
    totalLabourForce += row.lf;
    totalUnemployed += row.lf_unemployed;
  }

  const national = {
    lfEmployed: totalEmployed / Object.keys(states).length,
    tightness: (100 - (totalUnemployed / totalLabourForce * 100)) / 100,
    participation: 1 // participation ratios are already relative per state
  };

  const ratios = {};
  for (const [code, s] of Object.entries(states)) {
    ratios[code] = demandIndex({
      lfEmployed: s.employed,
      uRate: s.unemploymentRate,
      pRate: s.participationRate
    }, national);
  }
  const maxRatio = Math.max(...Object.values(ratios));
  for (const code of Object.keys(ratios)) {
    states[code].demandIndex = Math.round(Math.min(100, ratios[code] / maxRatio * 100));
  }

  const youthLatest = youth.length ? youth.reduce((a, b) => (a.date > b.date ? a : b)) : null;
  const sruLatest = sru && sru.length ? sru.reduce((a, b) => (a.date > b.date ? a : b)) : null;

  return {
    fetchedAt: new Date().toISOString(),
    source: 'OpenDOSM (api.data.gov.my) — Department of Statistics Malaysia',
    datasets: {
      stateLabourForce: 'lfs_qtr_state',
      youthUnemployment: 'lfs_month_youth',
      skillsRelatedUnderemployment: sru ? 'lfs_qtr_sru_age' : null
    },
    national: {
      youthUnemploymentRate: youthLatest?.u_rate_15_24 ?? null,
      skillsRelatedUnderemploymentPersons: sruLatest?.sru ?? null
    },
    states
  };
}

export async function getDosmDemand({ forceRefresh = false, fetchImpl = null } = {}) {
  if (!forceRefresh && cache && Date.now() - cache.fetchedAtMs < CACHE_TTL_MS) {
    return { ...cache.data, cached: true };
  }
  const fetchedAtMs = Date.now();
  const data = await loadLive(fetchImpl);
  cache = { data, fetchedAtMs };
  return data;
}

// Used by tests to inject a fake OpenDOSM without hitting the network.
export function __setDosmCache(data) {
  cache = data ? { data, fetchedAtMs: Date.now() } : null;
}

// Test seam: replaces the upstream fetch without touching the global, so
// test clients can still talk to the in-process server.
export function __setDosmFetch(fn) {
  fetchImpls.default = fn;
}

export function __resetDosmService() {
  cache = null;
  fetchImpls.default = null;
}
