import { rememberGame } from '../utils/recent-games';

const card = document.querySelector('[data-game-player]');
const frame = card?.querySelector('iframe') as HTMLIFrameElement | null;
const gameSlug = card?.getAttribute('data-game-slug');
const tracksProgress = card?.hasAttribute('data-game-progress');
const gameContext = {
  game_slug: gameSlug,
  game_category: card?.getAttribute('data-game-category'),
  embed_host: card?.getAttribute('data-embed-host'),
};
let playIntentRecorded = false;

if (gameSlug) window.gtag?.('event', 'game_page_view', gameContext);

function recordPlayIntent(method: 'touch_play' | 'frame_focus' | 'fullscreen') {
  if (!gameSlug || !frame || playIntentRecorded) return;
  playIntentRecorded = true;
  if (!tracksProgress) rememberGame(gameSlug);
  window.gtag?.('event', 'game_play_intent', {
    ...gameContext,
    play_method: method,
  });
}

if (frame) {
  // Cross-origin games can expose frame focus without exposing in-game input.
  frame.addEventListener('focus', () => {
    if (!frame.inert) recordPlayIntent('frame_focus');
  });
  window.addEventListener('blur', () => {
    setTimeout(() => {
      if (document.visibilityState === 'visible' && document.activeElement === frame && !frame.inert) {
        recordPlayIntent('frame_focus');
      }
    }, 0);
  });
}

if (frame && gameSlug && tracksProgress) {
  const gameOrigin = new URL(frame.dataset.src || frame.src, location.href).origin;
  const reported = new Set<string>();
  let startRecorded = false;
  window.addEventListener('message', (event) => {
    if (event.origin !== gameOrigin || event.source !== frame.contentWindow) return;
    const data = event.data;
    if (data?.source !== 'edugamehq-progress' || data.gameSlug !== gameSlug) return;
    if (data.type !== 'level_start' && data.type !== 'level_complete') return;
    if (!Number.isInteger(data.level) || data.level < 1 || data.level > 100) return;

    const key = `${data.type}:${data.level}`;
    if (reported.has(key)) return;
    reported.add(key);

    if (data.type === 'level_start' && !startRecorded) {
      startRecorded = true;
      rememberGame(gameSlug);
    }
    window.gtag?.('event', data.type === 'level_start' ? 'game_level_start' : 'game_level_complete', {
      ...gameContext,
      level_number: data.level,
    });
  });
}

card
  ?.querySelector('[data-fullscreen-player]')
  ?.addEventListener('click', () => recordPlayIntent('fullscreen'));

const nextLink = document.querySelector('[data-next-game]');
nextLink?.addEventListener('click', () => {
  window.gtag?.('event', 'game_next_click', {
    ...gameContext,
    next_game_slug: nextLink.getAttribute('data-next-game'),
  });
});
