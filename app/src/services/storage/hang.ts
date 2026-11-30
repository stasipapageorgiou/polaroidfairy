/** How a Polaroid hangs on its string, from its stored hangOffset. Plain TypeScript. */

export const MAX_TILT_DEG = 4;

function fract(x: number): number {
  return x - Math.floor(x);
}

export interface HangPose {
  /** How far down its slot the photo hangs, 0–1. */
  drop: number;
  /** Tilt in degrees, −4 to +4. */
  tiltDeg: number;
}

/**
 * The same hangOffset always gives the same pose, so the layout never reshuffles.
 * Drop and tilt come from different mixes of the seed so they don't move together.
 */
export function hangPose(hangOffset: number): HangPose {
  const seed = Math.min(Math.max(hangOffset, 0), 1);
  const drop = fract(Math.sin(seed * 12.9898 + 4.1414) * 43758.5453);
  const tiltUnit = fract(Math.sin(seed * 78.233 + 1.7) * 24634.6345);
  return { drop, tiltDeg: (tiltUnit * 2 - 1) * MAX_TILT_DEG };
}
