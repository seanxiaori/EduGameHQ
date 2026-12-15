// AdSense publisher and existing display units. Keep Google sign-in and GA independent.
export const publisher = 'ca-pub-6509438403900392';
export const displayAds = {
  home: '6219019448',
  listing: '3312192068',
  guide: '2088202749',
  'game-start': '1922752061',
  'game-end': '6873625561',
} as const;

export const adLabels = {
  en: 'Advertisement',
  zh: '广告',
  ja: '広告',
  ko: '광고',
  es: 'Publicidad',
  fr: 'Publicité',
  de: 'Werbung',
  'pt-BR': 'Publicidade',
  ru: 'Реклама',
  hi: 'विज्ञापन',
  ar: 'إعلان',
  he: 'פרסומת',
} as const;
