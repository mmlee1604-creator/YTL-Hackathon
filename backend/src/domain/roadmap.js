import { courseInLocation, gapsFor, rankedCourses, withinBudget } from './scoring.js';

export const FOUNDATION_BASE_WEEKS = [2, 3, 2, 1];
const PRACTICAL_SKILLS = new Set(['tools', 'auto', 'electrical', 'safety', 'sensors']);

export function phaseWeeks(weeklyHours) {
  return FOUNDATION_BASE_WEEKS.map(base => Math.max(1, Math.ceil(base * 5 / weeklyHours)));
}

function foundationTask(skillId, skillNameFor, gap, course) {
  const label = skillNameFor(skillId);
  const title = PRACTICAL_SKILLS.has(skillId)
    ? `Review ${label} with a qualified instructor or supervisor.`
    : `Study the fundamentals of ${label} and document a practice example.`;
  return {
    id: `skill-${skillId}`,
    title,
    courseId: course ? course.id : null,
    skillIds: [skillId],
    gap: gap ? { current: gap.current, required: gap.level, weight: gap.weight } : null
  };
}

export function formatWeeks(weeks) {
  if (!weeks) return null;
  if (weeks < 8) return `${weeks} week${weeks === 1 ? '' : 's'}`;
  const months = Math.round(weeks / 4.345);
  if (months < 24) return `about ${months} months`;
  const years = Math.round(months / 12 * 2) / 2;
  return `about ${years} years`;
}

function durationLabel(course) {
  const low = formatWeeks(course.minWeeks);
  const high = formatWeeks(course.maxWeeks);
  if (!low) return null;
  return high && high !== low ? `${low} to ${high}` : low;
}

// Real programmes run for months or years, so the roadmap task is about choosing and applying,
// not "exploring". Illustrative sample courses keep their original wording.
function trainingTaskTitle(course, courseId) {
  if (!course) return `Explore the ${courseId} example pathway.`;
  if (course.isIllustrative) return `Explore the ${course.title} example pathway.`;
  const duration = durationLabel(course);
  return `Check entry requirements and intake dates for ${course.title}${duration ? ` (${duration})` : ''}, then shortlist an institution.`;
}

const MAX_FOCUS_SKILLS = 3;

const inUserLocation = (course, profile) => Boolean(profile?.location) && courseInLocation(course, profile.location);

// Short upskilling courses come first, then certificates, then diplomas and degrees.
const KIND_ORDER = { short_course: 0, certificate: 1 };
const kindRank = course => KIND_ORDER[course.levelGroup] ?? (course.levelGroup ? 2 : 1);

const isQualification = course => Boolean(course.levelGroup) && course.levelGroup !== 'short_course';

// Plain-language facts about a real TVET course. Unknowns are stated, never guessed.
function courseNotes(course, profile) {
  if (!course || course.isIllustrative) return [];
  const notes = [];
  const duration = durationLabel(course);
  if (isQualification(course)) {
    notes.push(`Full qualification${course.qualificationLevel ? ` (${course.qualificationLevel})` : ''}${duration ? `, ${duration}` : ''}. This is a long-term commitment; this roadmap covers choosing and applying.`);
  } else if (course.levelGroup === 'short_course') {
    notes.push(`Short course${duration ? `, ${duration}` : ''}. It can run alongside the rest of this plan.`);
  } else if (duration) {
    notes.push(`Duration ${duration}.`);
  }
  const wanted = profile?.location;
  const places = course.locations ?? [];
  if (wanted && places.length) {
    notes.push(places.includes(wanted)
      ? `Offered in ${wanted}.`
      : `Not listed in ${wanted}. Offered in ${places.slice(0, 3).join(', ')}.`);
  }
  if (course.fee === 0) notes.push('Tuition-free according to the portal.');
  else if (typeof course.fee === 'number') notes.push(`Listed fee: RM${course.fee}.`);
  else notes.push('Fee not listed. Confirm it with the institution.');
  if (course.modeAssumed) notes.push('Delivery mode is not listed (in person assumed).');
  return notes;
}
const MAX_SUGGESTED_COURSES = 3;

