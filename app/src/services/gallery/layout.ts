/** How sorted photos hang: 3 per string, top to bottom, strings left to right. Plain TypeScript. */

export const PHOTOS_PER_STRING = 3;

/** Splits the sorted list into strings of up to 3. */
export function toStrings<T>(sorted: readonly T[], perString = PHOTOS_PER_STRING): T[][] {
  const strings: T[][] = [];
  for (let i = 0; i < sorted.length; i += perString) strings.push(sorted.slice(i, i + perString));
  return strings;
}

/**
 * Ids of the photos that start a new year in the current order, so a hidden heading
 * can go before each one (VoiceOver's rotor jumps by year).
 */
export function yearStarts<T extends { id: string; year: number }>(sorted: readonly T[]): Map<string, number> {
  const starts = new Map<string, number>();
  let last: number | undefined;
  for (const p of sorted) {
    if (p.year !== last) starts.set(p.id, p.year);
    last = p.year;
  }
  return starts;
}
