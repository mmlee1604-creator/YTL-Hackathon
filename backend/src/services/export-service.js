// Server-side PDF export: a printable roadmap (phases, tasks, course cards)
// and a profile overview (skills radar, chosen career, gaps). Data comes from
// the same services the JSON API uses, so PDFs always match what the app shows.

import PDFDocument from 'pdfkit';
import { AppError } from '../middleware/errors.js';
import { colors, createLayout, fonts, MARGIN } from '../pdf/layout.js';
import { drawRadarPanel } from '../pdf/radar.js';
import { getProfileState, getSkills } from './profile-service.js';
import { getJourney, getRoadmap } from './journey-service.js';
import { getCareer } from './career-service.js';

const noAi = { explainMatch: async () => null };

function createDoc() {
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 44, bottom: 44, left: MARGIN, right: MARGIN },
    info: { Producer: 'Jom Kerjah', Creator: 'Jom Kerjah' }
  });
  const font = fonts(doc);
  return { doc, font };
}

function fileNameFor(name, kind) {
  const slug = String(name || 'candidate')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'candidate';
  return `jomkerja-${kind}-${slug}.pdf`;
}

function personName(profile, user) {
  return profile?.name || user?.name || 'Candidate';
}

async function exportableProfile(db, userId, user) {
  const skills = await getSkills(db, userId);
  const profile = await getProfileState(db, userId, skills);
  if (!profile) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
  return { skills, profile, name: personName(profile, user) };
}

function pdfResponse(res, doc, layout, filename) {
  return new Promise(resolve => {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => {
      const buffer = Buffer.concat(chunks);
      res.setHeader('Content-Length', buffer.length);
      res.end(buffer);
      resolve();
    });
    layout.finish();
    doc.end();
  });
}

