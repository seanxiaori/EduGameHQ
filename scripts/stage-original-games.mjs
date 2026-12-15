// Assemble only the game host files for review. Never alter the source repo or an existing release.
import { cp, mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { profiles } from '../src/data/learning-profiles.js';

if (!process.argv[2]) throw Error('Specify a new staging directory outside both repositories.');
const source = resolve(process.env.GAME_REPO || '../EduGameHQ-Games');
const output = resolve(process.argv[2]);
const host = 'games.edugamehq.com';
const slugs = new Set(profiles.map((p) => p.slug));
if (
  (await readFile(join(source, 'CNAME'), 'utf8')).trim() !== host ||
  [source, process.cwd()].some((base) => output.startsWith(base + '/')) ||
  [...slugs].some((slug) => !/^[a-z0-9-]+$/.test(slug))
)
  throw Error('Check the host, staging location and game names.');
await mkdir(output);
await mkdir(join(output, 'games'));
for (const slug of slugs) {
  const game = join(source, 'games', slug);
  await readFile(join(game, 'index.html'));
  await cp(game, join(output, 'games', slug), {
    recursive: true,
    filter: (path) => !path.endsWith('/.DS_Store'),
  });
}
for (const file of ['CNAME', 'games/original-player.js', 'games/edugamehq-progress.js']) {
  await cp(join(source, file), join(output, file));
}
const library = 'https://www.edugamehq.com/library/';
await writeFile(
  join(output, 'index.html'),
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>EduGameHQ</title><meta http-equiv="refresh" content="0;url=${library}"><a href="${library}">EduGameHQ original games</a></html>`,
);
await writeFile(
  join(output, '404.html'),
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>EduGameHQ</title><meta name="viewport" content="width=device-width,initial-scale=1"><p>This game is unavailable.</p><a href="${library}" target="_blank" rel="noopener">Explore EduGameHQ original games</a></html>`,
);
const excluded = (await readdir(join(source, 'games'), { withFileTypes: true })).filter(
  (e) => e.isDirectory() && !slugs.has(e.name),
);
console.log(
  'Staged',
  slugs.size,
  'games. Excluded',
  excluded.length,
  'other folders. No source files changed.',
);
