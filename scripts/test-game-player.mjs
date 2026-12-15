// Run locally after build. No third-party requests and no system share/clipboard side effects.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { profiles } from '../src/data/learning-profiles.js';

const site = 'https://www.edugamehq.com',
  host = 'https://games.edugamehq.com';
const dist = path.resolve(process.env.SITE_DIST || 'dist');
const games = path.resolve(process.env.GAME_REPO || '../EduGameHQ-Games');
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ locale: 'en-US' });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(6000);
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (![site, host].includes(u.origin)) return r.abort();
    const root = u.origin === site ? dist : games;
    const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile())
      return r.abort();
    return r.fulfill({ path: file });
  });
  await p.addInitScript(() => {
    if (location.origin !== 'https://www.edugamehq.com') return;
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s) => (window.copied = s) } });
    Object.defineProperty(navigator, 'share', { value: async ({ url }) => (window.shared = url) });
    if (innerWidth < 600) Object.defineProperty(document, 'fullscreenEnabled', { value: false });
  });
  for (const width of [1920, 1360, 375]) {
    await p.setViewportSize({ width, height: 844 });
    for (const { slug } of profiles) {
      const url = site + '/zh/games/' + slug + '/';
      await p.goto(url + '?test=1');
      const frame = p.locator('#player iframe');
      assert.equal(await frame.getAttribute('src'), null);
      const links = await p
        .locator('.game-rail a,.more .pick')
        .evaluateAll((nodes) => nodes.map((a) => a.pathname));
      assert.equal(new Set(links).size, 9);
      assert.ok(!links.includes(new URL(url).pathname));
      assert.ok(await p.locator('.more h2 img').evaluate((img) => img.clientWidth <= 44));
      const saved = await p.getAttribute('#game-save', 'aria-pressed');
      await p.click('#game-save');
      assert.notEqual(await p.getAttribute('#game-save', 'aria-pressed'), saved);
      await p.click('#game-share');
      await p.click('#copy-link');
      assert.equal(await p.evaluate(() => window.copied), url);
      await p.click('#native-share');
      assert.equal(await p.evaluate(() => window.shared), url);
      await p.click('#share-close');
      await p.click('#play');
      const game = await (await frame.elementHandle()).contentFrame();
      await game.waitForURL(host + '/games/' + slug + '/**');
      await game.waitForLoadState();
      const child = ['mirror-harbor', 'tideport-locks', 'cloud-jam'].includes(slug);
      if (child) await game.waitForSelector('iframe:visible');
      await (child ? game.childFrames()[0] : game).waitForSelector(
        'canvas:visible,button:visible,[role=button]:visible',
      );
      assert.ok(
        await frame.evaluate(
          (f) => Math.abs(f.getBoundingClientRect().width - f.parentElement.clientWidth) < 2,
        ),
        slug,
      );
      assert.ok(
        await p.locator('.tools').evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight + 1),
        slug,
      );
      if (process.env.PLAYER_SHOTS)
        await p.screenshot({ path: path.join(process.env.PLAYER_SHOTS, slug + '-' + width + '.png') });
      await game.evaluate(() => (window.playerProbe = 'playing'));
      await p.click('[data-fullscreen-player]');
      await p.waitForSelector('.game-deck.expanded');
      assert.ok(
        await frame.evaluate((f) => Math.abs(f.getBoundingClientRect().width - innerWidth) < 2),
        slug,
      );
      if (width > 600)
        assert.ok(await p.evaluate(() => document.fullscreenElement?.classList.contains('game-deck')));
      assert.ok(
        await p.locator('.tools').evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight + 1),
      );
      await p.click('[data-fullscreen-player]');
      await p.waitForSelector('.game-deck:not(.expanded)');
      await p.click('#show-info');
      await p.click('#play');
      assert.equal(await game.evaluate(() => window.playerProbe), 'playing');
      if (slug === 'valley-mail-bridge') {
        p.once('dialog', (d) => d.dismiss());
        await p.click('#restart');
        assert.equal(await game.evaluate(() => window.playerProbe), 'playing');
        p.once('dialog', (d) => d.accept());
        await Promise.all([game.waitForNavigation(), p.click('#restart')]);
        assert.equal(await game.evaluate(() => window.playerProbe), undefined);
      }
      assert.equal(p.url(), url + '?test=1');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      console.log('PASS', slug, width);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
