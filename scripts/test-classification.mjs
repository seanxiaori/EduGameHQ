import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { profiles } from '../src/data/learning-profiles.js';
const taxonomy = JSON.parse(fs.readFileSync('src/data/education-categories.json', 'utf8'));
const groups = [...new Set(taxonomy.topics.map((t) => t.group))];
const origin = process.argv[2] || 'http://127.0.0.1:4425';
assert.equal(new URL(origin).hostname, '127.0.0.1');
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ locale: 'en-US', reducedMotion: 'reduce' });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
  p.setDefaultTimeout(4000);
  for (const path of ['/zh/', '/zh/library/']) {
    await p.goto(origin + path);
    const library = path.includes('library');
    const results = p.locator(library ? '.tiles article:visible' : '[data-game]:visible');
    const icons = p.locator('[data-subject] img,[data-topic] img,[data-style] img');
    assert.equal(await icons.count(), 1 + groups.length + taxonomy.topics.length + taxonomy.modes.length);
    assert.ok(
      await icons.evaluateAll(async (imgs) => {
        await Promise.all(
          imgs.map((img) => {
            img.loading = 'eager';
            return img.decode();
          }),
        );
        return imgs.every((img) => img.naturalWidth >= 28);
      }),
    );
    for (const [group, name] of groups.entries()) {
      const subject = p.locator('[data-subject="' + group + '"]');
      assert.equal(await subject.locator('span').innerText(), name);
      await subject.click();
      const topics = taxonomy.topics.filter((t) => t.group === name);
      assert.equal(await p.locator('[data-topic]:visible').count(), topics.length);
      for (const topic of topics) {
        const button = p.locator('[data-topic="' + topic.id + '"]');
        assert.equal(await button.locator('span').innerText(), topic.name);
        await button.click();
        const n = profiles.filter((g) => g.topic === topic.id).length;
        assert.equal(await results.count(), n, topic.id);
        assert.equal(await p.isVisible('.upcoming'), !n, topic.id);
        if (!n) assert.ok((await p.innerText('.upcoming')).includes(topic.goal));
      }
    }
    await p.click('#reset');
    for (const [i, name] of taxonomy.modes.entries()) {
      if (library) await p.click('#show-modes');
      const button = p.locator('[data-style="' + i + '"]');
      assert.equal(await button.locator('span').innerText(), name);
      await button.click();
      const n = profiles.filter((g) => g.mode === i).length;
      assert.equal(await results.count(), n, name);
      assert.equal(await p.isVisible('.upcoming'), !n, name);
    }
    await p.click('#reset');
    assert.equal(await results.count(), profiles.length);
    const slugs = () =>
      results.locator('a:first-child').evaluateAll((links) => links.map((a) => a.pathname.split('/').at(-2)));
    const total = p.locator(library ? '#total' : '#matches');
    await p.click('[data-band="0"]');
    if (library) {
      await p.click('#show-modes');
      await p.click('[data-style="4"]');
    } else await p.selectOption('#mode', '4');
    const preschool = await slugs();
    assert.ok(preschool.includes('shot-arcs'));
    assert.ok(!preschool.includes('valley-mail-bridge') && !preschool.includes('seed-voyage'));
    assert.equal(await total.textContent(), String(preschool.length));
    assert.deepEqual(await p.locator('.age-note button:visible').allTextContents(), [
      '3 岁',
      '4 岁',
      '5 岁',
      '6 岁',
    ]);
    await p.click('.age-note [value="y6"]');
    assert.equal(await p.inputValue('#age'), 'y6');
    assert.equal(await p.inputValue('#mode'), '4');
    const six = await slugs();
    for (const slug of ['shot-arcs', 'valley-mail-bridge', 'seed-voyage']) assert.ok(six.includes(slug));
    assert.equal(await total.textContent(), String(six.length));
    assert.equal(await p.isVisible('.age-note'), false);
    await p.selectOption('#age', '3');
    assert.ok(!(await slugs()).includes('cloud-jam'));
    await p.click('.age-note [value="y12"]');
    assert.ok((await slugs()).includes('cloud-jam'));
    await p.click('#reset');
    assert.equal(await results.count(), profiles.length);
    console.log(
      'PASS',
      path,
      groups.length,
      'subjects',
      taxonomy.topics.length,
      'topics',
      taxonomy.modes.length,
      'play styles',
      'stage and exact age boundaries',
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
