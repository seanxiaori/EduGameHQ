import type { learning } from './learning';
import { tagsForGame } from './game-index';

type Card = ReturnType<typeof learning>['cards'][number];

// Use one ranking for the side and bottom shelves so the two sets never repeat.
export function suggestions(cards: Card[], slug: string, min: number, max: number) {
  const tags = tagsForGame(slug);
  const score = (g: Card) =>
    Number(g.topic === tags?.topic) * 5 +
    Number(String(g.group) === tags?.group) * 3 +
    Number(g.min! <= max && g.max! >= min) * 2 -
    Number(g.fallback);
  const ranked = cards.filter((g) => g.slug !== slug).sort((a, b) => score(b) - score(a));
  return { rail: ranked.slice(0, 4), more: ranked.slice(4, 9) };
}
