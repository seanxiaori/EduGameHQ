export const DESKTOP_PUZZLES_PATH = '/desktop-puzzle-games/';

export const desktopPuzzleSlugs = ['13-steps-to-escape', 'gravity-forge'] as const;

export function isDesktopPuzzle(slug: string): boolean {
  return desktopPuzzleSlugs.some((candidate) => candidate === slug);
}
