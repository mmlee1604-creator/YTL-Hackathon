// Vector radar chart for the profile PDF, mirroring the SPA's radarGraphic()
// (frontend/public/js/app.js): rings, spokes, a filled values polygon and an
// axis label per skill. Skills are capped so labels stay readable in print.

import { colors } from './layout.js';

const MAX_AXES = 12;
const MAX_LEVEL = 5;
const LABEL_FONT_SIZE = 8.5;
const LABEL_MAX_CHARS = 18;

function polygonPoints(cx, cy, r, n) {
  return Array.from({ length: n }, (_, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  });
}

// picks the most relevant skills: scored first (highest level), then unscored.
export function selectAxes(skills) {
  const scored = skills
    .filter(skill => skill.evidenceLevel > 0)
    .sort((a, b) => b.evidenceLevel - a.evidenceLevel || a.name.localeCompare(b.name));
  const unscored = skills
    .filter(skill => skill.evidenceLevel === 0)
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...scored, ...unscored].slice(0, MAX_AXES);
}

// Truncated label text for a skill axis.
const labelFor = skill => {
  const name = skill.name;
  return name.length > LABEL_MAX_CHARS ? name.slice(0, LABEL_MAX_CHARS - 1) + '…' : name;
};

// Where a label sits relative to its axis point, mirroring drawRadar's rules.
function labelPlacement([x, y], cx, cy, width) {
  const above = y < cy;
  const right = x >= cx;
  if (Math.abs(x - cx) < 1) {
    return { x: x - width / 2, y: above ? y - 12 : y + 5 };
  }
  return { x: right ? x + 8 : x - 8 - width, y: above ? y - 10 : y + 4 };
}

// Measures how far the labels reach beyond the circle, left and right of the
// centre, at a given radius. Pure: nothing is drawn.
function labelOverhangs(doc, { cy, radius, skills, font }) {
  const axes = selectAxes(skills);
  const n = Math.max(3, axes.length);
  const outer = polygonPoints(0, cy, radius, n);
  doc.save();
  doc.font(font.medium).fontSize(LABEL_FONT_SIZE);
  let left = -radius;
  let right = radius;
  outer.forEach(([x, y], i) => {
    const skill = axes[i];
    if (!skill) return;
    const w = doc.widthOfString(labelFor(skill));
    const place = labelPlacement([x, y], 0, cy, w);
    left = Math.min(left, place.x);
    right = Math.max(right, place.x + w);
  });
  doc.restore();
  return { left: -left, right }; // distances from the centre outwards
}

// Draws the radar centred at (cx, cy) with the given radius. Returns the
// horizontal extents of everything drawn, labels included.
export function drawRadar(doc, { cx, cy, radius, skills, font }) {
  const axes = selectAxes(skills);
  const n = Math.max(3, axes.length);
  const rings = [1, 2, 3, 4, 5];

  doc.save();
  doc.lineCap('round');

  for (const ring of rings) {
    const points = polygonPoints(cx, cy, (radius * ring) / rings.length, n);
    points.forEach(([x, y], i) => {
      if (i === 0) doc.moveTo(x, y);
      else doc.lineTo(x, y);
    });
    doc.closePath();
    doc.lineWidth(0.6).strokeColor(colors.line).stroke();
  }

  const outer = polygonPoints(cx, cy, radius, n);
  outer.forEach(([x, y]) => {
    doc.moveTo(cx, cy);
    doc.lineTo(x, y);
    doc.lineWidth(0.6).strokeColor(colors.line).stroke();
  });

  const values = outer.map(([x, y], i) => {
    const level = Math.max(0, Math.min(MAX_LEVEL, axes[i]?.evidenceLevel ?? 0));
    const scale = level / MAX_LEVEL;
    return [cx + (x - cx) * scale, cy + (y - cy) * scale];
  });
  values.forEach(([x, y], i) => {
    if (i === 0) doc.moveTo(x, y);
    else doc.lineTo(x, y);
  });
  doc.closePath();
  doc.fillColor(colors.accent).fillOpacity(0.27).fill();
  doc.lineWidth(1.6).strokeColor(colors.accent).fillOpacity(1).stroke();

  doc.fillColor(colors.ink);
  let minX = cx - radius;
  let maxX = cx + radius;
  doc.font(font.medium).fontSize(LABEL_FONT_SIZE);
  outer.forEach(([x, y], i) => {
    const skill = axes[i];
    if (!skill) return;
    doc.circle(x, y, 2.2).fill();
    const w = doc.widthOfString(labelFor(skill));
    const place = labelPlacement([x, y], cx, cy, w);
    doc.text(labelFor(skill), place.x, place.y, { lineBreak: false });
    minX = Math.min(minX, place.x);
    maxX = Math.max(maxX, place.x + w);
  });

  doc.restore();
  return { left: minX, right: maxX, cy };
}

// Panel-friendly entry point: draws the radar plus level markers on the side.
// The radar (labels included) and the legend are sized to fit the panel
// together and centred as one group, so long left-side labels don't push the
// chart off-centre.
export function drawRadarPanel(doc, { x, y, width, height, skills, font }) {
  const markers = [5, 3, 1];
  const legendLabel = level => ({ 5: 'Level 5 — strong evidence', 3: 'Level 3 — some evidence', 1: 'Level 1 — touched once' })[level];

  doc.save();
  doc.font(font.regular).fontSize(LABEL_FONT_SIZE);
  const legendTextWidth = Math.max(...markers.map(level => doc.widthOfString(legendLabel(level))));
  doc.restore();
  const legendWidth = 10 + 6 + legendTextWidth; // marker + gap + text

  const radarCy = y + height / 2;
  const gap = 14;
  const available = width - gap - legendWidth;

  // The label overhang is roughly radius + fixed label width, so iterate:
  // measure at a candidate radius, solve for the largest radius that fits,
  // re-measure, and settle after two rounds (it converges quickly).
  let radius = (height - 24) / 2;
  let measured = labelOverhangs(doc, { cy: 0, radius, skills, font });
  for (let round = 0; round < 2; round += 1) {
    // overhang = radius + labelWidth, so group width ≈ 4·r + labelLeft + labelRight.
    const labelLeft = measured.left - radius;
    const labelRight = measured.right - radius;
    radius = Math.min((height - 24) / 2, (available - labelLeft - labelRight) / 4);
    if (radius <= 0) break;
    measured = labelOverhangs(doc, { cy: 0, radius, skills, font });
  }

  // Centre the whole group: left labels + circle + right labels + gap + legend.
  const groupWidth = measured.left + measured.right + gap + legendWidth;
  const cx = x + (width - groupWidth) / 2 + measured.left;
  drawRadar(doc, { cx, cy: radarCy, radius, skills, font });

  const legendX = x + (width + groupWidth) / 2 - legendWidth;
  doc.save();
  doc.font(font.regular).fontSize(LABEL_FONT_SIZE).fillColor(colors.muted);
  markers.forEach((level, i) => {
    const markerY = radarCy - 34 + i * 26;
    doc.circle(legendX + 3, markerY + 3, 3).lineWidth(1).strokeColor(colors.accent).stroke();
    doc.fillColor(colors.muted).text(legendLabel(level), legendX + 16, markerY, { lineBreak: false });
  });
  doc.restore();
}
