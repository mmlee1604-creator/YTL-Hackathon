import test from 'node:test';
import assert from 'node:assert/strict';
import { extractText, getDocumentProxy } from 'unpdf';
import { api, demoToken, makeTestApp } from './helpers.js';

async function fetchPdf(base, path, { token } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${base}${path}`, { headers });
  const buffer = Buffer.from(await response.arrayBuffer());
  return { status: response.status, contentType: response.headers.get('content-type'), buffer };
}

async function pdfText(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  // Character-spaced labels (header/stat boxes) extract with a space between
  // every letter, so assertions run against a space-collapsed copy.
  return text.replace(/\s+/g, '');
}

test('profile.pdf exports an authenticated candidate profile', async t => {
  const ctx = await makeTestApp();
  t.after(() => ctx.close());

  const unauthorized = await fetchPdf(ctx.base, '/api/me/profile.pdf');
  assert.equal(unauthorized.status, 401);

  const token = await demoToken(ctx.base, 'aina', { target: 'junior-data-analyst' });
  const result = await fetchPdf(ctx.base, '/api/me/profile.pdf', { token });
  assert.equal(result.status, 200);
  assert.match(result.contentType, /application\/pdf/);
  assert.ok(result.buffer.length > 5000, `expected a substantive PDF, got ${result.buffer.length} bytes`);
  assert.equal(result.buffer.subarray(0, 5).toString('utf8'), '%PDF-');

  const text = await pdfText(result.buffer);
  assert.match(text, /Aina/);
  assert.match(text, /Experiencesummary/);
  assert.match(text, /Skillprofile/);
  assert.match(text, /Evidencelevels/);
  assert.match(text, /DataAnalyst/i);
  assert.match(text, /Skillgapstoclose/);
});

test('profile.pdf works without a chosen career', async t => {
  const ctx = await makeTestApp();
  t.after(() => ctx.close());

  const session = await api(ctx.base, 'POST', '/api/session');
  const result = await fetchPdf(ctx.base, '/api/me/profile.pdf', { token: session.body.data.token });
  assert.equal(result.status, 200);
  const text = await pdfText(result.buffer);
  assert.match(text, /Notargetcareerchosenyet/);
});

test('roadmap.pdf exports the generated roadmap with phases and tasks', async t => {
  const ctx = await makeTestApp();
  t.after(() => ctx.close());

  const token = await demoToken(ctx.base, 'aina', { target: 'junior-data-analyst' });
  const generated = await api(ctx.base, 'POST', '/api/me/roadmap', {
    token, body: { weeklyHours: 8, startDate: '2026-01-05' }
  });
  assert.equal(generated.status, 201);

  const result = await fetchPdf(ctx.base, '/api/me/roadmap.pdf', { token });
  assert.equal(result.status, 200);
  assert.match(result.contentType, /application\/pdf/);
  assert.ok(result.buffer.length > 5000, `expected a substantive PDF, got ${result.buffer.length} bytes`);
  assert.equal(result.buffer.subarray(0, 5).toString('utf8'), '%PDF-');

  const text = await pdfText(result.buffer);
  assert.match(text, /DataAnalyst/i);
  assert.match(text, /BuildFoundations/);
  assert.match(text, /UpskillwithTraining/);
  assert.match(text, /BuildRealProjects/);
  assert.match(text, /PrepareforJobs/);
  assert.match(text, /Weeks1–/);
  assert.match(text, /Focusskills/);
});

test('roadmap.pdf fails cleanly when no roadmap exists', async t => {
  const ctx = await makeTestApp();
  t.after(() => ctx.close());

  const token = await demoToken(ctx.base, 'aina', { target: 'junior-data-analyst' });
  const result = await api(ctx.base, 'GET', '/api/me/roadmap.pdf', { token });
  assert.equal(result.status, 409);
  assert.equal(result.body.error.code, 'ROADMAP_REQUIRED');
});

test('completed tasks are checked off in the roadmap PDF', async t => {
  const ctx = await makeTestApp();
  t.after(() => ctx.close());

  const token = await demoToken(ctx.base, 'aina', { target: 'junior-data-analyst' });
  const generated = await api(ctx.base, 'POST', '/api/me/roadmap', {
    token, body: { weeklyHours: 8, startDate: '2026-01-05' }
  });
  const firstTask = generated.body.data.phases[0].tasks[0];
  const patched = await api(ctx.base, 'PATCH', `/api/me/roadmap/tasks/${firstTask.id}`, {
    token, body: { completed: true }
  });
  assert.equal(patched.status, 200);

  const result = await fetchPdf(ctx.base, '/api/me/roadmap.pdf', { token });
  assert.equal(result.status, 200);
  const text = await pdfText(result.buffer);
  assert.match(text, /TASKSDONE/i);
  assert.match(text, /1\/11/);
  assert.equal(result.buffer.length > 5000, true);
});
