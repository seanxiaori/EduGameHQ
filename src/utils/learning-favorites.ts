const key = 'favoriteGames';
export function favorites(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
export function bindFavorite(button: HTMLButtonElement, slug: string) {
  const refresh = () => button.setAttribute('aria-pressed', String(favorites().includes(slug)));
  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', refresh);
  window.addEventListener('favoritesChanged', refresh);
  button.onclick = () => {
    const saved = new Set(favorites());
    if (saved.has(slug)) saved.delete(slug);
    else saved.add(slug);
    try {
      localStorage.setItem(key, JSON.stringify([...saved]));
      window.dispatchEvent(new Event('favoritesChanged'));
    } catch {
      const label = button.querySelector('span') || button;
      label.textContent = document.documentElement.lang === 'zh' ? '无法存储' : 'Storage unavailable';
      button.style.width = 'auto';
    }
  };
}
