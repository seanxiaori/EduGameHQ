// Test the actual link target without sending any browser traffic to game hosts.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = process.argv[2] || 'http://127.0.0.1:4425';
assert.equal(new URL(origin).hostname, '127.0.0.1');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ locale: 'en-US', hasTouch: true });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'games.edugamehq.com')
      return route.fulfill({ contentType: 'text/html', body: 'game' });
    return route.abort();
  });
  const checkDetails = async (slug) => {
    await page.waitForSelector('[data-game-slug="' + slug + '"] #play');
    assert.equal(await page.locator('#player iframe').getAttribute('src'), null);
    assert.equal(await page.evaluate(() => localStorage.getItem('gamePlayHistory')), null);
  };
  const hero = page.locator('.billboard');
  const current = page.locator('[data-slide][aria-hidden="false"]');
  await page.goto(origin + '/zh/');
  const launches = await page
    .locator('[data-slide]')
    .evaluateAll((slides) => slides.map((s) => s.dataset.slide));
  assert.equal(launches.length, 3);
  const waitForSlide = (i, timeout = 5000) =>
    page.waitForSelector('[data-slide="' + launches[i] + '"][aria-hidden="false"]', { timeout });
  const running = (on) =>
    page.waitForSelector(on ? '.billboard[data-running]' : '.billboard:not([data-running])');
  const timerState = () => page.locator('.slide-progress').evaluate((el) => el.getAnimations()[0].playState);

  await running(true);
  await page.evaluate(() => document.fonts.ready);
  const height = (await hero.boundingBox()).height;
  await waitForSlide(1, 9500);
  assert.equal((await hero.boundingBox()).height, height);
  await hero.hover();
  await running(false);
  assert.equal(await timerState(), 'paused');
  await page.locator('.rotation').click();
  await page.mouse.move(0, 0);
  await running(false);
  assert.equal(await timerState(), 'paused');
  await page.locator('.rotation').click();
  await running(true);
  await page.mouse.move(0, 0);
  for (const index of [2, 0]) {
    await page.locator('.slide-progress').evaluate((el) => el.getAnimations()[0].finish());
    await waitForSlide(index);
    assert.equal((await hero.boundingBox()).height, height);
  }
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await running(false);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await running(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await running(false);
  for (const [i, point] of ['art', 'h2', 'p'].entries()) {
    await page.locator('[data-index="' + i + '"]').click();
    await waitForSlide(i);
    await hero.scrollIntoViewIfNeeded();
    const box = await (point === 'art' ? hero : current.locator(point)).boundingBox();
    await Promise.all([
      page.waitForURL(origin + '/zh/games/' + launches[i] + '/'),
      page.mouse.click(box.x + box.width * (point === 'art' ? 0.82 : 0.5), box.y + box.height / 2),
    ]);
    await checkDetails(launches[i]);
    await page.goBack();
    await running(false);
    assert.equal(await page.locator('#resume').count(), 0);
  }
  await page.setViewportSize({ width: 320, height: 720 });
  const session = await page.context().newCDPSession(page);
  for (const [lang, next] of [
    ['zh', 1],
    ['ar', 2],
  ]) {
    await page.goto(origin + '/' + lang + '/');
    await page.waitForSelector('.rotation[data-paused]');
    const box = await hero.boundingBox();
    const y = box.y + box.height / 2;
    for (const [type, x] of [
      ['touchStart', 275],
      ['touchMove', 180],
      ['touchMove', 58],
      ['touchEnd', 0],
    ]) {
      await session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
    }
    await waitForSlide(next);
    assert.equal(page.url(), origin + '/' + lang + '/');
    await page.tap('.slide[aria-hidden="false"] .wish');
    assert.equal(await current.locator('.wish').getAttribute('aria-pressed'), 'true');
    await Promise.all([
      page.waitForURL(origin + '/' + lang + '/games/' + launches[next] + '/'),
      page.touchscreen.tap(260, y),
    ]);
    await checkDetails(launches[next]);
  }
  assert.deepEqual(errors, []);
  console.log('PASS: rotation, pause, offscreen, reduced motion, full slide links, swipe, RTL, favorites');
} finally {
  await browser.close();
}
