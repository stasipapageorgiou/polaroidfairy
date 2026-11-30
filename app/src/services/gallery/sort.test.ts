import { describe, expect, it } from 'vitest';
import { sortPolaroids } from './sort';

const p = (id: string, year: number, month: number | undefined, day: number | undefined, added: string) => ({
  id,
  year,
  ...(month != null ? { month } : {}),
  ...(day != null ? { day } : {}),
  addedAt: new Date(added),
});

const list = [
  p('jul14', 2024, 7, 14, '2026-01-05'),
  p('y2024a', 2024, undefined, undefined, '2026-01-01'),
  p('y2024b', 2024, undefined, undefined, '2026-01-09'),
  p('jan1', 2024, 1, 1, '2026-01-03'),
  p('jul', 2024, 7, undefined, '2026-01-02'),
  p('y2019', 2019, undefined, undefined, '2026-01-04'),
  p('dec2025', 2025, 12, 31, '2026-01-06'),
];
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe('sortPolaroids', () => {
  it('Newest: sortDate descending, then addedAt descending', () => {
    // Year-only 2024 photos sort as Jan 1, 2024, tied with "jan1"; addedAt breaks the tie.
    expect(ids(sortPolaroids(list, 'newest'))).toEqual(['dec2025', 'jul14', 'jul', 'y2024b', 'jan1', 'y2024a', 'y2019']);
  });

  it('Oldest: sortDate ascending, then addedAt ascending', () => {
    expect(ids(sortPolaroids(list, 'oldest'))).toEqual(['y2019', 'y2024a', 'jan1', 'y2024b', 'jul', 'jul14', 'dec2025']);
  });

  it('Recently added: addedAt descending', () => {
    expect(ids(sortPolaroids(list, 'added'))).toEqual(['y2024b', 'dec2025', 'jul14', 'y2019', 'jan1', 'jul', 'y2024a']);
  });

  it('does not change the original list', () => {
    const before = ids(list);
    sortPolaroids(list, 'oldest');
    expect(ids(list)).toEqual(before);
  });
});
