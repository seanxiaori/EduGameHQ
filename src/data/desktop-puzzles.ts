import type { Game } from '../types/game';

export const DESKTOP_PUZZLES_PATH = '/desktop-puzzle-games/';

export const desktopPuzzleSlugs = ['13-steps-to-escape', 'gravity-forge', 'onoff', 'spectral-horn', 'tidal-trace'] as const;

export function isDesktopPuzzle(slug: string): boolean {
  return desktopPuzzleSlugs.some((candidate) => candidate === slug);
}

export function getDesktopPuzzleGames(catalog: Game[]): Game[] {
  return desktopPuzzleSlugs.flatMap((slug) => {
    const game = catalog.find((entry) => entry.slug === slug);
    return game?.verified && game.iframeCompatible ? [game] : [];
  });
}
