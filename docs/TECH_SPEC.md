# Technical Specification — `turn-based-besties`

## 1. System Architecture
- **Frontend Stack:** React `19.3.1`, `vite` overridden to `npm:rolldown-vite@7.3.1`, `@vitejs/plugin-react` `5.1.1`, ESLint `9.39.1`, vanilla CSS (`src/App.css`, `src/index.css`) with RPG dark-violet/amber palette (`#10002b`, `#240046`, `#ff9100`) and Google Fonts (`Cinzel`, `Inter`).
- **Build & Base Path (`vite.config.js`):** Configured with `base: '/turn-based-besties/'` for GitHub Pages project hosting; runtime fetch uses `${import.meta.env.BASE_URL}episodes.json`.
- **Single-Page UI (`src/App.jsx`):** Client-only state (`activeTab`, `episodes`, `loading`, `searchQuery`, `activeFilter`, `rssCopied`, `artwork`), `useMemo` episode filtering over `title` + `description`, and `navigator.clipboard.writeText(RSS_FEED_URL)` for one-click RSS copying.
- **RSS Ingestion Pipeline (`scripts/sync-feed.mjs`):** Uses `rss-parser` `3.13.0` (`timeout: 15000`) to parse `RSS_URL = 'https://anchor.fm/s/efeb6ca8/podcast/rss'` and write formatted JSON to `public/episodes.json`.
- **CI/CD Workflows:**
  - `.github/workflows/sync-feed.yml`: Cron `0 12 * * *` (plus `workflow_dispatch`) runs `node scripts/sync-feed.mjs`, runs `npm test`, and pushes updated `public/episodes.json` if changed.
  - `.github/workflows/deploy.yml`: Triggered on `push`/`pull_request` to `main`/`master`; runs `npm run lint`, `npm test`, `npm run build`, and `e2e/smoke.spec.mjs` against `vite preview` before deploying `./dist` via `actions/deploy-pages@v5`.

## 2. Key Data Models & Contracts
- **`public/episodes.json` Schema (produced by `buildFeedPayload` in `scripts/sync-feed.mjs`):**
  ```json
  {
    "updatedAt": "ISO-8601 UTC timestamp",
    "source": "https://anchor.fm/s/efeb6ca8/podcast/rss",
    "artwork": "feed.itunes?.image || feed.image?.url || DEFAULT_ARTWORK",
    "items": [
      {
        "title": "string (default: 'Untitled Episode')",
        "pubDate": "item.isoDate || item.pubDate || ''",
        "description": "plain text, HTML-stripped, <= 220 chars",
        "link": "https://... (default: DEFAULT_EPISODE_LINK)"
      }
    ]
  }
  ```
- **Feed Normalization Helpers (`scripts/sync-feed.mjs`):**
  - `stripHtml(raw)`: Removes `<[^>]+>`, decodes `&nbsp;`, `&amp;`, `&quot;`, `&#39;`, collapses whitespace, trims.
  - `normalizeFeedItems(rawItems, maxEpisodes = MAX_EPISODES)`: Slices to `MAX_EPISODES` (`12`) and truncates cleaned descriptions to `220` characters.
  - `buildFeedPayload(feed, nowIso)`: Resolves artwork priority chain `itunes.image -> image.url -> DEFAULT_ARTWORK`.
- **Client Filter Contract (`src/App.jsx`):** `QUICK_FILTERS` (`all`, `medical`, `ff`, `retro`, `rpg`) and `searchQuery` match case-insensitively against `${ep.title || ''} ${ep.description || ''}`.

## 3. Security, Resilience & Deployment Invariants
- **External Link Safety:** Every `<a target="_blank">` in `src/App.jsx` MUST include `rel="noopener noreferrer"` (enforced by `tests/regression.test.mjs`).
- **Outage Resilience:** `fetchFeed` catches non-OK HTTP responses or empty `data.items` and populates 3 static fallback episodes (`Episode 41: Convince Me to Play Hades 2!`, `Episode 40`, `Medical Moment: Status Ailments`); verified in `e2e/smoke.spec.mjs` by aborting/mocking `**/episodes.json*` with HTTP `500`.
- **Deployment Branch:** Live GitHub Pages artifacts deploy from `master` (workflow triggers `main`, `master`) only after `lint`, `test`, `build`, and `e2e/smoke.spec.mjs` pass.
- **Bundler Pin:** `package.json` `"overrides": { "vite": "npm:rolldown-vite@7.3.1" }` must remain intact unless intentionally migrating bundlers.

## 4. Verification Commands
```bash
npm run lint                                       # ESLint across repository
npm test                                           # node --test tests/regression.test.mjs
npm run build                                      # Production bundle -> dist/
node scripts/sync-feed.mjs                         # Optional: refresh public/episodes.json from RSS
npm run preview -- --host 127.0.0.1 --port 4173 &  # Preview server for Playwright
SMOKE_URL=http://127.0.0.1:4173 node e2e/smoke.spec.mjs
```
