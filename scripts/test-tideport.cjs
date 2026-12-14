// After npm run build, run node scripts/test-tideport.cjs [mobile].
// Default uses local dist and ../EduGameHQ-Games at their production origins.
// Pass remote for the hosted game only, live for both sites, game for an isolated frame test.
// Third-party requests, including analytics and advertising, are blocked throughout.
const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('node:assert/strict');
const site = 'https://www.edugamehq.com',
  games = 'https://games.edugamehq.com',
  slug = 'tideport-locks',
  path = 'games/' + slug + '/',
  partner = 'https://partner.invalid/';
const live = process.argv.includes('live'),
  remote = live || process.argv.includes('remote'),
  onlyGame = process.argv.includes('game'),
  mobile = process.argv.includes('mobile');
const locales = ['en', 'ja', 'zh', 'es', 'pt-BR', 'fr', 'de', 'ko', 'ru', 'hi', 'ar', 'he'],
  dir = process.env.SITE_DIST || 'dist',
  gameDir = process.env.GAME_REPO || '../EduGameHQ-Games';
(async () => {
  let b = await chromium.launch({ channel: 'chrome' });
  try {
    let ctx = await b.newContext({
      locale: 'ja-JP',
      viewport: mobile ? { width: 320, height: 720 } : { width: 1240, height: 960 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    let p = await ctx.newPage(),
      errors = [],
      extras = [];
    p.setDefaultTimeout(remote ? 20000 : 7000);
    p.on('pageerror', (e) => {
      console.error(e.message.slice(0, 160));
      errors.push(e.message);
    });
    await ctx.route('**/*', async (r) => {
      let u = new URL(r.request().url());
      if (u.href === partner)
        return r.fulfill({
          contentType: 'text/html',
          body:
            '<script>window.messages=[];onmessage=e=>messages.push(e.data)</script><iframe width="100%" height="820" src="' +
            games +
            '/' +
            path +
            '?lang=ja"></iframe>',
        });
      if ((u.origin !== site && u.origin !== games) || u.pathname.startsWith('/cdn-cgi/')) {
        if (
          r
            .request()
            .frame()
            .url()
            .startsWith(games + '/')
        )
          extras.push(u.origin);
        return r.abort();
      }
      if (u.origin === games ? remote : live) return r.continue();
      let file =
        (u.origin === site ? dir : gameDir) + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : '');
      // The home page also prefetches category URLs without a trailing slash.
      if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) file += '/index.html';
      if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
        return r.fulfill({ status: 404, body: 'missing' });
      }
      return r.fulfill({ path: file });
    });
    async function go(url) {
      let res = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });
      if (res) assert.equal(res.status(), 200, url);
    }
    async function frame() {
      let f = await (
        await p.waitForSelector('iframe[src*="games.edugamehq.com/games/tideport-locks"]')
      ).contentFrame();
      await f.waitForSelector('#home');
      return f;
    }
    let f;
    const jar = async (i) => f.locator('.jar').nth(i)[mobile ? 'tap' : 'click'](),
      level = async (i) =>
        f
          .locator('nav button')
          .nth(i - 1)
          .click(),
      vol = async (n) => assert.equal(await f.evaluate(() => volume()), n);
    const locale = async (lang) => {
      await f.waitForFunction((lang) => document.documentElement.lang === lang, lang);
      assert.equal(
        await f.locator('#home').getAttribute('href'),
        site + (lang === 'en' ? '/' : '/' + lang.toLowerCase() + '/') + path,
      );
    };
    await go(partner);
    f = await frame();
    await locale('ja');
    await jar(0);
    await f.waitForSelector('.go');
    await p.evaluate(() =>
      document
        .querySelector('iframe')
        .contentWindow.postMessage({ type: 'edugamehq-locale', lang: 'ar' }, 'https://games.edugamehq.com'),
    );
    await p.waitForTimeout(100);
    await locale('ja');
    assert.deepEqual(await p.evaluate(() => messages), []);
    assert.equal(
      await f
        .locator('script[src]:not([src^="https://static.cloudflareinsights.com/beacon.min.js/"]),iframe')
        .count(),
      0,
    );
    assert.equal(await f.locator('#home').getAttribute('target'), '_blank');
    assert.deepEqual(
      extras.filter((x) => x !== 'https://static.cloudflareinsights.com'),
      [],
    );
    console.log('OK embed, brand link and event isolation');

    if (onlyGame) {
      await p.route(site + '/fixture', (r) =>
        r.fulfill({
          contentType: 'text/html',
          body:
            '<script>window.messages=[];onmessage=e=>messages.push(e.data)</script><iframe src="' +
            games +
            '/' +
            path +
            '?lang=en"></iframe>',
        }),
      );
      await go(site + '/fixture');
      f = await frame();
      await locale('en');
      await level(2);
      await jar(0);
      await jar(2);
      await f.waitForSelector('.go');
      assert.match(await f.textContent('#calc'), /2\/4 = 1\/2/);
      await level(3);
      await jar(4);
      assert.equal(await f.evaluate(() => notice[0]), 'stuck');
      await f.click('#undo');
      await vol(0);
      assert.deepEqual(await p.evaluate(() => messages.map((x) => x.type)), [
        'level_start',
        'level_complete',
        'level_start',
      ]);
      assert.deepEqual(errors, []);
      console.log('OK progress, unreachable, 2/4 and undo');
      return;
    }
    await go(site + '/');
    await p.waitForURL(site + '/ja/');
    const link = p.locator('a.tide-feature');
    assert.equal(await link.getAttribute('href'), '/ja/' + path);
    await link[mobile ? 'tap' : 'click']();
    await p.waitForURL(site + '/ja/' + path);
    f = await frame();
    await locale('ja');
    await p.waitForLoadState('load');
    assert(await p.locator('#brand img').evaluate((el) => el.naturalWidth > 0));
    await level(3);
    await jar(0);
    await vol(6);
    await p.selectOption('#site-language', 'ar');
    await locale('ar');
    await vol(6);
    assert.equal(p.url(), site + '/ar/' + path);
    assert.equal(await p.locator('html').getAttribute('dir'), 'rtl');
    await jar(4);
    assert.match(await f.textContent('#message'), /1\/12/);
    await f.click('#undo');
    await vol(6);
    await jar(2);
    await f.waitForSelector('.go');
    let events = await p.evaluate(() =>
      window.dataLayer
        .filter((x) => x[0] === 'event' && x[1]?.startsWith('game_level_'))
        .map((x) => [x[1], x[2].level_number]),
    );
    console.log('events', events);
    assert.deepEqual(events, [
      ['game_level_start', 3],
      ['game_level_complete', 3],
    ]);
    await level(2);
    await jar(0);
    await p.reload();
    f = await frame();
    await locale('ar');
    await vol(3);
    await jar(2);
    await f.waitForSelector('.go');
    assert.match(await f.textContent('#calc'), /2\/4 = 1\/2/);
    await p.selectOption('#site-language', 'en');
    await locale('en');
    await p.click('#brand');
    await p.waitForURL(site + '/');
    await p.waitForSelector('a[href="/games/tideport-locks/"]', { state: 'attached' });
    const slide = p.locator('a.preview-hero-slide[href="/games/tideport-locks/"]');
    await slide[mobile ? 'tap' : 'click']();
    await p.waitForURL(site + '/' + path);
    console.log('OK home, play, switch, events, restore and English carousel link');
    for (const lang of ['en', 'ja']) {
      const root = lang === 'en' ? '/' : '/ja/';
      await go(site + root + 'math-games/');
      if (lang === 'ja') {
        const card = p.locator('[data-game-id="tideport-locks"]');
        assert.match(await card.textContent(), /港の水門/);
        assert.doesNotMatch(await card.textContent(), /1\.2K|Play Now|EASY/);
      }
      const tile = p
        .locator('a:is(.preview-game-tile,.game-title a)[href="' + root + path + '"]:visible')
        .first();
      await tile[mobile ? 'tap' : 'click']();
      await p.waitForURL(site + root + path);
      f = await frame();
      await locale(lang);
    }
    console.log('OK English and Japanese math category links');
    for (let lang of locales) {
      let root = lang === 'en' ? '/' : '/' + lang.toLowerCase() + '/';
      if (!live) {
        let home = fs.readFileSync(dir + root + 'index.html', 'utf8');
        assert(home.includes('href="' + root + path + '"'), lang + ' missing feature');
      }
      await go(site + root + path);
      f = await frame();
      await locale(lang);
      assert.equal(await p.locator('h1').textContent(), await f.locator('h1').textContent());
      assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'), site + root + path);
      assert.equal(await p.locator('link[hreflang]').count(), 13);
      assert((await p.locator('textarea').inputValue()).includes(games + '/' + path + '?lang=' + lang));
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await level(3);
      let dims = await f.evaluate(() => [
        document.body.scrollWidth - innerWidth,
        document.body.scrollHeight - innerHeight,
      ]);
      assert(dims[0] <= 0, lang + ' horizontal overflow');
      if (dims[1] > 0) console.log('vertical scroll', lang, dims);
    }
    assert.deepEqual(
      extras.filter((x) => x !== 'https://static.cloudflareinsights.com'),
      [],
    );
    assert.deepEqual(errors, []);
    console.log('PASS', live ? 'live' : 'local', mobile ? 'mobile' : 'desktop', '12 locales');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
