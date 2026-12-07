# PDF Export: Roadmap PDF + Profile Overview PDF

## Approach: server-side generation with `pdfkit` (new backend dependency)

**Why server-side:** the backend already holds every piece of data via its services (no extra fetches or client state needed), the radar chart can be redrawn as crisp **vector graphics** in pdfkit (rings, spokes, polygon — same geometry as `radarGraphic()` in `app.js:781`), and it fits the repo's strong backend test culture (we can test the PDF content with the existing `unpdf` text-extraction dep). Client-side jsPDF+html2canvas would rasterize the radar and add CDN deps to a build-less SPA — worse output, more fragile.

**Downloads:** buttons in the SPA call the API with the existing Bearer token, receive the PDF as a blob, and trigger a browser download.

## Backend work

1. **Dependency:** `npm i pdfkit` in `backend/`.

2. **Fonts:** download Manrope Regular + Bold (SemiBold for headings if useful) TTFs from the Google Fonts GitHub repo (OFL license) into `backend/assets/fonts/`. Loader falls back to built-in Helvetica if files are missing, so the repo never hard-breaks.

3. **New module `backend/src/pdf/layout.js`** — shared "design system" mirroring `frontend/public/styles.css` tokens (`--ink #173c35`, `--accent #e65536`, `--muted #58716c`, `--line rgba(23,60,53,.14)`):
   - Header band (logo text "Jom Kerja Lah", document title, person name + generated date), footer with page numbers
   - `panel()`, `sectionTitle()`, `chip()`, `bar()` (progress/evidence bars), page-break-aware text helpers

4. **New module `backend/src/pdf/radar.js`** — vector radar chart replicating `radarGraphic()`: concentric rings, 18 spokes (or top-N skills), accent-orange polygon at 27% opacity with stroke, per-axis skill labels at 3 evidence levels. Same data: `skills[].evidenceLevel` (0–5).

5. **New service `backend/src/services/export-service.js`** with two generators (calling existing `profile-service`, `journey-service`, `career-service`):
   - **`generateRoadmapPdf(userId)`** → cover-style first page: target career title, fit score + skills/interest/holland breakdown, weekly hours, progress %, AI summary (when `planSource: 'ai'`), start date. Then one section per phase (`foundations → training → projects → prepare`): phase title, goal, "Weeks N–M", tasks as checkbox rows (☐/☑ from `completed`), gap chips ("1 → 3") on foundation tasks, and for course tasks a course sub-card (title, provider, notes, fee/URL).
   - **`generateProfilePdf(userId)`** → profile overview: name, headline, qualification/field, location, experience/projects, preferences (budget, hours, mode), interests; **skill radar chart** (vector); skills table with evidence bars grouped by category; **chosen career** (target) with fit ring number + compatibility breakdown; **skill gap table** (current / required / gap / priority with accent bars, sorted by priority); small "top 3 career matches" list for context.

6. **Routes in `backend/src/routes/profile.js`** (or a small new `export.js` router):
   - `GET /api/me/roadmap.pdf` → 404-style JSON error if no roadmap exists
   - `GET /api/me/profile.pdf` → works with or without a chosen career (gap section omitted when no target)
   - Both behind existing `requireAuth`, respond with `Content-Type: application/pdf` + `Content-Disposition: attachment; filename="..."`, streamed via `doc.pipe(res)`.

7. **Tests (`backend/test/export-pdf.test.js`):** create session/persona via existing test helpers → request both endpoints → assert status, content-type, body starts with `%PDF`, size > threshold; use `unpdf` to extract text and assert key strings (career title, phase titles, skill names, generated date). Follow existing `node --test` patterns.

## Frontend work (SPA only, no new deps)

8. **`frontend/public/js/api.js`:** add `download(path)` to `window.jklApi` — authenticated fetch → `res.blob()` → object-URL → synthetic `<a download>` click, with error handling for JSON error bodies (e.g. "no roadmap yet" toast).

9. **`app.js` buttons:**
   - Roadmap view (`roadmapView()`, ~line 1204): "Download PDF" primary button next to the progress header.
   - Profile/settings view and/or skills view: "Export Profile PDF" button (placed in the profile header so the skill graph, career and gaps are all covered by one artifact).
   - Wire through the existing `actions` map + toast on failure ("Generate a roadmap first" when 404).

10. **Docs:** one short section in `README.md` feature map + demo walkthrough mentioning PDF export.

## Edge cases handled
- No roadmap / no target career → clean JSON error → user-friendly toast, never a blank PDF
- Long roadmaps (course notes, AI reasons) → page-break-aware layout helpers
- `planSource: 'rules'` vs `'ai'` → summary shown only when present
- Roadmap regeneration → PDF always reflects the *current* stored roadmap + completed checkboxes

## Not doing
- No jsPDF/html2canvas, no CDN additions, no Next.js/server-component involvement, no email/share links (separate future feature)
- No changes to scoring, roadmap domain, or employer side