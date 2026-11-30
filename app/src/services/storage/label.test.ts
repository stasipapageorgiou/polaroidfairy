import { describe, expect, it } from 'vitest';
import { polaroidLabel } from './label';

describe('polaroidLabel', () => {
  it('reads like the spec example', () => {
    expect(
      polaroidLabel({ year: 2024, month: 7, day: 14, caption: 'summer vacay', colorFamilies: new Set(['pink', 'blue'] as const) }),
    ).toBe('Polaroid, July 14, 2024, summer vacay, colors: blue, pink');
  });
  it('leaves out what is missing', () => {
    expect(polaroidLabel({ year: 2021, colorFamilies: new Set() })).toBe('Polaroid, 2021');
  });
});
