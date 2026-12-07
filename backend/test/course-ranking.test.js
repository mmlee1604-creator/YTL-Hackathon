import test from 'node:test';
import assert from 'node:assert/strict';
import { createCourseRanker } from '../src/ai/course-ranking.js';

const job = { title: 'Junior Mobile Developer', summary: 'Build mobile applications.' };
const gaps = [{ skillId: 'javascript', gap: 2, current: 1, level: 3, priority: 0.6 }];
const skillNameFor = id => ({ javascript: 'JavaScript' })[id] ?? id;
const course = (id, relevance, skillIds = ['javascript']) => ({
  id,
  title: id,
  relevance,
  skillIds,
  mode: 'Online',
  locations: ['Online']
});

test('ILMU ranking reorders only known relevant catalogue courses and keeps the remaining order', async () => {
  let request;
  const rank = createCourseRanker({
    async completeJson(input) {
      request = JSON.parse(input.user);
      return { rankedCourseIds: ['course-b', 'not-in-catalogue', 'course-b'] };
    }
  });
  const courses = [course('course-a', 1), course('course-b', 2), course('unmatched', 0)];
  const result = await rank({ job, gaps, skillNameFor, profile: {}, courses });

  assert.deepEqual(result.map(item => item.id), ['course-b', 'course-a', 'unmatched']);
  assert.deepEqual(request.candidateCourses.map(item => item.id), ['course-a', 'course-b']);
});

test('ILMU ranking failure logs a warning and returns the deterministic order unchanged', async () => {
  const warnings = [];
  const rank = createCourseRanker({
    async completeJson() {
      throw new Error('offline');
    }
  }, { logger: { warn: message => warnings.push(message) } });
  const courses = [course('course-a', 1), course('course-b', 2)];

  assert.strictEqual(await rank({ job, gaps, skillNameFor, profile: {}, courses }), courses);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /rule-based ranking/);
});

test('an unusable ranking falls back instead of dropping candidates', async () => {
  const warnings = [];
  const rank = createCourseRanker({
    async completeJson() {
      return { rankedCourseIds: ['unknown'] };
    }
  }, { logger: { warn: message => warnings.push(message) } });
  const courses = [course('course-a', 1), course('course-b', 2)];

  assert.strictEqual(await rank({ job, gaps, skillNameFor, profile: {}, courses }), courses);
  assert.equal(warnings.length, 1);
});
