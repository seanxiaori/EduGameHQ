import { profiles } from '../data/learning-profiles.js';
const privatePageNames = new Set(['search', 'favorites', 'recently-played', '404', '404.html']);

export function isEnglishOnlyGamePage(pathname) {
  return /^\/(?:(?:[a-z]{2}|pt-br)\/)?games\/tidal-trace\/?$/.test(pathname);
}

export function isExcludedFromSearch(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return false;
  if (parts.at(-1).endsWith('-games') && !/^(math|science|puzzle|art|memory|new|best)-games$/.test(parts.at(-1))) return true;
  if (
    parts[0] === 'redesign-preview' ||
    parts[0] === 'access' ||
    ['family', 'library'].includes(parts.at(-1))
  )
    return true;
  if (parts.length === 3 && isEnglishOnlyGamePage(pathname)) return true;
  if (parts[0] === 'pt-br' && parts[1] === 'games' && !profiles.some((p) => p.slug === parts[2])) return true;

  return (
    privatePageNames.has(parts[0]) ||
    (parts.length === 2 && /^(?:[a-z]{2}|pt-br)$/.test(parts[0]) && privatePageNames.has(parts[1]))
  );
}
