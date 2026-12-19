import { playerUI } from '../data/player-ui';
import ui from '../data/tideport-ui.json';
import type { Locale } from '../data/tideport';
import { bindFavorite } from '../utils/learning-favorites';
import { rememberGame } from '../utils/recent-games';

const deck = document.querySelector<HTMLElement>('[data-game-player]')!;
const slug = deck.dataset.gameSlug!;
const intro = document.getElementById('intro')!;
const play = document.getElementById('play') as HTMLButtonElement;
const player = document.getElementById('player')!;
const frame = player.querySelector('iframe')!;
const after = document.querySelector<HTMLElement>('.after-player')!;
const btn = (selector: string) => deck.querySelector<HTMLButtonElement>(selector)!;
const refresh = btn('#restart');
const details = btn('#show-info');
const expand = btn('[data-fullscreen-player]');
const save = btn('#game-save');
const share = btn('#game-share');
const how = document.getElementById('how');
const external = deck.querySelector<HTMLAnchorElement>('#external')!;
const dialog = deck.querySelector<HTMLDialogElement>('dialog')!;
const field = dialog.querySelector('input')!;
const status = dialog.querySelector('p')!;
const native = btn('#native-share');
let language = document.documentElement.lang as Locale;
let text = playerUI(language);
const label = (el: HTMLElement, value: string) => {
  el.title = value;
  el.setAttribute('aria-label', value);
  el.querySelector('span')!.textContent = value;
};
const favoriteLabel = () =>
  label(save, save.getAttribute('aria-pressed') === 'true' ? text.saved : text.favorite);
bindFavorite(save, slug);
new MutationObserver(favoriteLabel).observe(save, { attributes: true, attributeFilter: ['aria-pressed'] });
const expanded = () => deck.classList.contains('expanded');

const trackRotationScroll = slug === 'mirror-harbor' || slug === 'island-hops' || slug === 'birdwatching-binoculars' || slug === 'color-garden' || slug === 'seed-voyage' || slug === 'weather-wardrobe' || slug === 'firefly-drum-crew' || slug === 'attic-shadows' || slug === 'command-garden' || slug === 'cargo-check-crew' || slug === 'town-radio' || slug === 'hanzi-sign-workshop' || slug === 'island-mail-routes';
if (slug === 'valley-mail-bridge' || trackRotationScroll) {
  // Rotation changes the header height. Track a fully visible deck when
  // aligned at launch or left slightly below the top by fullscreen exit.
  let width = innerWidth;
  let height = innerHeight;
  let alignedAt: number | undefined;
  let exitAt: number | undefined;
  let settling = 0;
  function playing() {
    const view = window.visualViewport;
    if (view && (view.scale !== 1 || view.offsetTop !== 0 || view.height < innerHeight - 1)) return false;
    return !document.hidden && !player.hidden && !expanded() && !document.fullscreenElement && !dialog.open;
  }

  function rememberAlignment() {
    if (settling || width !== innerWidth || height !== innerHeight) return;
    const managed = alignedAt === scrollY || exitAt === scrollY;
    alignedAt = undefined;
    if (exitAt !== scrollY) exitAt = undefined;
    if (!playing()) return;
    const box = deck.getBoundingClientRect();
    if (box.top >= -1 && box.bottom <= height + 1 && (managed || box.top <= 1)) alignedAt = scrollY;
  }

  // Both native fullscreen and the CSS fallback update this button after
  // toggling the deck. Read the position after scrollIntoView('nearest').
  new MutationObserver(() => {
    exitAt = playing() ? scrollY : undefined;
    rememberAlignment();
  }).observe(expand, { attributes: true, attributeFilter: ['aria-pressed'] });

  function settle() {
    settling = 0;
    // Ignore height-only changes such as browser chrome or a soft keyboard.
    const turned =
      (width > height) !== (innerWidth > innerHeight) && (innerWidth - width) * (innerHeight - height) < 0;
    // The visual viewport can move during rotation, before
    // resize fires. Keep the pre-turn alignment unless user input canceled it.
    if (trackRotationScroll && turned && alignedAt !== undefined) {
      if (exitAt === alignedAt) exitAt = scrollY;
      alignedAt = scrollY;
    }
    width = innerWidth;
    height = innerHeight;
    if (
      turned &&
      alignedAt === scrollY &&
      playing() &&
      (document.activeElement === frame ||
        document.activeElement === document.body ||
        (document.activeElement === expand && exitAt === scrollY))
    ) {
      const box = deck.getBoundingClientRect();
      if (box.height <= height && (box.top < -1 || box.bottom > height + 1)) {
        const delta = box.top < 0 ? Math.floor(box.top) : Math.ceil(box.bottom - height);
        window.scrollBy({ top: delta, behavior: 'instant' });
        if (exitAt === alignedAt) exitAt = scrollY;
        alignedAt = scrollY;
      }
    }
    rememberAlignment();
  }

  function yieldToUser() {
    if (settling || (trackRotationScroll && (width !== innerWidth || height !== innerHeight))) {
      alignedAt = undefined;
    }
  }
  new ResizeObserver(rememberAlignment).observe(frame);
  window.addEventListener('scroll', rememberAlignment, { passive: true });
  window.addEventListener('resize', () => {
    window.clearTimeout(settling);
    // Align the game board before the first landscape paint. A delayed
    // scroll can move Cancel away from a tap on the newly visible preview.
    if ((slug === 'mirror-harbor' || slug === 'attic-shadows' || slug === 'command-garden' || slug === 'cargo-check-crew' || slug === 'town-radio' || slug === 'hanzi-sign-workshop' || slug === 'island-mail-routes') && width <= height && innerWidth > innerHeight && playing()) {
      settle();
      return;
    }
    settling = window.setTimeout(settle, 180);
  });
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'focusin', 'fullscreenchange']) {
    document.addEventListener(event, yieldToUser, { passive: true, capture: true });
  }
}

