# AGENTS.md — turn-based-besties

## Purpose & Stack
Static website for the *Turn-Based Besties* podcast built with React 19, Vite (`npm:rolldown-vite@7.3.1`), ESLint 9, and `rss-parser` for automated Anchor RSS ingestion (`public/episodes.json`). Hosted on GitHub Pages from branch `master`.

## Key Entrypoints & Directories
- `src/App.jsx`, `src/App.css`, `src/main.jsx` — Single-page podcast hub (Quest Board, quick filters, Party Info tabs).
- `scripts/sync-feed.mjs` — Fetches Anchor RSS (`MAX_EPISODES = 12`) and writes `public/episodes.json`.
- `tests/regression.test.mjs` — Node built-in test runner regression suite for feed parsing and UI helpers.
- `e2e/smoke.spec.mjs` — Playwright Chromium smoke and fallback tests.
- `.github/workflows/` — `deploy.yml` (lint, test, build, Playwright smoke, Pages deploy) and `sync-feed.yml` (daily `12:00 UTC` RSS sync).

## Build, Test & Sync Commands
```bash
npm run dev                                        # Local Vite dev server
npm run lint                                       # ESLint check
npm test                                           # node --test tests/regression.test.mjs
npm run build                                      # Production build to dist/
node scripts/sync-feed.mjs                         # Refresh public/episodes.json from RSS
npm run preview -- --host 127.0.0.1 --port 4173 &  # Preview for Playwright smoke
SMOKE_URL=http://127.0.0.1:4173 node e2e/smoke.spec.mjs
```

## Guardrails
- **CI Gate:** `deploy.yml` deploys from `main`/`master` only after `lint`, `test`, `build`, and `e2e/smoke.spec.mjs` pass.
- **RSS Fallback Contract:** Preserve `public/episodes.json` schema and HTML-stripping invariants tested in `tests/regression.test.mjs`.
- **Vite Override:** `package.json` pins `vite` to `npm:rolldown-vite@7.3.1`; avoid swapping bundlers unintentionally.
