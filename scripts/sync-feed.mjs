import fs from 'node:fs/promises';
import path from 'node:path';
import Parser from 'rss-parser';

const RSS_URL = 'https://anchor.fm/s/efeb6ca8/podcast/rss';
const OUTPUT_PATH = path.resolve(process.cwd(), 'public/episodes.json');
const MAX_EPISODES = 12;

function stripHtml(raw = '') {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function syncFeed() {
  const parser = new Parser({ timeout: 15000 });
  const feed = await parser.parseURL(RSS_URL);

  const items = (feed.items || []).slice(0, MAX_EPISODES).map((item) => ({
    title: item.title || 'Untitled Episode',
    pubDate: item.isoDate || item.pubDate || '',
    description: stripHtml(item.contentSnippet || item.content || item.summary || '').slice(0, 220),
    link: item.link || 'https://podcasters.spotify.com/pod/show/turnbasedbesties',
  }));

  const payload = {
    updatedAt: new Date().toISOString(),
    source: RSS_URL,
    artwork:
      feed.itunes?.image ||
      feed.image?.url ||
      'https://d3t3ozftmdmh3i.cloudfront.net/staging/podcast_uploaded_nologo/40151834/40151834-1704062369470-12b37e40bbfe4.jpg',
    items,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Synced ${items.length} episodes to ${OUTPUT_PATH}`);
}

syncFeed().catch((err) => {
  console.error('Failed to sync podcast RSS feed:', err);
  process.exit(1);
});
