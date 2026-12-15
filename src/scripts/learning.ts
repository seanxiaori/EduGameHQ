import { bindFavorite, favorites } from '../utils/learning-favorites';
import { recentGameSlugs, rememberGame } from '../utils/recent-games';
import { setupFinder } from './game-finder';
const find = document.getElementById('find') as HTMLInputElement;
const cards = [...document.querySelectorAll<HTMLElement>('[data-game]')];
const spotlight = document.querySelector<HTMLElement>('.spotlight')!;
const links = document.querySelectorAll<HTMLAnchorElement>('[data-library]');
const surprise = document.getElementById('surprise') as HTMLButtonElement;
const empty = document.querySelector<HTMLElement>('.empty')!;
const origins = document.querySelector<HTMLElement>('.origins')!;
const records = cards.map(({ dataset: g }) => ({
  group: g.group!,
  topic: g.course!,
  mode: g.mode!,
  stages: g.stages!.split(','),
  min: Number(g.min),
  max: Number(g.max),
  text: g.terms!,
}));
let count = 0;
setupFinder(find, ({ matches, filtered, query, params }) => {
  spotlight.hidden = !!query;
  links.forEach((link) => (link.search = params.toString()));
  cards.forEach((c, i) => (c.hidden = !matches(records[i]!)));
  count = cards.filter((c) => !c.hidden).length;
  origins.hidden = !filtered || !count;
  origins.querySelector('b')!.textContent = String(count);
  const status = document.getElementById('matches')!;
  status.textContent = String(count);
  surprise.disabled = !count;
  empty.hidden = !!count;
});
find.form!.onsubmit = (e) => {
  e.preventDefault();
  document.getElementById('games')!.scrollIntoView();
};
surprise.onclick = () => {
  const visible = cards.filter((c) => !c.hidden);
  visible[Math.floor(Math.random() * visible.length)]?.querySelector('a')?.click();
};
type Cover = { title: string; image: string; url: string };
const originals = new Map<string, Cover>(
  cards.map((card) => [
    card.dataset.game!,
    {
      title: card.querySelector('h3')!.textContent!.trim(),
      image: card.dataset.cover!,
      url: card.dataset.destination!,
    },
  ]),
);
const template = document.querySelector<HTMLTemplateElement>('#cover')!;
function renderShelf(id: string, slugs: string[]) {
  const list = document.getElementById(id)!;
  const nodes: HTMLAnchorElement[] = [];
  for (const slug of slugs) {
    const entry = originals.get(slug);
    if (!entry) continue;
    const link = template.content.querySelector('a')!.cloneNode(true) as HTMLAnchorElement;
    link.href = entry.url;
    link.addEventListener('click', () => rememberGame(slug));
    if (id === 'recent-covers' && !nodes.length) link.id = 'resume';
    link.title = entry.title;
    link.querySelector('strong')!.textContent = entry.title;
    const img = link.querySelector('img')!;
    img.onerror = () => {
      img.onerror = null;
      img.src = '/learn/icon.webp';
      img.style.objectFit = 'contain';
    };
    img.src = entry.image;
    nodes.push(link);
    if (nodes.length === 4) break;
  }
  list.replaceChildren(...nodes);
  list.parentElement!.hidden = !nodes.length;
}
function updateShelves() {
  const recent = recentGameSlugs();
  const saved = [...new Set(favorites())].reverse();
  renderShelf('recent-covers', recent);
  renderShelf('saved-covers', saved);
}
document
  .querySelectorAll<HTMLAnchorElement>('[data-launch]')
  .forEach((link) => link.addEventListener('click', () => rememberGame(link.dataset.launch!)));
window.addEventListener('favoritesChanged', updateShelves);
function refresh() {
  updateShelves();
  const now = new Date(),
    day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  let score = '';
  try {
    const p = JSON.parse(localStorage.getItem('family.number.v1') || 'null');
    if (p?.day === day && Number.isInteger(p.step) && p.step > 0 && p.step <= 3) score = p.step + '/3';
  } catch {}
  document.getElementById('score')!.textContent = score;
  document
    .querySelectorAll('#earned img')
    .forEach((img, i) => img.classList.toggle('lit', i < Number(score[0] || 0)));
}
for (const card of cards) bindFavorite(card.querySelector('button')!, card.dataset.game!);
refresh();
window.addEventListener('pageshow', refresh);
window.addEventListener('storage', refresh);
