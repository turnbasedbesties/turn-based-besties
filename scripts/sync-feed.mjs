import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Parser from 'rss-parser';

export const RSS_URL = 'https://anchor.fm/s/efeb6ca8/podcast/rss';
export const OUTPUT_PATH = path.resolve(process.cwd(), 'public/episodes.json');
export const MAX_EPISODES = 12;
export const DEFAULT_ARTWORK =
  'https://d3t3ozftmdmh3i.cloudfront.net/staging/podcast_uploaded_nologo/40151834/40151834-1704062369470-12b37e40bbfe4.jpg';
export const DEFAULT_EPISODE_LINK = 'https://podcasters.spotify.com/pod/show/turnbasedbesties';

export function stripHtml(raw = '') {
  return String(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeFeedItems(rawItems = [], maxEpisodes = MAX_EPISODES) {
  return (rawItems || []).slice(0, maxEpisodes).map((item) => ({
    title: item.title || 'Untitled Episode',
    pubDate: item.isoDate || item.pubDate || '',
    description: stripHtml(item.contentSnippet || item.content || item.summary || '').slice(0, 220),
    link: item.link || DEFAULT_EPISODE_LINK,
  }));
}

export function buildFeedPayload(feed = {}, nowIso = new Date().toISOString()) {
  const items = normalizeFeedItems(feed.items || []);
  return {
    updatedAt: nowIso,
    source: RSS_URL,
    artwork: feed.itunes?.image || feed.image?.url || DEFAULT_ARTWORK,
    items,
  };
}

export async function syncFeed(outputPath = OUTPUT_PATH) {
  const parser = new Parser({ timeout: 15000 });
  const feed = await parser.parseURL(RSS_URL);
  const payload = buildFeedPayload(feed);

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Synced ${payload.items.length} episodes to ${outputPath}`);
  return payload;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  syncFeed().catch((err) => {
    console.error('Failed to sync podcast RSS feed:', err);
    process.exit(1);
  });
}
