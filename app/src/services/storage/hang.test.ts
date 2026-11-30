import { describe, expect, it } from 'vitest';
import { hangPose, MAX_TILT_DEG } from './hang';

describe('hangPose', () => {
  it('gives the same pose for the same seed every time', () => {
    expect(hangPose(0.3141)).toEqual(hangPose(0.3141));
  });

  it('keeps tilt within ±4° and drop within 0–1 for many seeds', () => {
    for (let i = 0; i <= 1000; i++) {
      const { drop, tiltDeg } = hangPose(i / 1000);
      expect(drop).toBeGreaterThanOrEqual(0);
      expect(drop).toBeLessThan(1);
      expect(Math.abs(tiltDeg)).toBeLessThanOrEqual(MAX_TILT_DEG);
    }
  });

  it('spreads tilts across both directions', () => {
    const tilts = Array.from({ length: 200 }, (_, i) => hangPose(i / 200).tiltDeg);
    expect(tilts.some((t) => t < -2)).toBe(true);
    expect(tilts.some((t) => t > 2)).toBe(true);
  });
});