const titleCase = id => String(id || '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const preferenceRow = (label, value) => value ? `${label}: ${value}` : null;

const RM = amount => (amount == null ? '—' : `RM ${Number(amount).toLocaleString('en-MY')}`);

function formatWeeks(weeks) {
  return weeks === 1 ? '1 week' : `${weeks} weeks`;
}

function courseFeeText(course) {
  if (!course) return null;
  if (course.feeFree || course.fee === 0) return 'Free';
  if (course.fee == null) return null;
  return RM(course.fee);
}

function courseOfferingText(task) {
  const offering = task.course?.offerings?.[0];
  if (!offering) return null;
  const parts = [
    offering.institution?.name,
    offering.institution?.state,
    offering.durationText
  ].filter(Boolean);
  return parts.join(' · ') || null;
}

// --------------------------------------------------------------- roadmap PDF

function coverBlock(doc, layout, font, { name, targetTitle, fit, compatibility, roadmap, progress }) {
  layout.space(4);
  doc.save();
  doc.font(font.extrabold).fontSize(24).fillColor(colors.ink);
  doc.text(targetTitle, MARGIN, layout.y);
  layout.y = doc.y + 8;
  doc.font(font.regular).fontSize(11).fillColor(colors.muted);
  doc.text(`A personalised upskilling plan for ${name}`, MARGIN, layout.y);
  layout.y = doc.y + 10;
  doc.restore();

  const chips = [
    roadmap.weeklyHours ? `${roadmap.weeklyHours} hrs / week` : null,
    roadmap.startDate ? `Starts ${roadmap.startDate}` : null,
    roadmap.planSource === 'ai' ? 'AI-tailored plan' : 'Rules-based plan',
    progress ? `${progress.percent}% complete` : null
  ].filter(Boolean);

  let chipX = MARGIN;
  const chipY = layout.y;
  for (const chip of chips) {
    chipX += layout.chip(chip, { x: chipX, y: chipY, color: colors.mint, textColor: colors.teal }) + 8;
    if (chipX > layout.pageWidth - MARGIN - 80) break;
  }
  layout.y = chipY + 26;

  const stats = [
    { label: 'Career fit', value: fit != null ? `${fit}%` : '—' },
    { label: 'Skills match', value: compatibility ? `${compatibility.skillsMatch}%` : '—' },
    { label: 'Interest match', value: compatibility ? `${compatibility.interestMatch}%` : '—' },
    { label: 'Tasks done', value: progress ? `${progress.done}/${progress.total}` : '—' }
  ];
  const gapX = 10;
  const boxWidth = (layout.contentWidth - gapX * 3) / 4;
  const boxHeight = 54;
  layout.ensureSpace(boxHeight);
  stats.forEach((stat, i) => {
    const x = MARGIN + i * (boxWidth + gapX);
    const y = layout.y;
    doc.save();
    doc.roundedRect(x, y, boxWidth, boxHeight, 3).fillColor(colors.white).fill()
      .lineWidth(1).strokeColor(colors.line).stroke();
    doc.font(font.regular).fontSize(8.5).fillColor(colors.muted);
    doc.text(stat.label.toUpperCase(), x + 10, y + 10, { characterSpacing: 1, lineBreak: false });
    doc.font(font.extrabold).fontSize(17).fillColor(colors.ink);
    doc.text(stat.value, x + 10, y + 26, { lineBreak: false });
    doc.restore();
  });
  layout.y += boxHeight + 14;

  if (roadmap.summary) {
    layout.sectionTitle('Why this plan', { spaceBefore: 6 });
    layout.paragraph(roadmap.summary, { size: 10 });
  }
}

function taskRow(doc, layout, font, task, startY) {
  const boxSize = 11;
  const indent = 6;
  const textX = MARGIN + boxSize + 10;
  const textWidth = layout.contentWidth - boxSize - 10 - indent;

  doc.save();
  doc.roundedRect(MARGIN + indent, startY + 2, boxSize, boxSize, 2.5)
    .lineWidth(1.2)
    .strokeColor(task.completed ? colors.teal : colors.muted)
    .fillColor(task.completed ? colors.teal : colors.white)
    .fillAndStroke();
  if (task.completed) {
    // simple check mark
    doc.moveTo(MARGIN + indent + 2.5, startY + 7.5)
      .lineTo(MARGIN + indent + 4.8, startY + 10)
      .lineTo(MARGIN + indent + 8.5, startY + 4.5)
      .lineWidth(1.6).strokeColor(colors.white).stroke();
  }
  doc.font(task.completed ? font.regular : font.semibold)
    .fontSize(10.5)
    .fillColor(task.completed ? colors.muted : colors.ink);
  doc.text(task.title, textX, startY, { width: textWidth });
  let y = doc.y;
  doc.restore();

  if (task.gap && task.gap.required != null) {
    const gapText = `Evidence ${task.gap.current ?? 0} → target ${task.gap.required}`;
    doc.save();
    doc.font(font.medium).fontSize(8.5).fillColor(colors.accentDark);
    doc.text(gapText, textX, y + 1, { lineBreak: false });
    doc.restore();
    y += 13;
  }

  if (task.course) {
    const offering = courseOfferingText(task);
    const fee = courseFeeText(task.course);
    const line = [task.course.providerName, offering, fee].filter(Boolean).join('  ·  ');
    if (line) {
      doc.save();
      doc.font(font.regular).fontSize(8.5).fillColor(colors.muted);
      doc.text(line, textX, y + 1, { width: textWidth });
      y = doc.y;
      doc.restore();
    }
  }

  if (task.reason) {
    doc.save();
    doc.font(font.regular).fontSize(8.5).fillColor(colors.muted);
    const notes = task.reason.length > 220 ? task.reason.slice(0, 217) + '…' : task.reason;
    doc.text(notes, textX, y + 1, { width: textWidth });
    y = doc.y;
    doc.restore();
  }

  return Math.max(y, startY + boxSize) + 9;
}

export async function generateRoadmapPdf(db, userId, user, res) {
  const roadmapState = await getRoadmap(db, userId);
  if (!roadmapState) {
    throw new AppError(409, 'ROADMAP_REQUIRED', 'Generate a roadmap before exporting it.');
  }
  const { skills, profile, name } = await exportableProfile(db, userId, user);
  const career = await getCareer(db, userId, roadmapState.roadmap.targetJobId, noAi);

  const { doc, font } = createDoc();
  const layout = createLayout(doc, { title: 'Upskilling roadmap', subtitle: name, font });

  coverBlock(doc, layout, font, {
    name,
    targetTitle: roadmapState.roadmap.targetTitle,
    fit: career.fit,
    compatibility: career.compatibility,
    roadmap: roadmapState.roadmap,
    progress: roadmapState.progress
  });

  let weekCursor = 1;
  for (const phase of roadmapState.phases) {
    layout.sectionTitle(phase.title);
    if (phase.goal) layout.paragraph(phase.goal, { size: 9.5 });

    const weeks = phase.weeks ?? 0;
    const weekLabel = weeks
      ? weeks === 1
        ? `Week ${weekCursor}`
        : `Weeks ${weekCursor}–${weekCursor + weeks - 1}`
      : null;
    if (weekLabel) {
      layout.chip(weekLabel, { x: MARGIN, y: layout.y, color: colors.accentLight, textColor: colors.accentDark });
      layout.y += 24;
    }
    weekCursor += weeks;

    for (const task of phase.tasks) {
      layout.ensureSpace(46);
      layout.y = taskRow(doc, layout, font, task, layout.y);
    }
    layout.space(6);
  }

  // Focus skills from the stored snapshot, for a glanceable summary.
  const focusSkills = roadmapState.roadmap.skillIds
    ?.map(id => skills.find(skill => skill.id === id))
    .filter(Boolean) ?? [];
  if (focusSkills.length) {
    layout.sectionTitle('Focus skills');
    layout.paragraph(focusSkills.map(skill => skill.name).join(' · '), { size: 10 });
  }

  return pdfResponse(res, doc, layout, fileNameFor(name, 'roadmap'));
}

// -------------------------------------------------------------- profile PDF

function kvLine(doc, layout, font, pairs, y) {
  const filtered = pairs.filter(([, value]) => value != null && value !== '');
  if (!filtered.length) return y;
  doc.save();
  doc.font(font.medium).fontSize(9.5).fillColor(colors.ink);
  let x = MARGIN;
  for (const [label, value] of filtered) {
    const labelWidth = doc.widthOfString(`${label}  `);
    const valueWidth = doc.widthOfString(value);
    if (x + labelWidth + valueWidth > layout.pageWidth - MARGIN) break;
    doc.text(`${label}  `, x, y, { continued: true, lineBreak: false }).fillColor(colors.muted);
    doc.text(value, x + labelWidth, y, { lineBreak: false });
    x += labelWidth + valueWidth + 18;
  }
  doc.restore();
  return y + 14;
}

export async function generateProfilePdf(db, userId, user, res) {
  const { skills, profile, name } = await exportableProfile(db, userId, user);
  const journey = await getJourney(db, userId);
  const roadmapState = await getRoadmap(db, userId);
  const targetJobId = journey.targetJobId ?? roadmapState?.roadmap.targetJobId ?? null;
  const career = targetJobId
    ? await getCareer(db, userId, targetJobId, noAi).catch(() => null)
    : null;

  const { doc, font } = createDoc();
  const layout = createLayout(doc, { title: 'Profile overview', subtitle: name, font });

  // ---- header
  layout.space(4);
  doc.save();
  doc.font(font.extrabold).fontSize(22).fillColor(colors.ink);
  doc.text(name, MARGIN, layout.y);
  layout.y = doc.y + 4;
  if (profile.headline) {
    doc.font(font.regular).fontSize(11).fillColor(colors.muted);
    doc.text(profile.headline, MARGIN, layout.y);
    layout.y = doc.y + 10;
  }
  doc.restore();

  let cursor = layout.y;
  cursor = kvLine(doc, layout, font, [
    ['Qualification', titleCase(profile.qualification)],
    ['Field', profile.field],
    ['Location', profile.location]
  ], cursor);
  cursor = kvLine(doc, layout, font, [
    ['Learning budget', profile.budget],
    ['Weekly hours', profile.hours ? `${profile.hours} hrs` : null],
    ['Learning mode', profile.learningMode],
    ['Interests', profile.interests?.map(titleCase).join(', ') || null]
  ], cursor);
  layout.y = cursor;

  if (profile.experience) {
    layout.paragraph('Experience summary', { size: 9.5, color: colors.ink });
    layout.paragraph(profile.experience, { size: 9.5 });
  }

  if (profile.projects) {
    layout.paragraph('Projects', { size: 9.5, color: colors.ink });
    layout.paragraph(profile.projects, { size: 9.5 });
  }

  // ---- skills radar
  layout.sectionTitle('Skill profile');
  const radarHeight = 250;
  const box = layout.panel({ height: radarHeight });
  drawRadarPanel(doc, { x: box.x, y: box.y, width: box.width, height: radarHeight, skills, font });

  // ---- evidence table grouped by category
  layout.sectionTitle('Evidence levels');
  const byCategory = new Map();
  for (const skill of skills) {
    if (!byCategory.has(skill.category)) byCategory.set(skill.category, []);
    byCategory.get(skill.category).push(skill);
  }
  for (const [category, categorySkills] of byCategory) {
    layout.ensureSpace(24 + categorySkills.length * 16);
    doc.save();
    doc.font(font.semibold).fontSize(10).fillColor(colors.ink);
    doc.text(category, MARGIN, layout.y);
    doc.restore();
    layout.y += 15;
    for (const skill of categorySkills) {
      layout.ensureSpace(18);
      const rowY = layout.y;
      doc.save();
      doc.font(font.regular).fontSize(9.5).fillColor(colors.ink);
      doc.text(skill.name, MARGIN, rowY, { lineBreak: false });
      doc.font(font.medium).fontSize(9).fillColor(colors.accentDark);
      const levelText = `Level ${skill.evidenceLevel}`;
      doc.text(levelText, layout.pageWidth - MARGIN - 150 - 40, rowY, { lineBreak: false, align: 'left', width: 40 });
      doc.restore();
      layout.bar({
        x: layout.pageWidth - MARGIN - 150,
        y: rowY + 3,
        width: 150,
        ratio: skill.evidenceLevel / 5
      });
      layout.y = rowY + 15;
    }
    layout.space(6);
  }

  // ---- chosen career
  if (career) {
    layout.sectionTitle(`Chosen career: ${career.title}`);
    const summary = [
      career.summary,
      `Fit score: ${career.fit}% (skills ${career.compatibility.skillsMatch}%, interests ${career.compatibility.interestMatch}%)`,
      career.hollandMatch != null ? `Holland alignment: ${career.compatibility.hollandMatch}%` : null
    ].filter(Boolean).join('\n');
    layout.paragraph(summary, { size: 9.5 });

    // ---- gap table
    const gaps = (career.gaps ?? []).filter(gap => gap.gap > 0);
    if (gaps.length) {
      layout.sectionTitle('Skill gaps to close', { spaceBefore: 10 });
      layout.paragraph('Sorted by priority — the gap size weighted by how much the career needs the skill.', { size: 9 });
      for (const gap of gaps) {
        layout.ensureSpace(20);
        const rowY = layout.y;
        doc.save();
        doc.font(font.regular).fontSize(9.5).fillColor(colors.ink);
        doc.text(gap.skillName, MARGIN, rowY, { lineBreak: false, width: 180 });
        doc.font(font.medium).fontSize(9).fillColor(colors.muted);
        doc.text(`Now ${gap.current}  →  Need ${gap.level}`, MARGIN + 190, rowY, { lineBreak: false, width: 110 });
        doc.restore();
        layout.bar({
          x: layout.pageWidth - MARGIN - 150,
          y: rowY + 3,
          width: 150,
          ratio: gap.priority
        });
        layout.y = rowY + 16;
      }
    } else {
      layout.sectionTitle('Skill gaps to close', { spaceBefore: 10 });
      layout.paragraph('No gaps left against the chosen career — you meet every skill requirement. Great work!', { size: 9.5 });
    }

    if (roadmapState) {
      layout.sectionTitle('Roadmap snapshot', { spaceBefore: 12 });
      const focus = roadmapState.roadmap.skillIds
        ?.map(id => skills.find(skill => skill.id === id)?.name)
        .filter(Boolean) ?? [];
      layout.paragraph([
        `Progress: ${roadmapState.progress.done}/${roadmapState.progress.total} tasks (${roadmapState.progress.percent}%)`,
        focus.length ? `Focus skills: ${focus.join(' · ')}` : null,
        roadmapState.roadmap.planSource === 'ai' ? 'Plan: AI-tailored' : 'Plan: rules-based'
      ].filter(Boolean).join('\n'), { size: 9.5 });
    }
  } else {
    layout.sectionTitle('Chosen career');
    layout.paragraph('No target career chosen yet. Pick one in the app to see your fit and skill gaps here.', { size: 9.5 });
  }

  return pdfResponse(res, doc, layout, fileNameFor(name, 'profile'));
}
