import { gameLanguages } from './game-languages';
import games from './published-games';
import { profiles } from './learning-profiles.js';
import { topics, groupNames } from './finder';
import type { learning } from './learning';

const byTopic = new Map(topics.map((t) => [t.id, t]));
const courses = new Map<string, { group: string; topic: string; mode: string }>();
function add(slug: string, topic: string, mode: string) {
  const data = byTopic.get(topic);
  if (courses.has(slug) || (topic && !data) || (mode && !/^(\d|10)$/.test(mode)))
    throw Error('Invalid learning tags: ' + slug);
  courses.set(slug, { group: data ? String(data.groupId) : '', topic, mode });
}
for (const p of profiles) add(p.slug, p.topic, String(p.mode));
export const tagsForGame = (slug: string) => courses.get(slug);
const tags = games.map((g) => courses.get(g.slug));
export const counts = {
  group: groupNames.map((_, i) => tags.filter((t) => t?.group === String(i)).length),
  topic: Object.fromEntries(topics.map((t) => [t.id, tags.filter((g) => g?.topic === t.id).length])),
  mode: Array.from({ length: 11 }, (_, i) => tags.filter((t) => t?.mode === String(i)).length),
};
export function gameIndex(t: ReturnType<typeof learning>) {
  const bySlug = new Map(games.map((game) => [game.slug, game]));
  return t.cards.map((card) => {
    const game = bySlug.get(card.slug)!;
    const group = t.groups[card.group];
    const mode = t.play[card.mode];
    return {
      title: card.title,
      path: card.url,
      destination: card.destination,
      image: card.small || card.image,
      age: card.ages,
      skill: card.skill,
      detail: [group, card.topicName, mode].join(' · '),
      text: card.keywords,
      group: String(card.group),
      topic: card.topic,
      mode: String(card.mode),
      stages: card.stages,
      min: card.min!,
      max: card.max!,
      languages: gameLanguages(game.uiLanguages),
    };
  });
}
export type IndexGame = ReturnType<typeof gameIndex>[number];
