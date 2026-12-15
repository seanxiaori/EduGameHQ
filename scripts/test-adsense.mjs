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
      return r.fulfill({ contentType: 'application/javascript', body: 'window.loaderRuns = (window.loaderRuns || 0) + 1;' });
    return r.abort();
  });
  const slot = (name) => p.locator('[data-ad-container="' + name + '"]');
  const requested = async (name) => {
    const el = slot(name);
    await el.scrollIntoViewIfNeeded();
    await el.locator('ins.adsbygoogle[data-ad-requested]').waitFor({ state: 'attached' });
    await p.waitForFunction(() => window.loaderRuns > 0);
    assert.equal(await p.evaluate(() => window.loaderRuns), 1);
    assert.equal(await p.evaluate(() => window.adsbygoogle.length), 1);
    const { width, height } = await el.locator('ins').boundingBox();
    assert.ok(width >= 250 && width <= 728, name + ' width ' + width);
    assert.equal(height, width >= 728 ? 90 : width >= 468 ? 60 : 50);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  };
  const rails = p.locator('.game-stage [data-ad-unit]');
  async function checkRails() {
    await p.waitForFunction(() => window.loaderRuns === 1 && window.adsbygoogle.length === 2);
    assert.equal(await slot('guide').isVisible(), false);
    assert.equal(await slot('guide').locator('[data-ad-requested]').count(), 0);
    const deck = await p.locator('[data-game-player]').boundingBox();
    const [left, right] = await rails.evaluateAll((ads) =>
      ads.map((ad) => ad.getBoundingClientRect().toJSON()).sort((a, b) => a.x - b.x)
    );
    for (const rect of [left, right]) {
      assert.equal(rect.width, 160);
      assert.equal(rect.height, 600);
    }
    assert.ok(deck.x - left.right >= 150 && right.left - deck.x - deck.width >= 150);
    assert.ok(left.x >= 0 && right.right <= p.viewportSize().width);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    return deck;
  }
  for (const width of [2560, 1920, 1600, 1599, 1440, 1024, 768, 620, 390, 320]) {
    await p.setViewportSize({ width, height: 800 });
    await p.goto(origin + '/zh/');
    await p.waitForSelector('[data-ad-state="waiting"]', { state: 'attached' });
    assert.equal(await p.evaluate(() => window.loaderRuns), undefined);
    assert.equal(await p.locator('[data-ad-container]').count(), 1);
    await p.fill('#find', 'zzzzzzzzzzzz');
    await p.waitForSelector('.empty');
    assert.equal(await slot('home').isVisible(), false);
    await p.fill('#find', '');
    await requested('home');
    assert.ok(
      await p.evaluate(
        () =>
          document.querySelector('[data-ad-container="home"]').getBoundingClientRect().top >=
          document.querySelector('.lobby').getBoundingClientRect().bottom,
      ),
    );
    await requested('home');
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
    assert.equal(await p.evaluate(() => window.loaderRuns), undefined);
    await p.click('#reset');
    await requested('listing');
    for (const slug of ['color-garden', 'shot-arcs', 'tideport-locks']) {
      await p.goto(origin + '/zh/games/' + slug + '/');
      assert.equal(await p.locator('#player iframe').getAttribute('src'), null);
      if (width >= 1600) {
        const deck = await checkRails();
        await rails.first().evaluate((ad) => (ad.dataset.adStatus = 'unfilled'));
        await rails.first().waitFor({ state: 'hidden' });
        assert.ok(await rails.last().isVisible());
        assert.deepEqual(await p.locator('[data-game-player]').boundingBox(), deck);
        continue;
      }
      assert.equal(await p.locator('.game-stage [data-ad-requested]').count(), 0);
      await requested('guide');
      assert.ok(await p.evaluate(() =>
          document.querySelector('[data-ad-container="guide"] ins').getBoundingClientRect().top >
        document.querySelector('#explore-games').getBoundingClientRect().bottom
      ));
      const gap = await p.evaluate(
        () =>
          document.querySelector('[data-ad-container="guide"] ins').getBoundingClientRect().top -
          document.querySelector('[data-game-player]').getBoundingClientRect().bottom,
      );
      assert.ok(gap >= 150, slug + ' player gap ' + gap);
    }
  }
  await p.setViewportSize({ width: 1920, height: 960 });
  await p.goto(origin + '/ar/games/color-garden/');
  await checkRails();
  await p.locator('.game-deck').evaluate((deck) => deck.classList.add('expanded'));
  assert.equal(await p.locator('[data-ad-container]:visible').count(), 0);
  await p.locator('.game-deck').evaluate((deck) => deck.classList.remove('expanded'));
  await p.setViewportSize({ width: 1024, height: 768 });
  assert.equal(await p.locator('.game-stage [data-ad-unit]:visible').count(), 0);
  await p.setViewportSize({ width: 1920, height: 960 });
  await checkRails();
  blocked = true;
  await p.goto(origin + '/zh/games/color-garden/');
  await p.waitForSelector('html[data-ad-loader="failed"]');
  assert.equal(await p.locator('[data-ad-container]:visible').count(), 0);
  await p.goto(origin + '/zh/');
  await slot('home').scrollIntoViewIfNeeded();
  await p.waitForSelector('html[data-ad-loader="failed"]');
  assert.equal(await p.locator('[data-ad-container]:visible').count(), 0);
  assert.deepEqual(errors, []);
  console.log('PASS: desktop + mobile, request once, empty/blocked units, search and player separation');
} finally {
  await browser.close();
}
