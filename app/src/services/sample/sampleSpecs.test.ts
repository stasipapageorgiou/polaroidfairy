import { describe, expect, it } from 'vitest';
import { COLOR_FAMILIES, familiesFromSwatches } from '../storage/model';
import { isValidDate } from '../storage/dates';
import { sampleSpecs } from './sampleSpecs';

const NOW = new Date(2026, 10, 29);

describe('sampleSpecs', () => {
  const specs = sampleSpecs();

  it('makes 30 Polaroids, the same every time', () => {
    expect(specs).toHaveLength(30);
    expect(sampleSpecs()).toEqual(specs);
    expect(new Set(specs.map((s) => s.id)).size).toBe(30);
  });

  it('covers every year from 2019 to 2026', () => {
    expect([...new Set(specs.map((s) => s.year))].sort()).toEqual([2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
  });

  it('has year-only, month-only, and full dates, all valid', () => {
    expect(specs.filter((s) => s.month == null).length).toBeGreaterThanOrEqual(5);
    expect(specs.filter((s) => s.month != null && s.day == null).length).toBeGreaterThanOrEqual(2);
    expect(specs.filter((s) => s.day != null).length).toBeGreaterThanOrEqual(10);
    for (const s of specs) expect(isValidDate(s, NOW)).toBe(true);
  });

  it('has varied captions, with a few missing', () => {
    expect(specs.filter((s) => !s.caption).length).toBeGreaterThan(0);
    expect(new Set(specs.map((s) => s.caption).filter(Boolean)).size).toBeGreaterThan(10);
  });

  it('has 3–5 swatches per photo whose shares add up to 1', () => {
    for (const s of specs) {
      expect(s.swatches.length).toBeGreaterThanOrEqual(3);
      expect(s.swatches.length).toBeLessThanOrEqual(5);
      expect(s.swatches.reduce((a, w) => a + w.share, 0)).toBeCloseTo(1, 5);
      for (const w of s.swatches) expect(w.hex).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('uses at least 9 of the 10 color families across the set', () => {
    const used = new Set(specs.flatMap((s) => [...familiesFromSwatches(s.swatches)]));
    expect(used.size).toBeGreaterThanOrEqual(9);
    for (const f of used) expect(COLOR_FAMILIES).toContain(f);
  });
});
