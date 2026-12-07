const compareText = (a, b) => String(a).localeCompare(String(b), 'en');

export function gapsFor(requirements, scoreFor, skillNameFor = id => id) {
  return requirements.map(requirement => {
    const current = Number(scoreFor(requirement.skillId)) || 0;
    const gap = Math.max(0, requirement.level - current);
    return {
      skillId: requirement.skillId,
      level: requirement.level,
      weight: requirement.weight,
      current,
      gap,
      priority: gap * requirement.weight
    };
  }).sort((a, b) => b.priority - a.priority
    || b.weight - a.weight
    || compareText(skillNameFor(a.skillId), skillNameFor(b.skillId)));
}

export function hollandMatch(userHolland = [], jobHollandCode = '') {
  const mine = Array.isArray(userHolland) ? userHolland.filter(Boolean).slice(0, 3) : [];
  const theirs = String(jobHollandCode || '').split('').filter(Boolean);
  if (!mine.length || !theirs.length) return null;
  const weights = [3, 2, 1];
  let total = 0;
  let best = 0;
  mine.forEach((code, rank) => {
    best += weights[rank] * weights[rank];
    const at = theirs.indexOf(code);
    if (at >= 0) total += weights[rank] * weights[at];
  });
  return Math.round(100 * total / best);
}

export function compatibility(requirements, tags, scoreFor, profileInterests = [], userHolland = [], jobHollandCode = null) {
  const skillsMatch = Math.round(100 * requirements.reduce(
    (sum, requirement) => sum + Math.min((Number(scoreFor(requirement.skillId)) || 0) / requirement.level, 1) * requirement.weight,
    0
  ));
  const interestMatch = tags.some(tag => profileInterests.includes(tag)) ? 100 : 50;
  const holland = hollandMatch(userHolland, jobHollandCode);
  const fit = holland === null
    ? Math.round(0.85 * skillsMatch + 0.15 * interestMatch)
    : Math.round(0.70 * skillsMatch + 0.15 * interestMatch + 0.15 * holland);
  return {
    skillsMatch,
    interestMatch,
    ...(holland !== null ? { hollandMatch: holland } : {}),
    fit
  };
}

export function rankedCareers(jobs, scoreFor, profileInterests = [], userHolland = []) {
  return jobs.map(job => ({
    ...job,
    ...compatibility(job.requirements, job.tags ?? [], scoreFor, profileInterests, userHolland, job.hollandCode)
  })).sort((a, b) => b.fit - a.fit || compareText(a.title, b.title));
}

// A programme can run at institutions in several states; a course "is in" a state if any does.
export function courseInLocation(course, location) {
  return (course.locations ?? [course.location]).includes(location);
}

export function rankedCourses(courses, gaps, profile = {}) {
  const positive = gaps.filter(item => item.gap > 0);
  // Communication, teamwork, reporting and troubleshooting appear in almost every
  // technical catalogue programme. They are useful gap signals, but not enough to
  // make an HVAC or automotive programme relevant to a software role.
  const genericGapSkills = new Set(['communication', 'teamwork', 'reporting', 'troubleshoot']);
  const roleSpecific = positive.filter(item => !genericGapSkills.has(item.skillId));
  const fallback = positive.filter(item => genericGapSkills.has(item.skillId));
  return courses.map(course => ({
    ...course,
    relevance: roleSpecific
      .filter(item => course.skillIds.includes(item.skillId))
      .reduce((sum, item) => sum + item.priority, 0)
      + (
        roleSpecific.length === 0
          ? fallback.filter(item => course.skillIds.includes(item.skillId)).reduce((sum, item) => sum + item.priority, 0)
          : 0
      )
  })).sort((a, b) => b.relevance - a.relevance
    || Number(b.mode === profile.learningMode) - Number(a.mode === profile.learningMode)
    || Number(courseInLocation(b, profile.location)) - Number(courseInLocation(a, profile.location))
    || compareText(a.title, b.title));
}

const budgetLimits = {
  'RM0–RM500': 500,
  'RM501–RM1,500': 1500,
  Flexible: Infinity
};

// Only a known fee can rule a course out. An unknown fee (null) is never treated as free or as too
// expensive, so the course stays in and the roadmap tells the user to confirm the fee.
export function withinBudget(fee, budget) {
  if (fee === null || fee === undefined) return true;
  return fee <= (budgetLimits[budget] ?? Infinity);
}

export function matchesBudget(fee, mode, budget) {
  if (mode === 'All') return true;
  if (mode === 'verify') return fee === null;
  const limit = budgetLimits[budget] ?? Infinity;
  return fee !== null && fee <= limit;
}

export { compareText };
