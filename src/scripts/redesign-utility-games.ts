import { clearRecentGames, recentGameSlugs } from '../utils/recent-games';

interface UtilityGame {
  slug: string;
  title: string;
  category: string;
  categoryName?: string;
  image: string;
  tags: string[];
  isNew?: boolean;
  trending?: boolean;
  featured?: boolean;
}

const gameData = document.getElementById('utility-games');
const kind = gameData?.dataset.kind;
const games: UtilityGame[] = JSON.parse(gameData?.textContent ?? '[]');
const bySlug = new Map(games.map((game) => [game.slug, game]));
const grid = document.querySelector('[data-utility-grid]');
const emptyState = document.querySelector('[data-empty-state]');
const statCount = document.querySelector('[data-stat="count"]');
const statCategories = document.querySelector('[data-stat="categories"]');
const statTime = document.querySelector('[data-stat="time"]');
const clearButton = document.querySelector('[data-clear-kind]');

function readFavoriteSlugs(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem('favoriteGames') || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function tile(game: UtilityGame) {
  const link = document.createElement('a');
  link.className = 'preview-game-tile standard';
  link.href = `/games/${game.slug}/`;
  link.innerHTML = '<span class="tile-art"><img loading="lazy" /></span><span class="tile-copy"><strong></strong><small></small></span>';
  const image = link.querySelector('img') as HTMLImageElement;
  image.src = game.image;
  image.alt = `${game.title} game cover`;
  link.querySelector('strong')!.textContent = game.title;
  link.querySelector('small')!.textContent = (game.tags || []).slice(0, 2).join(' · ') || game.categoryName || game.category;

  const badge = game.isNew ? 'New' : game.trending ? 'Hot' : game.featured ? 'Pick' : null;
  if (badge) {
    const label = document.createElement('span');
    label.className = 'tile-badge';
    label.textContent = badge;
    link.querySelector('.tile-art')?.append(label);
  }
  return link;
}

function render() {
  if (!grid || !emptyState || !statCount || !statCategories) return;
  const slugs = kind === 'favorites' ? readFavoriteSlugs() : recentGameSlugs();
  const selected = [...new Set(slugs)]
    .map((slug) => bySlug.get(slug))
    .filter((game): game is UtilityGame => game !== undefined);
  if (kind === 'recent') selected.splice(24);
  grid.replaceChildren(...selected.map(tile));
  emptyState.toggleAttribute('hidden', selected.length > 0);
  statCount.textContent = String(selected.length);
  statCategories.textContent = String(new Set(selected.map((game) => game.category)).size);
  if (statTime) statTime.textContent = `${Math.max(0, Math.round(selected.length * 0.5))}h`;
}

clearButton?.addEventListener('click', () => {
  if (kind === 'favorites') {
    localStorage.setItem('favoriteGames', '[]');
    window.dispatchEvent(new CustomEvent('favoritesChanged'));
  } else {
    clearRecentGames();
  }
  render();
});

window.addEventListener('favoritesChanged', render);
window.addEventListener('storage', render);
window.addEventListener('pageshow', render);
render();
