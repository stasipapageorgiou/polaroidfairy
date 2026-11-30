/** Sorting (SPEC.md › Sorting). Plain TypeScript. */
import { sortDate } from '../storage/dates';
import type { Polaroid } from '../storage/model';

export type SortOption = 'newest' | 'oldest' | 'added';

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'added', label: 'Recently added' },
];

export const DEFAULT_SORT: SortOption = 'newest';

type Sortable = Pick<Polaroid, 'year' | 'month' | 'day' | 'addedAt'>;

const added = (p: Sortable) => p.addedAt.getTime();

/** Returns a new array in the chosen order. */
export function sortPolaroids<T extends Sortable>(list: readonly T[], option: SortOption): T[] {
  const out = list.slice();
  switch (option) {
    case 'newest':
      return out.sort((a, b) => sortDate(b) - sortDate(a) || added(b) - added(a));
    case 'oldest':
      return out.sort((a, b) => sortDate(a) - sortDate(b) || added(a) - added(b));
    case 'added':
      return out.sort((a, b) => added(b) - added(a));
  }
}
