import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profiles } from '../src/data/learning-profiles.js';
import { onRequest } from '../functions/games/[[path]].js';
import { onRequest as localized } from '../functions/[lang]/games/[[path]].js';

const routes = JSON.parse(readFileSync('public/_routes.json', 'utf8'));
const languages = Object.keys(JSON.parse(readFileSync('src/data/tideport-ui.json', 'utf8')));
const site = 'https://www.edugamehq.com';
const env = {
  ASSETS: {
    fetch(url) {
      assert.equal(url, site + '/404');
      return new Response('current error page');
    },
  },
};
for (const lang of languages) {
  const prefix = (lang === 'en' ? '' : '/' + lang.toLowerCase()) + '/games/';
  assert.ok(routes.include.includes(prefix + '*'));
  const handler = lang === 'en' ? onRequest : localized;
  const call = (path, method = 'GET') =>
    handler({ request: new Request(site + prefix + path, { method }), next: () => 'pass', env });
  for (const { slug } of profiles) {
    assert.equal(await call(slug + '/?lang=zh'), 'pass');
    assert.equal(await call(slug), 'pass');
  }
  for (const path of ['retired', 'retired/', 'retired/index.html', 'retired/?lang=zh']) {
    const response = await call(path);
    assert.equal(response.status, 404);
    assert.equal(await response.text(), 'current error page');
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal((await call(path, 'HEAD')).body, null);
  }
}
console.log('PASS', languages.length, 'locales, published and retired URLs');
