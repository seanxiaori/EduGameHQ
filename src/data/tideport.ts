import games from './games.json';
import ui from './tideport-ui.json';

export const game = games.find(entry => entry.slug === 'tideport-locks')!;
export type Locale = keyof typeof ui;
export const locales = Object.keys(ui) as Locale[];
export const content = Object.fromEntries(locales.map(lang => {
  const home = lang === 'en' ? '/' : '/' + lang.toLowerCase() + '/';
  const path = home + 'games/' + game.slug + '/';
  const entry = (game.localized as any)[lang];
  const url = game.iframeUrl + '?lang=' + lang;
  const pageTitle = entry.title + ' – ' + ui[lang].topic + ' | EduGameHQ';
  return [lang, {
    ...ui[lang], title: entry.title, description: entry.description,
    instructions: entry.gameGuide.howToPlay[0], question: entry.gameGuide.tips[0],
    home, path, url, pageTitle, lang, dir: ['ar','he'].includes(lang) ? 'rtl' : 'ltr',
    canonical: 'https://www.edugamehq.com' + path,
    snippet: `<iframe src="${url}" title="${pageTitle}" width="100%" height="820" style="border:0" loading="lazy" allowfullscreen></iframe>`
  }];
})) as Record<Locale, Record<string, string>>;
