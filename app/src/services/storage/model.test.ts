import { describe, expect, it } from 'vitest';
import { familiesFromSwatches, normalizeCaption } from './model';

describe('normalizeCaption', () => {
  it('trims and collapses spaces', () => {
    expect(normalizeCaption('  summer   vacay ')).toBe('summer vacay');
  });
  it('turns empty text into no caption', () => {
    expect(normalizeCaption('   ')).toBeUndefined();
    expect(normalizeCaption(undefined)).toBeUndefined();
  });
  it('caps captions at 80 characters', () => {
    expect(normalizeCaption('a'.repeat(100))).toHaveLength(80);
  });
  it('keeps her capitalization', () => {
    expect(normalizeCaption("Mom's Birthday")).toBe("Mom's Birthday");
  });
});

describe('familiesFromSwatches', () => {
  it('only counts swatches covering at least 8% of the image', () => {
    const families = familiesFromSwatches([
      { hex: '#3366cc', share: 0.5, family: 'blue' },
      { hex: '#ffffff', share: 0.08, family: 'neutral' },
      { hex: '#cc2222', share: 0.05, family: 'red' },
    ]);
    expect([...families].sort()).toEqual(['blue', 'neutral']);
  });
});
