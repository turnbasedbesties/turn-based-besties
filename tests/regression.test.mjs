import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_ARTWORK,
  DEFAULT_EPISODE_LINK,
  MAX_EPISODES,
  RSS_URL,
  stripHtml,
  normalizeFeedItems,
  buildFeedPayload,
} from '../scripts/sync-feed.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Turn-Based Besties — RSS Sync Pipeline Unit Regression', () => {
  it('strips HTML tags, decodes entities, and collapses whitespace cleanly', () => {
    const cleaned = stripHtml('<p>RPGs &amp; &quot;Quotes&quot;&nbsp;&nbsp;for&#39; all!</p><br/><div>Extra</div>');
    assert.equal(cleaned, 'RPGs & "Quotes" for\' all! Extra');
    assert.equal(stripHtml(''), '');
  });

  it('caps normalized episodes at MAX_EPISODES, truncates descriptions to 220 chars, and applies safe defaults', () => {
    const raw = Array.from({ length: MAX_EPISODES + 5 }, (_, i) => ({
      title: i === 0 ? '' : `Episode ${i + 1}`,
      isoDate: i === 0 ? undefined : '2026-11-27T16:00:00.000Z',
      pubDate: 'Fri, 27 Nov 2026 16:00:00 GMT',
      content: i === 0 ? `<p>${'A'.repeat(300)}</p>` : 'Short summary',
      link: i === 0 ? '' : `https://example.com/ep/${i + 1}`,
    }));

    const items = normalizeFeedItems(raw);
    assert.equal(items.length, MAX_EPISODES);
    assert.equal(items[0].title, 'Untitled Episode');
    assert.equal(items[0].link, DEFAULT_EPISODE_LINK);
    assert.equal(items[0].description.length, 220);
    assert.equal(items[0].pubDate, 'Fri, 27 Nov 2026 16:00:00 GMT');
    assert.equal(items[1].pubDate, '2026-11-27T16:00:00.000Z');
  });

  it('resolves podcast artwork priority chain (itunes.image -> image.url -> DEFAULT_ARTWORK)', () => {
    const withItunes = buildFeedPayload({
      itunes: { image: 'https://cdn.example/itunes.jpg' },
      image: { url: 'https://cdn.example/fallback.jpg' },
      items: [],
    });
    assert.equal(withItunes.artwork, 'https://cdn.example/itunes.jpg');
    assert.equal(withItunes.source, RSS_URL);

    const withImage = buildFeedPayload({
      image: { url: 'https://cdn.example/image.jpg' },
      items: [],
    });
    assert.equal(withImage.artwork, 'https://cdn.example/image.jpg');

    const fallback = buildFeedPayload({ items: [] });
    assert.equal(fallback.artwork, DEFAULT_ARTWORK);
    assert.match(fallback.updatedAt, /^\d{4}-\d{2}-\d{2}T/);
  });
});

describe('Turn-Based Besties — Feed Artifact & App UI Contracts', () => {
  it('validates public/episodes.json schema and non-empty episode list', () => {
    const raw = fs.readFileSync(path.join(REPO_ROOT, 'public/episodes.json'), 'utf-8');
    const data = JSON.parse(raw);

    assert.match(data.updatedAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.equal(data.source, RSS_URL);
    assert.ok(data.artwork.startsWith('https://'));
    assert.ok(Array.isArray(data.items) && data.items.length > 0 && data.items.length <= MAX_EPISODES);

    for (const ep of data.items) {
      assert.ok(ep.title && ep.title.trim().length > 0);
      assert.ok(ep.link && ep.link.startsWith('https://'));
      assert.ok(typeof ep.description === 'string' && ep.description.length <= 220);
    }
  });

  it('ensures App.jsx preserves all 3 navigation tabs, static fallback episodes, and safe external links', () => {
    const appSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/App.jsx'), 'utf-8');
    assert.match(appSrc, /Quest Board/);
    assert.match(appSrc, /Party Info/);
    assert.match(appSrc, /The Lore/);
    assert.match(appSrc, /import\.meta\.env\.BASE_URL\}episodes\.json/);
    assert.match(appSrc, /Episode 41: Convince Me to Play Hades 2!/);

    // Every target="_blank" link must include rel="noopener noreferrer"
    const blankMatches = appSrc.match(/target="_blank"[^>]*>/g) || [];
    assert.ok(blankMatches.length >= 6);
    for (const tag of blankMatches) {
      assert.match(tag, /rel="noopener noreferrer"/, `Missing noopener noreferrer in ${tag}`);
    }

    // Episode search/filter controls & Subscribe Everywhere bar
    assert.match(appSrc, /Subscribe Everywhere/);
    assert.match(appSrc, /Pocket Casts/);
    assert.match(appSrc, /Direct RSS/);
    assert.match(appSrc, /episode-search-input/);
    assert.match(appSrc, /QUICK_FILTERS/);
  });
});
