# Quiz Quotient

Static web app for *Quiz Quotient: A Bank of 1000 Multiple Choice Questions* (compiled 1998–2004, self-published January 2005 by Jerome Rajan).

- **Dual-layer edition:** Play the audited 2026 text (`data/original.json` + `data/errata.json`) with an inline **Compare with 2005 print** toggle on every edited question, `2004 → 2026` notes for dated questions, and all 174 original invented distractors preserved.
- **Modes:** `Today's five` (deterministic daily set across 5 distinct chapters with a 30-day cooldown), `Quick 10`, `Hot Seat` (15-question survival run with Q5/Q10 checkpoints, one `50:50` lifeline, optional lock-in confirm and 30 s timer), `Time Capsule`, `Read in order`, chapter-by-chapter play (`Printed book` or `Cleaned topics` grouping), plus `Review missed` and `Saved questions`.
- **Archive & Quizmaster mode (`/archive`):** Search all 1,000 printed entries across both 2026 and 2005 wording, switch between `Revised`, `2005 print`, and `Diff`, and toggle `Quizmaster mode` to reveal answers inline for hosting live quizzes.
- **About (`/about`):** Original book timeline, enhanced cover/back-cover/preface/half-title scans with lightbox zoom, original *New Bombay Plus* (18 June 2005) and *DNA* clippings, and 10 typographic reader stamps (progress saved locally with JSON export/import).
- **Design system:** Shares tokens, typography (`Inter` + `Fraunces`), pointer-aware touch sizing, and shared UI primitives with [Ippovey](https://ippovey.com).

## Local development

```bash
npm install
npm run dev
```

## Checks

```bash
npm run check   # builds bank, runs tsc + vite build, verifies 0 dead Tailwind classes, runs Vitest
```

## Deployment (Cloudflare)

Works on **Cloudflare Workers with Static Assets** (`wrangler.jsonc`, recommended) or **Cloudflare Pages** (`public/_redirects` included):

- Build command: `npm run build`
- Output directory: `dist`
- Optional subpath proxy build: `VITE_BASE_PATH=/quiz/ npm run build`
- Optional compact daily teaser embed: append `?embed=daily` (same-site `frame-ancestors` configured in `public/_headers` for `jeromerajan.com`).

> **Note:** `quizquotient.json` at the repo root is the original August 2020 unedited dump preserved for backwards compatibility. The app compiles exclusively from `data/original.json` + `data/errata.json`.
