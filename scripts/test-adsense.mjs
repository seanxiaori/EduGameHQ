// Exercise the production templates without impressions or network calls to Google.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { checkAdRelease } from './original-release.mjs';

const { loader, checked } = checkAdRelease(process.env.SITE_DIST || 'dist');
console.log('PASS', checked, 'pages, publisher, unit IDs, age treatment and ad-free pages');

const origin = process.argv[2] || 'http://127.0.0.1:4425';
assert.equal(new URL(origin).hostname, '127.0.0.1');
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ locale: 'en-US', reducedMotion: 'reduce' });
  p.setDefaultTimeout(4500);
  let blocked = false;
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => {
    const url = r.request().url();
    if (new URL(url).origin === origin) return r.continue();
    if (url === loader && !blocked)
      return r.fulfill({ contentType: 'application/javascript', body: 'window.adsbygoogle ||= [];' });
    return r.abort();
  });
  const slot = (name) => p.locator('[data-ad-container="' + name + '"]');
  const requested = async (name) => {
    const el = slot(name);
    await el.scrollIntoViewIfNeeded();
    await el.locator('ins.adsbygoogle[data-ad-requested]').waitFor({ state: 'attached' });
    assert.ok(await el.locator('ins').evaluate((tag) => tag.getBoundingClientRect().width >= 250));
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  };
  for (const width of [1440, 320]) {
    await p.setViewportSize({ width, height: 800 });
    await p.goto(origin + '/zh/');
    await requested('home');
    assert.ok(
      await p.evaluate(
        () =>
          document.querySelector('[data-ad-container="home"]').getBoundingClientRect().top >
          document.querySelector('.spotlight').getBoundingClientRect().bottom,
      ),
    );
    if (width === 1440) await requested('sidebar');
    else assert.equal(await slot('sidebar').isVisible(), false);
    await requested('home');
    assert.equal(await p.evaluate(() => window.adsbygoogle.length), width === 1440 ? 2 : 1);
    await slot('home')
      .locator('ins')
      .evaluate((el) => (el.dataset.adStatus = 'filled'));
    await p.waitForSelector('[data-ad-state="filled"]');
    await slot('home')
      .locator('ins')
      .evaluate((el) => (el.dataset.adStatus = 'unfilled'));
    await slot('home').waitFor({ state: 'hidden' });
    await p.goto(origin + '/zh/library/?q=zzzzzzzzzzz');
    await p.waitForSelector('#empty');
    assert.equal(await slot('listing').isVisible(), false);
    await p.click('#reset');
    await requested('listing');
    for (const slug of ['shot-arcs', 'tideport-locks']) {
      await p.goto(origin + '/zh/games/' + slug + '/');
      await requested('guide');
      const gap = await p.evaluate(
        () =>
          document.querySelector('[data-ad-unit]').getBoundingClientRect().top -
          document.querySelector('[data-game-player]').getBoundingClientRect().bottom,
      );
      assert.ok(gap >= 150, slug + ' player gap ' + gap);
      assert.equal(await p.locator('#player iframe').getAttribute('src'), null);
    }
  }
  blocked = true;
  await p.goto(origin + '/zh/');
  await p.waitForSelector('html[data-ad-loader="failed"]');
  assert.equal(await p.locator('[data-ad-container]:visible').count(), 0);
  assert.deepEqual(errors, []);
  console.log('PASS: desktop + mobile, request once, empty/blocked units, search and player separation');
} finally {
  await browser.close();
}
