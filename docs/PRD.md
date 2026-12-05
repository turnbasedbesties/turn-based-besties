# Product Requirements Document (PRD) — `turn-based-besties`

## 1. Product Goal
Provide a fast, reliable, RPG-themed static website for the **Turn-Based Besties** podcast (hosted by DJ and Sam). The application eliminates runtime RSS CORS and rate-limit failures by syncing Anchor's RSS feed into a static JSON artifact daily while giving listeners a searchable episode hub, platform subscription bar, host bios, and show lore.

## 2. Target Users
- **RPG & Podcast Listeners:**
  - Browse the latest 12 episodes, search by game/series/topic, and filter recurring themes (`All Episodes`, `Medical Moment`, `Final Fantasy`, `Retro / Classic`, `RPGs`).
  - Copy the direct RSS feed URL or launch episodes on Spotify, Apple Podcasts, or Pocket Casts.
- **Show Hosts (DJ & Sam):**
  - Present host bios ("Party Info"), recurring segment descriptions and theme music credit ("The Lore"), listener email (`turnbasedbesties@gmail.com`), and community channels (`YouTube`, `Reddit`, `Linktree`, `Official Site`) without manual HTML edits per episode.

## 3. Current Feature Inventory (Verified in Code)

### Hero & Platform Bar (`src/App.jsx`)
- Displays dynamic podcast artwork (from `episodes.json` with CloudFront `DEFAULT_ARTWORK` fallback) and 8 external platform pills (`Spotify`, `Apple Podcasts`, `Pocket Casts`, `Direct RSS`, `Reddit`, `YouTube`, `Official Site`, `Linktree`).

### Tab 1 — `Quest Board` (`activeTab === 'home'`)
- **Subscribe Everywhere Bar:** Quick links (`Spotify`, `Apple Podcasts`, `Pocket Casts`, `Direct RSS`) and clipboard `Copy RSS Feed` button (`✓ RSS Copied` confirmation).
- **Search & Quick Filters:** Live search (`episode-search-input`), 5 `QUICK_FILTERS` chips, `Reset` button, and live counter (`Showing X of Y`).
- **Latest Quest Log & Sidebar:** Episode cards with formatted dates, 180-char preview snippets, and external `Listen to Episode` links, plus Community (`Reddit`, `YouTube`, `Linktree`) and Apple Podcasts rating cards.

### Tab 2 — `Party Info` (`activeTab === 'creators'`)
- Host cards for **DJ** ("The Retro Specialist" — Bard / Historian) and **Sam** ("The Resident Physician" — White Mage / Healer).

### Tab 3 — `The Lore` (`activeTab === 'about'`)
- Show overview, theme music credit (`"Night Shade"` by Adhesive Wombat), 3 regular segments (`Medical Moment`, `Retro Reviews`, `Music & Mechanics`), and listener mailto card.

### Automated Sync & Fallback (`scripts/sync-feed.mjs`, `.github/workflows/sync-feed.yml`)
- Fetches `https://anchor.fm/s/efeb6ca8/podcast/rss` daily at `12:00 UTC`, normalizes up to `MAX_EPISODES = 12` episodes into `public/episodes.json`, validates via `npm test`, and commits updates to `master`.
- If `episodes.json` fails to load or returns empty `items`, `src/App.jsx` renders 3 hardcoded fallback episodes (led by `"Episode 41: Convince Me to Play Hades 2!"`) so the Quest Board is never blank.

## 4. Backlog / Next
- Expand `QUICK_FILTERS` or add full-archive pagination if future releases require browsing beyond the latest 12 RSS items (`MAX_EPISODES = 12`).
- Consider replacing `dangerouslySetInnerHTML` on episode descriptions (`src/App.jsx`) with plain text rendering since `scripts/sync-feed.mjs` already strips HTML tags.

## 5. Explicit Non-Goals
- **No live client-side RSS/CORS proxy:** Browser never fetches `anchor.fm` directly; all episode data comes from `${import.meta.env.BASE_URL}episodes.json` or the hardcoded fallback.
- **No backend server, user accounts, or native comment system:** Community discussion stays on external Reddit and YouTube channels.
- **No bundler migration away from `rolldown-vite`:** `package.json` intentionally pins `vite` to `npm:rolldown-vite@7.3.1`.

## 6. Acceptance Criteria
- `npm run lint` passes across the repository with zero ESLint errors.
- `npm test` (`tests/regression.test.mjs`) passes, verifying HTML stripping, 220-char description truncation, `MAX_EPISODES = 12` cap, artwork fallback chain, `public/episodes.json` schema, and `rel="noopener noreferrer"` on all `target="_blank"` links.
- `npm run build` succeeds and `e2e/smoke.spec.mjs` verifies all 3 tabs render with zero `pageerror`s and static fallback episodes render when `**/episodes.json*` returns HTTP `500`.