function sync() {
  language = document.documentElement.lang as Locale;
  text = playerUI(language);
  const labels = ui[language];
  favoriteLabel();
  label(share, text.share);
  label(refresh, text.reload);
  label(details, labels.details);
  label(external, play.dataset.destination ? text.standalone : labels.external);
  label(expand, expanded() ? text.exit : labels.full);
  label(btn('#copy-link'), text.copyLink);
  label(native, text.share);
  btn('#share-close').setAttribute('aria-label', text.close);
  field.setAttribute('aria-label', text.share);
  if (frame.hasAttribute('src')) play.querySelector('span')!.textContent = text.resume;
}
sync();
new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

const remember = () => {
  if (window.self === window.top) rememberGame(slug);
};
external.addEventListener('click', remember);
document.getElementById('standalone')?.addEventListener('click', remember);
function load() {
  frame.src = frame.dataset.src!;
  frame.focus({ preventScroll: true });
}
function showGame() {
  intro.hidden = true;
  if (how) {
    how.hidden = true;
    external.hidden = false;
  }
  player.hidden = details.hidden = after.hidden = false;
  refresh.disabled = false;
  if (!frame.hasAttribute('src')) {
    remember();
    load();
    sync();
  }
  deck.scrollIntoView({ block: 'start' });
  frame.focus({ preventScroll: true });
}
play.onclick = showGame;
refresh.onclick = () => {
  if (confirm(text.confirmReload)) load();
};
function setExpanded(on: boolean) {
  deck.classList.toggle('expanded', on);
  expand.setAttribute('aria-pressed', String(on));
  expand.querySelectorAll('i').forEach((icon, index) => (icon.hidden = index !== Number(on)));
  label(expand, on ? text.exit : ui[language].full);
  if (!on) deck.scrollIntoView({ block: 'nearest' });
}
async function collapse() {
  if (document.fullscreenElement === deck) await document.exitFullscreen().catch(() => {});
  setExpanded(false);
}
document.addEventListener('fullscreenchange', () => setExpanded(document.fullscreenElement === deck));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && expanded() && !dialog.open && !document.fullscreenElement) setExpanded(false);
});
expand.onclick = async () => {
  if (expanded()) return collapse();
  if (player.hidden) showGame();
  // Mobile browsers without the Fullscreen API can still fill the viewport.
  if (document.fullscreenEnabled && deck.requestFullscreen) {
    try {
      await deck.requestFullscreen();
      return;
    } catch {}
  }
  setExpanded(true);
};
details.onclick = async () => {
  if (expanded()) await collapse();
  player.hidden = details.hidden = after.hidden = true;
  refresh.disabled = true;
  intro.hidden = false;
  if (how) {
    how.hidden = false;
    external.hidden = true;
  }
  deck.scrollIntoView({ block: 'start' });
  play.focus({ preventScroll: true });
};
share.onclick = () => {
  const title = deck.querySelector('h1')!.textContent!.trim();
  dialog.querySelector('h2')!.textContent = title;
  field.value = new URL(location.pathname, 'https://www.edugamehq.com').href;
  native.hidden = typeof navigator.share !== 'function';
  status.textContent = '';
  dialog.showModal();
  field.select();
};
field.onclick = () => field.select();
btn('#share-close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target !== dialog) return;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close();
};
btn('#copy-link').onclick = async () => {
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = text.linkCopied;
  } catch {
    field.focus();
    field.select();
    status.textContent = ui[language].manual;
  }
};
native.onclick = async () => {
  try {
    await navigator.share({ title: dialog.querySelector('h2')!.textContent!, url: field.value });
  } catch (error) {
    if ((error as Error).name !== 'AbortError') {
      field.focus();
      field.select();
      status.textContent = ui[language].manual;
    }
  }
};
