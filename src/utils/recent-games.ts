const historyKey = 'gamePlayHistory';
const legacyHistoryKey = 'gameHistory';

interface HistoryEntry {
  slug?: string;
  timestamp?: string | number;
  lastPlayed?: string | number;
}

function readStorage(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function readHistoryMap(history: unknown): Record<string, HistoryEntry> {
  if (history && typeof history === 'object' && !Array.isArray(history)) {
    return history as Record<string, HistoryEntry>;
  }
  return {};
}

function timestampOf(entry?: HistoryEntry): number {
  const timestamp = entry?.timestamp ?? entry?.lastPlayed;
  if (typeof timestamp === 'number') return Number.isFinite(timestamp) ? timestamp : 0;
  if (!timestamp) return 0;
  const numeric = Number(timestamp);
  return Number.isFinite(numeric) ? numeric : Date.parse(timestamp) || 0;
}

export function recentGameSlugs(): string[] {
  const history = readStorage(historyKey);
  const legacyHistory = readStorage(legacyHistoryKey);
  const games = new Map<string, number>();

  for (const source of [history, legacyHistory]) {
    if (Array.isArray(source)) {
      for (const entry of source) {
        const slug = typeof entry === 'string' ? entry : entry?.slug;
        if (typeof slug === 'string') {
          const timestamp = typeof entry === 'string' ? 0 : timestampOf(entry);
          games.set(slug, Math.max(games.get(slug) ?? 0, timestamp));
        }
      }
      continue;
    }
    for (const [slug, entry] of Object.entries(readHistoryMap(source))) {
      games.set(slug, Math.max(games.get(slug) ?? 0, timestampOf(entry)));
    }
  }

  return [...games].sort((a, b) => b[1] - a[1]).map(([slug]) => slug);
}

export function rememberGame(slug: string): void {
  const history = readHistoryMap(readStorage(historyKey));
  const now = new Date();
  try {
    localStorage.setItem(historyKey, JSON.stringify({
      ...history,
      [slug]: {
        timestamp: now.toISOString(),
        date: now.toDateString(),
        time: now.toTimeString().split(' ')[0],
      },
    }));
  } catch {
    // Play still works when the browser blocks local storage.
  }
}

export function clearRecentGames(): void {
  try {
    localStorage.removeItem(historyKey);
    localStorage.removeItem(legacyHistoryKey);
  } catch {
    // History may be unavailable in this browser.
  }
}
