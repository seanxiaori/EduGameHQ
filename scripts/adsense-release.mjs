import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Check the generated pages, including the publisher actually declared in ads.txt.
export function verifyAdPages(root, locales, slugs) {
  const adsTxt = readFileSync(join(root, 'ads.txt'), 'utf8');
  const publisher = adsTxt.match(/^google\.com,\s*(pub-\d+),\s*DIRECT,/m)?.[1];
  assert.ok(publisher);
  const client = 'ca-' + publisher;
  const loader = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
  let checked = 0;
  function check(path, units) {
    const html = readFileSync(join(root, path, 'index.html'), 'utf8');
    assert.equal(html.split('adsbygoogle.js').length - 1, Number(!!units.length), path);
    if (units.length) {
      assert.ok(html.includes('<template data-adsense-loader'), path);
      assert.ok(html.includes('src="' + loader + '"'), path);
      assert.ok(html.includes('name="google-adsense-account" content="' + client + '"'), path);
    }
    const tags = [...html.matchAll(/<ins [^>]*data-ad-unit[^>]*>/g)].map(([tag]) => tag);
    assert.deepEqual(
      tags.map((tag) => tag.match(/data-ad-slot="(\d+)"/)?.[1]),
      units,
      path,
    );
    for (const tag of tags) {
      assert.ok(tag.includes('data-ad-client="' + client + '"'), path);
      assert.ok(tag.includes('data-tag-for-age-treatment="1"'), path);
    }
    checked++;
  }
  for (const lang of locales) {
    const home = lang === 'en' ? '' : lang.toLowerCase() + '/';
    check(home, ['6219019448']);
    const listings = [
      'library',
      'search',
      'math-games',
      'science-games',
      'art-games',
      'memory-games',
      'puzzle-games',
    ];
    if (lang !== 'pt-BR') listings.push('new-games', 'trending');
    if (lang === 'en') listings.push('best-games');
    for (const route of listings) check(home + route, ['3312192068']);
    for (const slug of slugs) check(home + 'games/' + slug, ['1922752061', '6873625561', '2088202749']);
    for (const route of ['family', 'favorites', 'recently-played', 'help']) check(home + route, []);
  }
  return { loader, checked };
}
