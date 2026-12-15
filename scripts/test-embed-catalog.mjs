// Exercise the published HTML snippets offline with the real, separately hosted games.
// GAME_REPO=../EduGameHQ-Games SITE_DIST=dist node scripts/test-embed-catalog.mjs
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { profiles } from '../src/data/learning-profiles.js';

const site = 'https://www.edugamehq.com';
const host = 'https://games.edugamehq.com';
const publisher = 'https://school.invalid/';
const dist = path.resolve(process.env.SITE_DIST || 'dist');
const games = path.resolve(process.env.GAME_REPO || '../EduGameHQ-Games');
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ locale: 'en-US' });
  const errors = [];
  p.on('pageerror', (error) => errors.push(error.message));
  p.setDefaultTimeout(7000);
  let html = '';
  await p.route('**/*', (r) => {
    const url = new URL(r.request().url());
    if (url.href === publisher) {
      return r.fulfill({
        contentType: 'text/html',
        body:
          '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0">' +
          html +
          '</body>',
      });
    }
    if (![site, host].includes(url.origin)) return r.abort();
    const root = url.origin === site ? dist : games;
    const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return r.abort();
    return r.fulfill({ path: file });
  });
  await p.addInitScript(() => {
    if (location.origin === 'https://www.edugamehq.com')
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (code) => {
            window.copiedHTML = code;
          },
        },
      });
  });
  for (const width of [375, 1280]) {
    await p.setViewportSize({ width, height: 840 });
    for (const { slug } of profiles) {
      await p.goto(site + '/zh/games/' + slug + '/');
      assert.equal(await p.locator('#embed[open]').count(), 0);
      assert.equal(await p.locator('iframe[src]').count(), 0);
      await p.click('#copy');
      await p.waitForSelector('#copy-status:not(:empty)');
      html = await p.evaluate(() => window.copiedHTML);
      assert.equal(html, await p.inputValue('#embed-code'));
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), slug);
      await p.goto(publisher);
      const iframe = p.locator('iframe');
      assert.equal(await iframe.count(), 1);
      assert.equal(await iframe.getAttribute('width'), '100%');
      assert.equal(await iframe.getAttribute('referrerpolicy'), 'no-referrer');
      const expectedLang = slug === 'tidal-trace' ? 'en' : 'zh';
      assert.equal(await iframe.getAttribute('src'), host + '/games/' + slug + '/?lang=' + expectedLang);
      await p.waitForFunction(() => document.querySelector('iframe').clientWidth === innerWidth);
      const outer = p.frames()[1];
      await outer.waitForURL(host + '/games/' + slug + '/?lang=' + expectedLang);
      const nested = ['cloud-jam', 'mirror-harbor', 'tideport-locks'].includes(slug);
      if (nested) await outer.waitForSelector('iframe', { state: 'visible' });
      const game = nested ? outer.childFrames()[0] : outer;
      await game.waitForSelector('button:visible,canvas:visible,[role=button]:visible', { state: 'visible' });
      assert.ok(
        await game.evaluate((lang) => document.documentElement.lang.startsWith(lang), expectedLang),
        slug,
      );
      console.log('PASS', width, slug);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
