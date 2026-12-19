import { originalSlugs } from './original-slugs';
import games from './published-games';
import ui from './tideport-ui.json';

export type Locale = keyof typeof ui;
export const locales = Object.keys(ui) as Locale[];
export const originals = originalSlugs.map((slug) => games.find((entry) => entry.slug === slug)!);

export const embedHeights = new Map([
  ['birdwatching-binoculars', 820],
  ['weather-wardrobe', 850],
  ['firefly-drum-crew', 880],
  ['attic-shadows', 900],
  ['command-garden', 900],
  ['cargo-check-crew', 900],
  ['town-radio', 600],
  ['hanzi-sign-workshop', 600],
  ['island-mail-routes', 692],
  ['shot-arcs', 940],
  ['island-hops', 760],
  ['valley-mail-bridge', 960],
  ['tideport-locks', 820],
  ['mirror-harbor', 830],
  ['cloud-jam', 830],
  ['seed-voyage', 760],
  ['star-shell-abacus', 760],
  ['squirrel-winter-stash', 720],
  ['lost-and-found-desk', 820],
  ['color-garden', 800],
]);

export function embedCode(slug: string, lang: Locale, title: string) {
  const height = embedHeights.get(slug);
  if (!height || !locales.includes(lang)) throw new Error('Invalid embed target');
  const suffix = slug === 'cloud-jam' ? 'r7-player.html?embed=1&lang=' : slug === 'cargo-check-crew' ? 'r15-player.html?lang=' : slug === 'mirror-harbor' ? 'r5-player.html?lang=' : '?lang=';
  const src = 'https://games.edugamehq.com/games/' + slug + '/' + suffix + lang;
  const label = title
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  if (slug === 'shot-arcs') {
    return `<iframe src="${src}" title="${label}" width="100%" height="${height}" style="border:0;display:block" referrerpolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe>`;
  }
  return `<iframe src="${src}" title="${label}" width="100%" height="${height}" style="border:0" loading="lazy" referrerpolicy="no-referrer" allowfullscreen></iframe>`;
}

export function details(game: (typeof originals)[number]) {
  const mirror = game.slug === 'mirror-harbor';
  const direct = mirror ||
    game.slug === 'cloud-jam' ||
    game.slug === 'island-mail-routes' ||
    game.slug === 'hanzi-sign-workshop' ||
    game.slug === 'town-radio' ||
    game.slug === 'cargo-check-crew' ||
    game.slug === 'command-garden' ||
    game.slug === 'attic-shadows' ||
    game.slug === 'firefly-drum-crew' ||
    game.slug === 'weather-wardrobe' ||
    game.slug === 'birdwatching-binoculars' ||
    game.slug === 'shot-arcs' ||
    game.slug === 'island-hops' ||
    game.slug === 'valley-mail-bridge' ||
    game.slug === 'seed-voyage' ||
    game.slug === 'star-shell-abacus' ||
    game.slug === 'squirrel-winter-stash' ||
    game.slug === 'lost-and-found-desk' ||
    game.slug === 'color-garden';
  return Object.fromEntries(
    locales.map((lang) => {
      const home = lang === 'en' ? '/' : '/' + lang.toLowerCase() + '/';
      const path = home + 'games/' + game.slug + '/';
      const entry = (game.localized as any)[lang];
      // 顶层入口始终传页面语言。已验证的游戏语言单独来自目录，不能由入口推断。
      const supported = game.uiLanguages?.includes(lang);
      const gameLocale = direct || supported ? lang : 'en';
      const cloud = game.slug === 'cloud-jam';
      const url = game.iframeUrl + (cloud ? 'r7.html' : game.slug === 'cargo-check-crew' ? 'r15.html' : mirror ? 'r5.html' : '') + '?lang=' + gameLocale;
      const playerUrl = cloud ? game.iframeUrl + 'r7-player.html?lang=' + gameLocale : url;
      const pageTitle = entry.title + ' – ' + entry.topic + ' | EduGameHQ';
      const cover = (g: typeof game) =>
      g.slug === 'mirror-harbor' ||
        g.slug === 'cloud-jam' || g.slug === 'island-mail-routes' || g.slug === 'hanzi-sign-workshop' || g.slug === 'town-radio' || g.slug === 'cargo-check-crew' || g.slug === 'command-garden' || g.slug === 'firefly-drum-crew' || g.slug === 'birdwatching-binoculars' || g.slug === 'shot-arcs' || g.slug === 'island-hops' || g.slug === 'lost-and-found-desk' || g.slug === 'color-garden'
          ? (g.localized as any)[lang].coverPath
          : g.slug === 'attic-shadows' || g.slug === 'weather-wardrobe' || g.slug === 'valley-mail-bridge' || g.slug === 'seed-voyage' || g.slug === 'squirrel-winter-stash'
            ? g.image
            : g.slug === 'star-shell-abacus'
              ? '/images/games/' + g.slug + (lang === 'en' ? '' : '-' + lang) + '.png'
              : '/images/games/' + g.slug + (lang === 'zh' || lang === 'ja' ? '-' + lang : '') + '.jpg';
      return [
        lang,
        {
          ...ui[lang],
          title: entry.title,
          description: entry.description,
          count: entry.count,
          topic: entry.topic,
          outcome: entry.outcome,
          age: game.ageRange,
          category: entry.category ?? (game.category === 'math' ? ui[lang].math : ui[lang].puzzle),
          language: entry.language ?? ui[lang].language,
          coverAlt: entry.coverAlt ?? entry.title,
          flags: entry.flags,
          ageLabel: entry.ageLabel,
          afterAlt: entry.afterAlt,
          afterImage: entry.secondImage ?? game.secondImage,
          beforeCaption: entry.beforeCaption,
          afterCaption: entry.afterCaption,
          pair: entry.pair,
          play: entry.play ?? ui[lang].play,
          resume: entry.resume,
          languages: entry.languages,
          instructions: entry.gameGuide.howToPlay[0],
          question: entry.gameGuide.tips[0] || '',
          home,
          path,
          url,
          playerUrl,
          legacyUrl: mirror ? game.iframeUrl + 'r4.html?lang=' + (['zh','en','ja'].includes(lang) ? lang : 'en') : game.slug === 'cargo-check-crew' ? game.iframeUrl + 'index.html?lang=' + gameLocale : undefined,
          legacyLink: entry.legacyLink,
          legacyNote: entry.legacyNote,
          pageTitle,
          lang,
          gameLang: gameLocale,
          catalog: !direct && lang === 'pt-BR' ? '/' : home,
          dir: ['ar', 'he'].includes(lang) ? 'rtl' : 'ltr',
          image: cover(game),
          canonical: 'https://www.edugamehq.com' + path,
          fallback: supported ? '' : ui[lang].englishFallback,
          embedWarning: direct
            ? (entry.memoryHint ?? entry.warning ?? ui[lang].memoryNotice)
            : supported
              ? ''
              : ui[lang].englishFallback,
          snippet: embedCode(game.slug, gameLocale, pageTitle),
        },
      ];
    }),
  );
}
