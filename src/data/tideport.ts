import games from './games.json';
import ui from './tideport-ui.json';

export type Locale = keyof typeof ui;
export const locales = Object.keys(ui) as Locale[];
export const originals = ['tideport-locks','mirror-harbor','cloud-jam'].map(slug =>
  games.find(entry => entry.slug === slug)!);

export function details(game: typeof originals[number]) {
  return Object.fromEntries(locales.map(lang => {
    const home = lang === 'en' ? '/' : '/' + lang.toLowerCase() + '/';
    const path = home + 'games/' + game.slug + '/';
    const entry = (game.localized as any)[lang];
    const gameLocale = game.uiLanguages?.includes(lang) ? lang : 'en';
    const url = game.iframeUrl + '?lang=' + gameLocale;
    const pageTitle = entry.title + ' – ' + entry.topic + ' | EduGameHQ';
    const cover = (g:typeof game) => '/images/games/' + g.slug +
      (lang==='zh'||lang==='ja' ? '-'+lang : '')+'.jpg';
    const related = originals.filter(g => g.slug !== game.slug).map(g => ({
      path: home + 'games/' + g.slug + '/', title:(g.localized as any)[lang].title, image:cover(g)
    }));
    return [lang, {
      ...ui[lang], title: entry.title, description: entry.description,
      count:entry.count, topic:entry.topic, outcome:entry.outcome, age:game.ageRange,
      category:game.category==='math' ? ui[lang].math : ui[lang].puzzle,
      instructions: entry.gameGuide.howToPlay[0], question: entry.gameGuide.tips[0] || '',
      home, path, url, pageTitle, lang, gameLang:gameLocale, catalog: lang === 'pt-BR' ? '/' : home,
      dir: ['ar','he'].includes(lang) ? 'rtl' : 'ltr', image:cover(game), related,
      canonical: 'https://www.edugamehq.com' + path,
      snippet: game.slug === 'tideport-locks' ? `<iframe src="${url}" title="${pageTitle}" width="100%" height="820" style="border:0" loading="lazy" allowfullscreen></iframe>` : ''
    }];
  }));
}
