import { readFile, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { verifyAdPages } from './adsense-release.mjs';
import { profiles } from '../src/data/learning-profiles.js';

const published = new Set(profiles.map(({ slug }) => slug));
const locales = Object.keys(
  JSON.parse(await readFile(new URL('../src/data/tideport-ui.json', import.meta.url), 'utf8')),
);

// Astro copies the entire public folder, including retired covers. Only touch generated files.
async function filterArtwork(root) {
  const art = join(root, 'images/games');
  for (const entry of await readdir(art, { withFileTypes: true })) {
    if (entry.name === 'desktop-puzzles') {
      for (const cover of await readdir(join(art, entry.name))) {
        if (!published.has(cover.replace(/\.webp$/, ''))) await rm(join(art, entry.name, cover));
      }
    } else if (
      !published.has(
        entry.isDirectory() ? entry.name : entry.name.replace(/(?:-[a-z]{2}(?:-[A-Z]{2})?)?\.[^.]+$/, ''),
      )
    ) {
      await rm(join(art, entry.name), { recursive: true });
    }
  }
  await rm(join(root, 'screenshots'), { recursive: true, force: true });
}

export function checkAdRelease(root) {
  return verifyAdPages(root, locales, published);
}

export async function checkRelease(root) {
  checkAdRelease(root);
  for (const lang of locales) {
    const dir = join(root, lang === 'en' ? '' : lang.toLowerCase());
    const home = await readFile(join(dir, 'index.html'), 'utf8');
    const homeGames = [...home.matchAll(/\sdata-game="([^"]+)"/g)].map((match) => match[1]);
    if (homeGames.length !== published.size || [...published].some((slug) => !homeGames.includes(slug))) {
      throw Error('Homepage and original catalog disagree in ' + lang);
    }
    const slugs = await readdir(join(dir, 'games'));
    if (slugs.length !== published.size || slugs.some((slug) => !published.has(slug)))
      throw Error('Unexpected game routes in ' + dir);
    const library = await readFile(join(dir, 'library/index.html'), 'utf8');
    const entries = JSON.parse(
      library.match(/<script[^>]+id="library-data"[^>]*>(.*?)<\/script>/s)?.[1] || '[]',
    );
    const listed = new Set(entries.map((g) => g.path.split('/').at(-2)));
    if (entries.length !== published.size || slugs.some((slug) => !listed.has(slug)))
      throw Error('Library and published catalog disagree in ' + lang);
    for (const slug of slugs) {
      const html = await readFile(join(dir, 'games', slug, 'index.html'), 'utf8');
      if (!html.includes('data-game-slug="' + slug + '"') || !html.includes('id="embed-code"'))
        throw Error('Missing player or embed code for ' + slug + ' in ' + lang);
    }
  }
  async function verifyLinks(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name);
      if (entry.isDirectory()) await verifyLinks(file);
      else if (/\.(?:html|xml|json|js|txt)$/.test(entry.name) || entry.name === '_redirects') {
        const body = await readFile(file, 'utf8');
        for (const [, slug] of body.matchAll(/(?<!images)\/games\/([a-zA-Z0-9_-]+)\//g)) {
          if (!published.has(slug)) throw Error('Unpublished game ' + slug + ' in ' + file);
        }
      }
    }
  }
  await verifyLinks(root);
}

export default function originalRelease() {
  return {
    name: 'original-release',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        if (resolve(root) === resolve('public') || resolve(root) === resolve('.'))
          throw Error('Invalid output directory');
        await filterArtwork(root);
        await checkRelease(root);
        logger.info('Verified ' + published.size + ' originals across ' + locales.length + ' locales.');
      },
    },
  };
}
