# JomWorkLah frontend

Next.js app holding both client-facing sites of the prototype:

| Route | Site | Source |
| --- | --- | --- |
| `/` | Redirects to `/candidate` | `app/page.js` |
| `/candidate` | Job-seeker app: profile, careers, training, roadmap, Skills Atlas | `app/candidate/page.js` |
| `/login` | Candidate sign-in (Supabase email/password) | `app/login/page.js` |
| `/signup` | Candidate account creation | `app/signup/page.js` |
| `/employer` | Employer talent search | `app/employer/page.js` |
| `/employer/candidates/[id]` | Candidate profile for the employer | `app/employer/candidates/[id]/page.js` |

## Run

```powershell
npm install
npm run dev
```

Then open <http://localhost:3000/candidate> and <http://localhost:3000/employer>. Use `localhost`, not `127.0.0.1`, unless `allowedDevOrigins` in `next.config.mjs` covers the host you use.

The candidate site loads its TVET course catalogue and user data from the API, so start the backend first (`cd backend; npm run dev`, port 8787). For local development the API defaults to `http://localhost:8787/api`; when the frontend and API are served by the same production web service, it uses the same-origin path `/api`. Set `NEXT_PUBLIC_API_BASE` to override either URL. If the frontend and backend use different origins, add the frontend origin to `FRONTEND_ORIGIN`. If the API is down, the Upskilling Hub shows an error with a retry button.

Visitors can upload a resume without creating an account using the guest session. Guest and registered-user uploads use live parsing when `AI_API_KEY` (ILMU) or `DEEPSEEK_API_KEY` is configured; the original file is discarded after parsing. Demo-profile uploads remain simulated and do not send the selected file.

## Deploy on Render

The Render web service builds the static export and serves it alongside the API. Set
`NEXT_PUBLIC_API_BASE=/api` at build time so browser requests use the same origin. The public
Supabase URL and publishable/anon key may be used for browser authentication; never expose the
backend service-role key in the frontend.

## Where things live

- `app/layout.js` is the shared root layout: fonts, Tailwind CDN, `styles.css` and `skills-atlas.css`.
- `app/employer/layout.js` adds `employer.css` plus the employer header and footer.
- `public/js/app.js` is the candidate site: a hash-routed SPA that fills the skeleton from `app/candidate/page.js`. It loads after `mock-data.js`, `skills-atlas-data.js` and `skills-atlas.js`, in that order, via `app/candidate/legacy-scripts.js`.
- `public/styles.css` is the global design system for the candidate site; `public/skills-atlas.css` is scoped to the atlas component under `.skills-atlas`; `public/employer.css` holds the `.emp-*` employer styles.
- `public/assets/` is shared by both sites: brand marks, persona photos, MBTI illustrations, provider logos and the hero artwork.

Edit CSS and the SPA in `public/` directly — there is no second copy to keep in sync.
