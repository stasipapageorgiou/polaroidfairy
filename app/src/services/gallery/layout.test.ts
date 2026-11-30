import { describe, expect, it } from 'vitest';
import { toStrings, yearStarts } from './layout';
import { neighbors } from './neighbors';

describe('toStrings', () => {
  it('hangs 3 photos per string, the last string holding what is left', () => {
    expect(toStrings([1, 2, 3, 4, 5, 6, 7])).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(toStrings([])).toEqual([]);
  });
});

describe('yearStarts', () => {
  it('marks the first photo of each year in the current order', () => {
    const sorted = [
      { id: 'a', year: 2025 },
      { id: 'b', year: 2025 },
      { id: 'c', year: 2024 },
      { id: 'd', year: 2019 },
    ];
    expect([...yearStarts(sorted)]).toEqual([
      ['a', 2025],
      ['c', 2024],
      ['d', 2019],
    ]);
  });
});

describe('neighbors', () => {
  it('finds the photos before and after', () => {
    expect(neighbors(['a', 'b', 'c'], 'b')).toEqual({ prev: 'a', next: 'c' });
    expect(neighbors(['a', 'b', 'c'], 'a')).toEqual({ next: 'b' });
    expect(neighbors(['a', 'b', 'c'], 'c')).toEqual({ prev: 'b' });
    expect(neighbors(['a'], 'z')).toEqual({});
  });
});
