import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const BASE_URL = process.env.SMOKE_URL || 'http://127.0.0.1:4173';

async function run() {
  const browser = await chromium.launch();

  try {
    // 1. Happy path: verify all 3 tabs render and feed episodes appear
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('.timeline-item', { timeout: 10000 });
    const episodeCount = await page.locator('.timeline-item').count();
    assert.ok(episodeCount > 0, `Expected episodes on Quest Board, got ${episodeCount}`);

    await page.getByRole('button', { name: 'Party Info' }).click();
    await page.waitForSelector('.creators-grid');
    assert.ok(await page.getByText('The Party Members').isVisible());

    await page.getByRole('button', { name: 'The Lore' }).click();
    await page.waitForSelector('.about-show');
    assert.ok(await page.getByText('What is Turn-Based Besties?').isVisible());

    assert.equal(errors.length, 0, `Unexpected page errors: ${errors.join('; ')}`);
    await page.close();

    // 2. Failure resilience: mock episodes.json 500 -> verify static fallback renders
    const fallbackPage = await browser.newPage();
    await fallbackPage.route('**/episodes.json*', (route) =>
      route.fulfill({ status: 500, body: 'Simulated outage' })
    );
    await fallbackPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await fallbackPage.waitForSelector('.timeline-item', { timeout: 10000 });
    const fallbackText = await fallbackPage.locator('.timeline').textContent();
    assert.ok(
      fallbackText && fallbackText.includes('Episode 41: Convince Me to Play Hades 2!'),
      'Expected static fallback episode when feed fetch fails'
    );
    await fallbackPage.close();

    console.log('✅ Turn-Based Besties smoke & fallback tests passed.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('❌ Smoke test failed:', err);
  process.exit(1);
});
