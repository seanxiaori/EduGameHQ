import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { profiles } from '../src/data/learning-profiles.js';

const origin = process.argv[2] || 'http://127.0.0.1:4419';
assert.equal(new URL(origin).hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const p = await browser.newPage({ locale: 'en-US' });
  p.setDefaultTimeout(30000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin === origin) return r.continue();
    if (u.host === 'games.edugamehq.com') return r.fulfill({ contentType: 'text/html', body: 'test game' });
    return r.abort();
  });
  const go = async (path) => assert.equal((await p.goto(origin + path)).status(), 200, path);
  const fit = async (name) =>
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' overflow');
  const checkFields = async () => {
    assert.ok(
      await p
        .locator('.fields > label, .mode-field')
        .evaluateAll((items) =>
          items.every(
            (el) => el.getBoundingClientRect().height >= 52 && el.scrollWidth <= el.clientWidth + 1,
          ),
        ),
      'Filter target too small or overflowing on ' + p.url() + ' at ' + p.viewportSize().width,
    );
  };
  const visible = p.locator('[data-game]:visible');
  for (const code of ['en', 'zh', 'es', 'fr', 'ja', 'de', 'ar', 'he', 'hi', 'ko', 'ru', 'pt-br']) {
    const home = code === 'en' ? '/' : '/' + code + '/';
    await go(home);
    assert.equal(await visible.count(), profiles.length);
    for (const slide of await p.locator('[data-slide]').all()) {
      const slug = await slide.getAttribute('data-slide');
      assert.equal(await slide.locator('.start').getAttribute('href'), home + 'games/' + slug + '/');
    }
    assert.equal(await p.locator('iframe').count(), 0);
    await p.waitForFunction(() =>
      [...document.querySelectorAll('img[src]')].slice(0, 6).every((img) => img.complete && img.naturalWidth),
    );
    for (const width of [1920, 1440, 1280, 1000, 960, 768, 657, 620, 390, 320]) {
      await p.setViewportSize({ width, height: 820 });
      await fit(code + width);
      await checkFields();
      if (width >= 620) {
        assert.ok(
          await p.locator('.browse').evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
          'Sidebar needs its own scrollbar at ' + width,
        );
      }
    }
    assert.equal(await p.locator('.stages button').count(), 5);
    assert.equal(await p.locator('#topic optgroup').count(), 9);
    assert.equal(await p.locator('#topic optgroup option').count(), 47);
    assert.equal(await p.locator('#age [value^=y]').count(), 16);
    assert.equal(await p.locator('#mode option').count(), 12);
    await go(home + 'library/');
    await p.waitForSelector('article');
    for (const width of [320, 390, 620, 657, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 820 });
      await fit('library ' + code + width);
      await checkFields();
    }
    assert.equal(await p.locator('article').count(), profiles.length);
    assert.deepEqual(
      (
        await p
          .locator('article a:first-child')
          .evaluateAll((items) => items.map((a) => a.pathname.split('/').at(-2)))
      ).sort(),
      profiles.map((g) => g.slug).sort(),
    );
  }
  await go('/zh/');
  await p.click('[data-band="1"]');
  assert.equal(await p.inputValue('#age'), '1');
  await p.selectOption('#age', 'y7');
  await p.click('[data-subject="2"]');
  await p.click('[data-topic="E16"]');
  assert.equal(await visible.count(), 1);
  assert.equal(await visible.getAttribute('data-game'), 'valley-mail-bridge');
  await p.click('#library');
  await p.waitForSelector('article');
  assert.equal(await p.inputValue('#subject'), '2');
  assert.equal(await p.inputValue('#topic'), 'E16');
  assert.equal(await p.inputValue('#age'), 'y7');
  await p.click('.quick-play');
  await p.waitForURL('https://games.edugamehq.com/games/valley-mail-bridge/**');
  await p.goBack();
  await p.click('[data-subject="1"]');
  assert.equal(await p.inputValue('#topic'), '');
  assert.equal(await p.inputValue('#age'), 'y7');
  await p.click('[data-topic="E07"]');
  assert.equal(await p.locator('#category').count(), 0);
  assert.equal(await p.textContent('#total'), '1');
  await p.click('#reset');
  await p.selectOption('#topic', 'E12');
  assert.equal(await p.inputValue('#subject'), '2');
  await p.click('#reset');
  await p.selectOption('#age', 'y5');
  assert.equal(await p.textContent('#total'), '2');
  await p.click('footer a[href="/zh/library/?age=4"]');
  await p.waitForSelector('[data-band="4"][aria-pressed=true]');
  assert.equal(await p.inputValue('#age'), '4');
  await p.evaluate(() => localStorage.removeItem('gamePlayHistory'));
  await go('/zh/');
  await p.setViewportSize({ width: 1440, height: 960 });
  assert.equal(await p.locator('.shelf:visible').count(), 0);
  assert.equal(await p.locator('[data-subject] img').count(), 10);
  await p.click('[data-style="5"]');
  assert.equal(await visible.count(), 2);
  assert.equal(await p.inputValue('#mode'), '5');
  await p.click('[data-style="5"]');
  assert.equal(await visible.count(), profiles.length);
  await p.click('[data-subject="1"]');
  assert.equal(await visible.count(), 4);
  await p.click('[data-subject=""]');
  assert.equal(await p.locator('.shortcuts a img').count(), 8);
  await p.locator('.shortcuts a[data-launch="color-garden"]').click();
  await p.waitForURL('https://games.edugamehq.com/games/color-garden/**');
  await p.goBack();
  await p.waitForSelector('#resume');
  await p.evaluate(() => window.scrollTo(0, 0));
  const activeSlide = p.locator('[data-slide]:visible');
  const hot = p.locator('.hot-list a:visible');
  assert.equal(await hot.count(), 3);
  const before = await hot.allTextContents();
  await p.click('#shuffle');
  assert.notDeepEqual(await hot.allTextContents(), before);
  await p.click('#shuffle');
  assert.deepEqual(await hot.allTextContents(), before);
  assert.equal(await p.locator('.landscape[src]').count(), 1);
  const heroSlug = await activeSlide.getAttribute('data-slide');
  await activeSlide.locator('.wish').click();
  assert.equal(await p.getAttribute('[data-game="' + heroSlug + '"] .save', 'aria-pressed'), 'true');
  await activeSlide.locator('.wish').click();
  assert.equal(await p.locator('#saved-covers a').count(), 0);
  await p.click('[data-step="1"]');
  await p.waitForFunction(
    (slug) => document.querySelector('[data-slide][aria-hidden="false"]').dataset.slide !== slug,
    heroSlug,
  );
  await p.keyboard.press('ArrowLeft');
  assert.equal(await activeSlide.getAttribute('data-slide'), heroSlug);
  for (const dot of await p.locator('[data-index]').all()) {
    await dot.click();
    await p.waitForSelector(
      '[data-index="' + (await dot.getAttribute('data-index')) + '"][aria-current="true"]',
    );
    const slug = await activeSlide.getAttribute('data-slide');
    assert.ok(await activeSlide.locator('img').evaluate((img) => img.naturalWidth > 0));
    assert.equal(await activeSlide.locator('a').count(), 1);
    assert.equal(await activeSlide.locator('.start').getAttribute('href'), '/zh/games/' + slug + '/');
  }
  const selected = await activeSlide.getAttribute('data-slide');
  const historyBefore = await p.evaluate(() => localStorage.getItem('gamePlayHistory'));
  await activeSlide.locator('.start').click();
  await p.waitForURL(origin + '/zh/games/' + selected + '/');
  assert.equal(await p.locator('#player iframe').getAttribute('src'), null);
  assert.equal(await p.evaluate(() => localStorage.getItem('gamePlayHistory')), historyBefore);
  await p.goBack();
  await p.waitForSelector('#resume');
  assert.equal(await p.locator('#resume img').count(), 1);
  assert.ok((await p.locator('#resume').boundingBox()).x > (await p.locator('.center').boundingBox()).x);
  await hot.first().click();
  await p.waitForURL('https://games.edugamehq.com/games/mirror-harbor/**');
  await p.goBack();
  await p.waitForSelector('#recent-covers a:nth-child(2)');
  assert.equal(await p.locator('.hot-list a[data-launch="mirror-harbor"]:visible').count(), 0);
  await p.click('#resume');
  await p.waitForURL('https://games.edugamehq.com/games/mirror-harbor/**');
  await p.goBack();
  await p.setViewportSize({ width: 320, height: 820 });
  await p.locator('[data-subject="2"]').click();
  await p.selectOption('#mode', '4');
  await p.selectOption('#age', '2');
  assert.deepEqual(await visible.evaluateAll((nodes) => nodes.map((n) => n.dataset.game)), ['seed-voyage']);
  await p.fill('#find', '数学');
  await p.waitForSelector('#reset');
  await p.click('#reset');
  assert.equal(await visible.count(), profiles.length);
  await p.selectOption('#age', 'y5');
  assert.deepEqual(await visible.evaluateAll((nodes) => nodes.map((n) => n.dataset.game).sort()), [
    'shot-arcs',
    'star-shell-abacus',
  ]);
  await p.selectOption('#age', '');
  await p.fill('#find', '凑十');
  assert.equal(await p.locator('.spotlight').isVisible(), false);
  assert.equal(await visible.count(), 1);
  await visible.locator('button').click();
  await p.reload();
  await p.waitForSelector('[data-game="star-shell-abacus"] .save[aria-pressed="true"]');
  await p.click('#surprise');
  await p.waitForURL('**/zh/games/star-shell-abacus/');
  await fit('abacus');
  await p.waitForSelector('#game-save[aria-pressed="true"]');
  await p.selectOption('.switcher select', 'valley-mail-bridge');
  await p.waitForURL('**/zh/games/valley-mail-bridge/');
  await p.click('#play');
  await p.waitForSelector('#player iframe[src]');
  await p.click('#show-info');
  await p.click('#standalone');
  await p.waitForURL('https://games.edugamehq.com/games/valley-mail-bridge/**');
  await p.goBack();
  await p.click('#brand');
  await p.waitForSelector('#resume');
  assert.equal(
    await p.getAttribute('#resume', 'href'),
    'https://games.edugamehq.com/games/valley-mail-bridge/?lang=zh',
  );
  await p.waitForSelector('#saved-covers a img');
  await p.click('nav a:last-child');
  await p.waitForSelector('#recent a');
  assert.equal(await p.getAttribute('#favorites a', 'href'), '/zh/games/star-shell-abacus/');
  await go('/');
  await p.evaluate(() => {
    localStorage.setItem('gamePlayHistory', JSON.stringify({ 2048: { timestamp: Date.now() } }));
    localStorage.setItem('favoriteGames', JSON.stringify(['2048']));
  });
  await p.reload();
  assert.equal(await p.locator('.shelf:visible').count(), 0);
  await p.fill('#find', '2048');
  await p.waitForSelector('.empty:visible');
  assert.equal(await visible.count(), 0);
  for (const page of ['favorites', 'recently-played']) {
    await go('/zh/' + page + '/');
    await p.waitForSelector('#shelf-empty:visible');
    assert.equal(await p.locator('.tiles article').count(), 0);
  }
  for (const path of [
    '/games/2048/',
    '/zh/games/2048/',
    '/zh/catalog.json',
    '/zh/covers.json',
    '/library/page/2/',
  ]) {
    assert.equal((await p.request.get(origin + path)).status(), 404, path);
  }
  assert.equal((await p.goto(origin + '/zh/games/2048/')).status(), 404);
  assert.equal(await p.getAttribute('html', 'lang'), 'zh');
  assert.equal(await p.locator('main article a[href^="/zh/games/"]').count(), 3);
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('favoriteGames'))), ['2048']);
  await go('/zh/');
  await p.selectOption('#locale', '/ja/');
  await p.waitForURL('**/ja/');
  await go('/zh/library/?age=y7&subject=2&topic=E16&gameLanguage=zh');
  await p.waitForSelector('.tiles article');
  const count = await p.innerText('#total');
  await p.selectOption('#locale', '/ja/library/');
  await p.waitForURL('**/ja/library/**');
  await p.waitForSelector('.tiles article');
  assert.equal(await p.innerText('#total'), count);
  for (const [id, value] of Object.entries({ age: 'y7', subject: '2', topic: 'E16', gameLanguage: 'zh' }))
    assert.equal(await p.inputValue('#' + id), value);
  await p.click('.tiles a[href="/ja/games/valley-mail-bridge/"]');
  await p.waitForSelector('#play');
  assert.equal(await p.locator('iframe[src]').count(), 0);
  await p.click('#back-library');
  await p.waitForSelector('.tiles article');
  assert.equal(await p.inputValue('#topic'), 'E16');
  await go('/zh/library/?page=2');
  await p.waitForSelector('.tiles article');
  assert.equal(await p.isVisible('#next'), false);
  assert.equal(new URL(p.url()).searchParams.has('page'), false);
  await p.selectOption('#locale', '/pt-br/library/');
  await p.waitForURL('**/pt-br/library/');
  await go('/zh/search/?q=2048');
  await p.waitForSelector('#empty:visible');
  await p.fill('#query', '跳岛棋');
  await p.click('.tiles a[href="/zh/games/island-hops/"]');
  await p.waitForSelector('#play');
  await p.selectOption('#site-language', 'ja');
  await p.waitForURL('**/ja/games/island-hops/');
  await p.click('#game-save');
  await p.click('#play');
  await p.waitForSelector('#player iframe[src]');
  for (const page of ['favorites', 'recently-played']) {
    await go('/ja/' + page + '/');
    await p.waitForSelector('.tiles a[href="/ja/games/island-hops/"]');
    assert.equal(await p.locator('.tiles article').count(), 1);
  }
  await go('/zh/family/#shelf');
  await p.selectOption('#locale', '/ja/family/');
  await p.waitForURL('**/ja/family/#shelf');
  await go('/zh/help/');
  await p.selectOption('#locale', '/pt-br/help/');
  await p.waitForURL('**/pt-br/help/');
  assert.deepEqual(errors, []);
  console.log(
    'PASS: 12 languages, responsive layouts, originals-only catalog, retired URLs and shelf filtering, filters, favorites, switch, launch, resume',
  );
} finally {
  await browser.close();
}
