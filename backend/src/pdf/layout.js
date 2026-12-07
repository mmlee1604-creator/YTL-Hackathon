// Shared layout helpers for the generated PDFs, mirroring the frontend design
// tokens (frontend/public/styles.css): paper/stone/white surfaces, ink text,
// accent orange and Manrope.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const colors = {
  paper: '#f5f3ec',
  stone: '#efebe1',
  white: '#fbfaf5',
  ink: '#173c35',
  muted: '#58716c',
  accent: '#e65536',
  accentDark: '#cf4527',
  accentLight: '#fbe6e0',
  teal: '#087a63',
  mint: '#e5f5ed',
  line: 'rgba(23,60,53,0.14)'
};

export const A4 = { width: 595.28, height: 841.89 };
export const MARGIN = 48;

const FONTS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'fonts');

const WEIGHTS = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800'
};

// Built-in Helvetica keeps the endpoints working when the TTFs are absent.
const BUILT_IN = {
  regular: 'Helvetica',
  medium: 'Helvetica',
  semibold: 'Helvetica-Bold',
  bold: 'Helvetica-Bold',
  extrabold: 'Helvetica-Bold'
};

export function fonts(doc) {
  const resolved = {};
  for (const [name, weight] of Object.entries(WEIGHTS)) {
    const file = path.join(FONTS_DIR, `manrope-${weight}.ttf`);
    if (fs.existsSync(file)) {
      const key = `jkl-${weight}`;
      try {
        doc.registerFont(key, file);
        resolved[name] = key;
        continue;
      } catch {
        // fall through to the built-in face
      }
    }
    resolved[name] = BUILT_IN[name];
  }
  return resolved;
}

// Wraps a pdfkit document with page-aware helpers: header rule on every page,
// numbered footer, and stackable sections that move down the page and break
// onto a new page when they run out of room.
export function createLayout(doc, { title, subtitle, font }) {
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const contentTop = MARGIN + 10;
  let y = contentTop;

  const drawChrome = () => {
    doc.save();
    doc.font(font.regular).fontSize(8.5).fillColor(colors.muted);
    doc.text(title.toUpperCase(), MARGIN, 18, { characterSpacing: 1.2, lineBreak: false });
    doc.text(subtitle.toUpperCase(), MARGIN, 18, {
      align: 'right', width: pageWidth - 2 * MARGIN, characterSpacing: 1.2
    });
    doc.moveTo(MARGIN, 30).lineTo(pageWidth - MARGIN, 30)
      .lineWidth(0.75).strokeColor(colors.ink).stroke();
    doc.restore();
  };

  const drawFooter = pageNum => {
    doc.save();
    doc.font(font.regular).fontSize(8.5).fillColor(colors.muted);
    doc.text(
      `Jom Kerjah · generated ${new Date().toISOString().slice(0, 10)}`,
      MARGIN, pageHeight - 26, { lineBreak: false }
    );
    // No width/align here: a text() call with a width below the bottom margin
    // makes pdfkit wrap-check and auto-add a blank page.
    const num = String(pageNum);
    doc.text(num, pageWidth - MARGIN - doc.widthOfString(num), pageHeight - 26, { lineBreak: false });
    doc.restore();
    doc.y = MARGIN;
    doc.x = MARGIN;
  };

  // Chrome and footer are stamped when each page is created: pages are
  // append-only, so the page number is already known, and early pages may be
  // flushed out of the write buffer before a final pass could reach them.
  const drawChromeAndFooter = () => {
    drawChrome();
    drawFooter(doc.bufferedPageRange().start + doc.bufferedPageRange().count);
  };

  doc.on('pageAdded', drawChromeAndFooter);
  drawChromeAndFooter();
  const finish = () => {};

  const ensureSpace = height => {
    if (y + height <= pageHeight - 44) return;
    doc.addPage();
    y = contentTop;
  };

  const layout = {
    get y() { return y; },
    set y(value) { y = value; },
    get contentBottom() { return pageHeight - 44; },
    get pageWidth() { return pageWidth; },
    get contentWidth() { return pageWidth - 2 * MARGIN; },
    finish,

    ensureSpace,

    sectionTitle(text, { spaceBefore = 16 } = {}) {
      ensureSpace(34);
      y += spaceBefore;
      doc.save();
      doc.font(font.bold).fontSize(13).fillColor(colors.ink);
      doc.text(text, MARGIN, y);
      doc.restore();
      y += 21;
    },

    paragraph(text, { size = 9.5, color = colors.muted, width, lineGap = 2.5, indent = 0 } = {}) {
      const textWidth = width ?? (pageWidth - 2 * MARGIN);
      doc.save();
      doc.font(font.regular).fontSize(size).fillColor(color);
      doc.text(text, MARGIN, y, { width: textWidth, lineGap, indent });
      y = doc.y + 5;
      doc.restore();
      ensureSpace(14);
    },

    // White card with hairline border, like the frontend .panel. Returns the
    // content box; the cursor advances below the card.
    panel({ height, padding = 12, x = MARGIN, width = pageWidth - 2 * MARGIN } = {}) {
      ensureSpace(height + 2 * padding + 6);
      const top = y;
      doc.save();
      doc.roundedRect(x, top, width, height, 3)
        .fillColor(colors.white).fill()
        .lineWidth(1).strokeColor(colors.line).stroke();
      doc.restore();
      y = top + height + 12;
      return { x: x + padding, y: top + padding, width: width - 2 * padding };
    },

    chip(text, { x, y: chipY, color = colors.accentLight, textColor = colors.accentDark } = {}) {
      doc.save();
      doc.font(font.medium).fontSize(8.5);
      const w = doc.widthOfString(text) + 14;
      doc.roundedRect(x, chipY, w, 17, 8.5).fillColor(color).fill();
      doc.fillColor(textColor).text(text, x + 7, chipY + 4.5, { lineBreak: false });
      doc.restore();
      return w;
    },

    // Horizontal progress/evidence bar, like the frontend .bar.
    bar({ x, y: barY, width, ratio, fillColor = colors.accent } = {}) {
      const safeRatio = Math.max(0, Math.min(1, ratio));
      doc.save();
      doc.roundedRect(x, barY, width, 6, 3).fillColor(colors.stone).fill();
      if (safeRatio > 0) {
        doc.roundedRect(x, barY, Math.max(3, width * safeRatio), 6, 3).fillColor(fillColor).fill();
      }
      doc.restore();
    },

    space(height = 12) { y += height; },

    newPage() {
      doc.addPage();
      y = contentTop;
    }
  };

  return layout;
}
