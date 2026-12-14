const privatePageNames = new Set(['search', 'favorites', 'recently-played', '404', '404.html']);

export function isEnglishOnlyGamePage(pathname) {
  return /^\/(?:[a-z]{2}\/)?games\/(?:onoff|spectral-horn|tidal-trace)\/?$/.test(pathname);
}

export function isExcludedFromSearch(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return false;
  if (parts[0] === 'redesign-preview' || parts[0] === 'access' || parts.at(-1) === 'family') return true;
  if (parts.length === 3 && isEnglishOnlyGamePage(pathname)) return true;

  return privatePageNames.has(parts[0]) ||
    (parts.length === 2 && /^[a-z]{2}$/.test(parts[0]) && privatePageNames.has(parts[1]));
}
