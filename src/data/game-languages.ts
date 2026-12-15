import ui from './tideport-ui.json';
import type { Locale } from './tideport';

export function gameLanguages(raw: readonly string[] = []) {
  return [
    ...new Set(
      raw
        .map((code) => (code === 'English' ? 'en' : code))
        .filter((code): code is Locale => Object.hasOwn(ui, code)),
    ),
  ];
}

export const languageLabel: Record<Locale, string> = {
  en: 'Game language',
  zh: '游戏内语言',
  ja: 'ゲーム内の言語',
  es: 'Idioma del juego',
  'pt-BR': 'Idioma do jogo',
  fr: 'Langue du jeu',
  de: 'Spielsprache',
  ko: '게임 언어',
  ru: 'Язык игры',
  ar: 'لغة اللعبة',
  hi: 'खेल की भाषा',
  he: 'שפת המשחק',
};
