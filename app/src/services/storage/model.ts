/** The Polaroid data model (SPEC.md › Data model). Plain TypeScript, no React. */

export const COLOR_FAMILIES = [
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'purple',
  'pink',
  'brown',
  'neutral',
] as const;

export type ColorFamily = (typeof COLOR_FAMILIES)[number];

export interface ColorSwatch {
  /** "#rrggbb" */
  hex: string;
  /** Share of the image area, 0–1. */
  share: number;
  family: ColorFamily;
}

export type MetadataSource = 'handwriting' | 'edited' | 'manual';

/** Lives only on the phone and is never uploaded. */
export type SyncState = 'synced' | 'pending' | 'failed';

export interface Polaroid {
  id: string;
  /** Repo path photos/<id>.jpg */
  imageFile: string;
  /** Repo path thumbs/<id>.jpg */
  thumbFile: string;
  year: number;
  month?: number;
  day?: number;
  caption?: string;
  rawHandwriting?: string;
  metadataSource: MetadataSource;
  dominantColors: ColorSwatch[];
  colorFamilies: Set<ColorFamily>;
  addedAt: Date;
  /** Random seed 0–1 for hanging height and tilt, stored so the layout never reshuffles. */
  hangOffset: number;
  updatedAt: Date;
  syncState: SyncState;
}

export const FIRST_YEAR = 1972;
export const CAPTION_MAX = 80;

/** Full image and thumbnail sizes, 88:107. */
export const IMAGE_SIZE = { width: 1200, height: 1459 } as const;
export const THUMB_SIZE = { width: 400, height: 486 } as const;
export const JPEG_QUALITY = 0.85;

export function imagePath(id: string): string {
  return `photos/${id}.jpg`;
}

export function thumbPath(id: string): string {
  return `thumbs/${id}.jpg`;
}

/** Trim, collapse spaces, and cap at 80 characters. Empty becomes undefined. */
export function normalizeCaption(caption: string | undefined): string | undefined {
  if (caption == null) return undefined;
  const clean = caption.replace(/\s+/g, ' ').trim();
  if (!clean) return undefined;
  return Array.from(clean).slice(0, CAPTION_MAX).join('').trimEnd();
}

/** Families of swatches that cover at least 8% of the image (SPEC.md › Extracting colors). */
export function familiesFromSwatches(swatches: ColorSwatch[]): Set<ColorFamily> {
  return new Set(swatches.filter((s) => s.share >= 0.08).map((s) => s.family));
}
