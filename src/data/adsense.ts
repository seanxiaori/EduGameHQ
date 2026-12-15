// AdSense publisher and existing display units. Keep Google sign-in and GA independent.
export const publisher = 'ca-pub-6509438403900392';
export const displayAds = {
  home: { id: '6219019448', format: 'horizontal' },
  sidebar: { id: '1922752061', format: 'rectangle' },
  listing: { id: '3312192068', format: 'horizontal' },
  guide: { id: '2088202749', format: 'rectangle' },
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
