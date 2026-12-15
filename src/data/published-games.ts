// Source records stay intact until release approval. Only reviewed originals can be published.
import records from './games.json';
import { profiles } from './learning-profiles.js';

const reviewed = new Set(profiles.map((p) => p.slug));
const games = records.filter((game) => game.source === 'EduGameHQ Original');
if (
  games.length !== profiles.length ||
  reviewed.size !== profiles.length ||
  new Set(games.map((g) => g.slug)).size !== games.length ||
  games.some(
    (g) => !reviewed.has(g.slug) || g.iframeUrl !== 'https://games.edugamehq.com/games/' + g.slug + '/',
  )
) {
  throw Error(
    'Every published game must have one original record, a learning profile and a first-party game URL.',
  );
}
export default games;
