// Exercise the visible language picker without live ad, authentication or game requests.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:4425';
assert.equal(new URL(base).hostname, '127.0.0.1');
const ui = JSON.parse(readFileSync(new URL('../src/data/tideport-ui.json', import.meta.url)));
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ locale: 'en-US' });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === base) return route.continue();
    if (url.hostname === 'games.edugamehq.com')
      return route.fulfill({ contentType: 'text/html', body: 'game' });
    return route.abort();
  });
  const trigger = p.locator('.locale-trigger');
  const panel = p.locator('#language-panel');
  const choice = (code) => panel.locator('[data-locale="' + code + '"]');
  const change = async (code) => {
    await trigger.click();
    await choice(code).click();
  };
  for (const code of Object.keys(ui)) {
    const home = code === 'en' ? '/' : '/' + code.toLowerCase() + '/';
    for (const [width, height, path] of [
      [320, 568, ''],
      [390, 844, 'library/'],
      [1366, 768, ''],
    ]) {
      await p.setViewportSize({ width, height });
      await p.goto(base + home + path);
      await p.waitForSelector('.language.enhanced');
      const button = await trigger.boundingBox();
      assert.ok(button.y < 40 && button.height >= 44, code + ' trigger ' + width);
      assert.equal(await trigger.locator('bdi').textContent(), ui[code].name);
      await trigger.click();
      assert.equal(await panel.locator('.locale-choice').count(), 12);
      assert.equal(await panel.locator('[aria-pressed=true]').getAttribute('data-locale'), code);
      assert.ok(await choice(code).evaluate((el) => el === document.activeElement));
      assert.ok(
        await panel.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.left >= 0 &&
            rect.top >= 0 &&
            rect.right <= innerWidth + 1 &&
            rect.bottom <= innerHeight + 1 &&
            el.scrollWidth <= el.clientWidth &&
            [...el.querySelectorAll('.locale-choice')].every(
              (b) => b.clientHeight >= 44 && b.scrollWidth <= b.clientWidth + 1,
            )
          );
        }),
        code + ' panel ' + width,
      );
      await p.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden' });
      assert.ok(await trigger.evaluate((el) => el === document.activeElement));
    }
  }
  await p.goto(base + '/zh/');
  await p.click('.footer-language');
  await panel.waitFor();
  await p.click('.locale-close');
  assert.ok(await p.evaluate(() => scrollY > 0));
  await trigger.click();
  await p.mouse.click(8, 200);
  await panel.waitFor({ state: 'hidden' });
  await trigger.press('Enter');
  await p.keyboard.press('ArrowUp');
  await p.keyboard.press('Enter');
  await p.waitForURL(base + '/');
  assert.equal(await p.evaluate(() => localStorage.getItem('edugamehq.siteLanguage')), 'en');
  await p.goto(base + '/zh/library/?age=y7&subject=2&topic=E16&gameLanguage=zh');
  await change('ja');
  await p.waitForURL('**/ja/library/**');
  for (const [key, value] of Object.entries({ age: 'y7', subject: '2', topic: 'E16', gameLanguage: 'zh' })) {
    assert.equal(await p.inputValue('#' + key), value);
  }
  await p.goto(base + '/zh/family/#account');
  await change('pt-BR');
  await p.waitForURL(base + '/pt-br/family/#account');
  await p.goto(base + '/zh/privacy-policy/');
  await trigger.click();
  assert.equal(await choice('pt-BR').locator('.locale-fallback').innerText(), '完整游戏库');
  await choice('pt-BR').click();
  await p.waitForURL(base + '/pt-br/library/');
  await p.goto(base + '/zh/games/tideport-locks/');
  await p.click('#play');
  await p.waitForSelector('#player iframe[src]');
  await p.locator('#player iframe').evaluate((f) => (f.dataset.probe = 'same'));
  await change('ar');
  await p.waitForURL('**/ar/games/tideport-locks/');
  assert.equal(await trigger.locator('bdi').textContent(), ui.ar.name);
  assert.equal(await p.locator('#player iframe').getAttribute('data-probe'), 'same');
  await p.goBack();
  await p.waitForFunction(() => document.querySelector('.locale-trigger bdi').textContent === '简体中文');
  await p.goto(base + '/zh/games/color-garden/');
  await p.click('#play');
  await p.waitForSelector('#player iframe[src]');
  await change('ja');
  await p.click('.locale-resume');
  assert.equal(p.url(), base + '/zh/games/color-garden/');
  assert.equal(await p.inputValue('#site-language'), 'zh');
  await change('ja');
  await p.click('.locale-apply');
  await p.waitForURL('**/ja/games/color-garden/');
  assert.deepEqual(errors, []);
  console.log(
    'PASS 12 locales, keyboard, dialog layout, preferences, filters, family anchor, game switch and reload guard',
  );
} finally {
  await browser.close();
}