// Focus skills are the biggest weighted gaps for the target job. Courses are chosen skill by skill,
// in that priority order, so the most important gap gets its best-matching programme first.
// A course that covers several focus skills satisfies all of them; any remaining slots go to the
// next most relevant courses for the other gaps.
export function deriveRoadmapInputs(
  { job, scoreFor, skillNameFor, profile, courses, savedCourseIds = [] },
  { rankedCourseList = null } = {}
) {
  const positive = gapsFor(job.requirements, scoreFor, skillNameFor).filter(item => item.gap > 0);
  const skillIds = positive.slice(0, MAX_FOCUS_SKILLS).map(item => item.skillId);
  const ranked = (rankedCourseList ?? rankedCourses(courses, positive, profile))
    .filter(course => course.relevance > 0 && !savedCourseIds.includes(course.id)
      && withinBudget(course.fee, profile?.budget));
  const rankOrder = new Map(ranked.map((course, index) => [course.id, index]));

  const picked = [];
  for (const skillId of skillIds) {
    if (picked.length >= MAX_SUGGESTED_COURSES) break;
    if (picked.some(course => course.skillIds.includes(skillId))) continue;
    const candidates = ranked.filter(course => course.skillIds.includes(skillId) && !picked.includes(course));
    // Same skill: most relevant first, then offered in the learner's state, then shorter upskilling
    // options before full qualifications. Array.sort is stable, so ties keep the ranked order.
    candidates.sort((x, y) => (rankedCourseList
      ? rankOrder.get(x.id) - rankOrder.get(y.id)
      : y.relevance - x.relevance
        || Number(inUserLocation(y, profile)) - Number(inUserLocation(x, profile))
        || kindRank(x) - kindRank(y)));
    if (candidates[0]) picked.push(candidates[0]);
  }
  // Remaining slots go to courses for smaller gaps that no picked course covers yet.
  const covered = () => new Set(picked.flatMap(course => course.skillIds));
  for (const course of ranked) {
    if (picked.length >= MAX_SUGGESTED_COURSES) break;
    if (picked.includes(course)) continue;
    const have = covered();
    if (positive.some(item => course.skillIds.includes(item.skillId) && !have.has(item.skillId))) picked.push(course);
  }

  return { skillIds, courseIds: picked.map(course => course.id) };
}
export function buildRoadmap({ job, scoreFor, skillNameFor, profile, courses, savedCourseIds = [], weeklyHours, snapshot = null }) {
  const { skillIds: gapSkillIds, courseIds: suggestedCourseIds } = snapshot
    ?? deriveRoadmapInputs({ job, scoreFor, skillNameFor, profile, courses, savedCourseIds });

  const courseById = new Map(courses.map(course => [course.id, course]));
  const trainingCourseIds = [...new Set([...suggestedCourseIds, ...savedCourseIds])];

  const gapBySkill = new Map(gapsFor(job.requirements, scoreFor, skillNameFor).map(item => [item.skillId, item]));
  const focusSet = new Set(gapSkillIds);
  const trainingCourses = trainingCourseIds.map(id => courseById.get(id)).filter(Boolean);

  const foundation = gapSkillIds.map(skillId => {
    const course = trainingCourses.find(candidate => candidate.skillIds.includes(skillId));
    const gap = gapBySkill.get(skillId);
    return foundationTask(skillId, skillNameFor, gap && gap.gap > 0 ? gap : null, course);
  });
  if (foundation.length < 2) {
    foundation.push({ id: 'foundation-inventory', title: 'Map two examples from your experience to the sample role requirements.', courseId: null });
  }
  if (foundation.length < 2) {
    foundation.push({ id: 'foundation-review', title: 'Choose one existing skill to demonstrate more clearly in your portfolio.', courseId: null });
  }

  const training = trainingCourseIds.map(courseId => {
    const course = courseById.get(courseId);
    const covers = course ? course.skillIds.filter(skillId => focusSet.has(skillId)) : [];
    return {
      id: `course-${courseId}`,
      title: trainingTaskTitle(course, courseId),
      courseId: course ? course.id : null,
      skillIds: covers,
      gap: null,
      kind: course ? (isQualification(course) ? 'qualification' : course.levelGroup) : null,
      notes: courseNotes(course, profile)
    };
  });
  if (!training.length) {
    training.push({ id: 'training-review', title: 'Compare one official training pathway with the sample role requirements.', courseId: null });
  }

  const projectBriefs = job.projects ?? job.project ?? [];
  const projects = projectBriefs.map((brief, index) => ({ id: `project-${index + 1}`, title: brief, courseId: null }));

  const prepare = [
    { id: 'prepare-resume', title: `Update your demo resume with evidence relevant to ${job.title}.`, courseId: null },
    { id: 'prepare-interview', title: 'Prepare two interview examples that explain your actions and results.', courseId: null },
    { id: 'prepare-application', title: `Draft a tailored application for a sample ${job.title} role.`, courseId: null }
  ];

  const weeks = phaseWeeks(weeklyHours);

  return [
    { id: 'foundations', title: 'Build Foundations', goal: 'Develop the evidence you need for this role.', weeks: weeks[0], tasks: foundation },
    {
      id: 'training',
      title: 'Upskill with Training',
      goal: 'Check provider options and plan a realistic study schedule.',
      weeks: weeks[1],
      tasks: [...training, { id: 'training-schedule', title: 'Set recurring study time and record weekly practice goals.', courseId: null }]
    },
    { id: 'projects', title: 'Build Real Projects', goal: 'Create a portfolio example you can describe in an interview.', weeks: weeks[2], tasks: projects },
    { id: 'prepare', title: 'Prepare for Jobs', goal: 'Translate your experience into an application for the target role.', weeks: weeks[3], tasks: prepare }
  ];
}

// Layers a validated AI plan over the rule-based phases. Structure, ids and courses never change;
// only wording (goals, rewritable titles) and a per-task reason are added.
export function applyPlan(phases, plan) {
  if (!plan) return phases;
  return phases.map(phase => ({
    ...phase,
    goal: plan.phaseGoals?.[phase.id] ?? phase.goal,
    tasks: phase.tasks.map(task => {
      const edit = plan.tasks?.[task.id];
      if (!edit) return task;
      return { ...task, title: edit.title ?? task.title, ...(edit.reason ? { reason: edit.reason } : {}) };
    })
  }));
}

export function flattenTasks(phases) {
  return phases.flatMap(phase => phase.tasks);
}

export function computeProgress(phases, completedIds = new Set()) {
  const tasks = flattenTasks(phases);
  const done = tasks.filter(task => completedIds.has(task.id)).length;
  const nextTask = tasks.find(task => !completedIds.has(task.id)) ?? null;
  return {
    done,
    total: tasks.length,
    percent: tasks.length ? Math.round(100 * done / tasks.length) : 0,
    nextTaskId: nextTask ? nextTask.id : null
  };
}

export function withCompletion(phases, completedIds = new Set()) {
  return phases.map(phase => ({
    ...phase,
    tasks: phase.tasks.map(task => ({ ...task, completed: completedIds.has(task.id) }))
  }));
}
