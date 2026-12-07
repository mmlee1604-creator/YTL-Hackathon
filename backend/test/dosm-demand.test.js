import test from 'node:test';
import assert from 'node:assert/strict';
import { api, makeTestApp } from './helpers.js';
import { __resetDosmService, __setDosmCache, __setDosmFetch } from '../src/services/dosm-service.js';

// Minimal fake OpenDOSM payloads shaped like the real lfs_qtr_state /
// lfs_month_youth / lfs_qtr_sru_age datasets (latest row per state wins).
function fakeDosmRows() {
  const quarters = ['2026-04-01', '2026-07-01'];
  const states = [
    ['Selangor', 4160.6, 2.0, 78.2],
    ['Johor', 2190.6, 2.4, 71.5],
    ['Sabah', 1908.7, 5.8, 70.8],
    ['W.P. Kuala Lumpur', 1215.8, 3.4, 76.3]
  ];
  const lfs = states.flatMap(([state, lf, uRate, pRate]) => quarters.map(date => ({
    state, date, lf,
    p_rate: pRate, u_rate: uRate,
    lf_outside: 0,
    lf_employed: Math.round((lf * (100 - uRate) / 100) * 10) / 10,
    lf_unemployed: Math.round((lf * uRate / 100) * 10) / 10
  })));
  const youth = [{ date: '2026-09-01', u_rate_15_24: 9.6, u_rate_15_30: 6.1, unemployed_15_24: 283.6, unemployed_15_30: 402.8 }];
  const sru = [{ age: '20-24', sru: 120.4, date: '2026-07-01', variable: 'persons' }];
  return { lfs, youth, sru };
}

test.afterEach(() => __resetDosmService());

test('GET /atlas/demand derives per-state demand indices from OpenDOSM data', async t => {
  const ctx = await makeTestApp();
  t.after(() => ctx.close());

  const { lfs, youth, sru } = fakeDosmRows();
  const responses = {
    lfs_qtr_state: lfs,
    lfs_month_youth: youth,
    lfs_qtr_sru_age: sru
  };
  const seen = [];
  __setDosmCache(null);
  __setDosmFetch(async url => {
    const id = new URL(url).searchParams.get('id');
    seen.push(id);
    return { ok: true, json: async () => responses[id] };
  });

  const response = await api(ctx.base, 'GET', '/api/atlas/demand');
  assert.equal(response.status, 200);
  const direct = response.body.data;

  assert.deepEqual([...new Set(seen)].sort(), ['lfs_month_youth', 'lfs_qtr_sru_age', 'lfs_qtr_state']);
  assert.equal(direct.states.SEL.state, 'Selangor');
  assert.equal(direct.states.SEL.date, '2026-07-01', 'latest quarter per state wins');
  assert.equal(direct.states.KUL.state, 'Kuala Lumpur', 'W.P. prefix normalised to atlas code');
  assert.equal(direct.national.youthUnemploymentRate, 9.6);
  assert.equal(direct.national.skillsRelatedUnderemploymentPersons, 120.4);

  // Indices are 0-100, the strongest state is 100, tight states outrank slack ones.
  const indices = Object.values(direct.states).map(s => s.demandIndex);
  assert.ok(indices.every(i => i >= 0 && i <= 100));
  assert.equal(indices.reduce((max, i) => Math.max(max, i), 0), 100);
  assert.ok(direct.states.SEL.demandIndex > direct.states.SBH.demandIndex, 'Selangor (u 2.0) outranks Sabah (u 5.8)');

  const second = await api(ctx.base, 'GET', '/api/atlas/demand');
  assert.equal(second.body.data.states.SEL.demandIndex, direct.states.SEL.demandIndex, 'route serves the cached derivation');
  assert.equal(second.body.data.cached, true, 'second call hits the cache');
  assert.match(second.body.meta.source, /OpenDOSM/);
});

test('GET /atlas/demand reports 502 when OpenDOSM is unreachable', async t => {
  const ctx = await makeTestApp();
  t.after(() => ctx.close());

  __setDosmCache(null);
  __setDosmFetch(async () => { throw new Error('network down'); });

  const response = await fetch(`${ctx.base}/api/atlas/demand`);
  // The route reports unavailability; the frontend falls back to seed data.
  assert.equal(response.status, 502);
  const payload = await response.json();
  assert.equal(payload.error.code, 'DOSM_UNAVAILABLE');
});
