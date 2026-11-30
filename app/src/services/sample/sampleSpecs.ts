/**
 * 30 sample Polaroids across 2019–2026 (SPEC.md › Working rules › sample data).
 * Plain data, no drawing, so it can be unit tested. The colors are each image's drawing palette;
 * milestone 3 replaces them with real color extraction.
 */
import type { ColorFamily, ColorSwatch } from '../storage/model';
import { seededRandom, seededUuid } from '../random';

export const SAMPLE_COUNT = 30;
export const SAMPLE_SEED = 20261129;

/** Two or three shades per family, used to draw and to label the sample images. */
export const FAMILY_SHADES: Record<ColorFamily, string[]> = {
  red: ['#c8323c', '#e0545a', '#a8262f'],
  orange: ['#ee8434', '#f5a05a', '#d96c1e'],
  yellow: ['#f2cf4a', '#f7e07c', '#e3b92a'],
  green: ['#4f9a5a', '#7cbf6a', '#2f7344'],
  teal: ['#2e9c9a', '#5cc2bd', '#1f7a7d'],
  blue: ['#3a6fc4', '#6c9be0', '#24508f'],
  purple: ['#7a4fb0', '#9c78cf', '#5b3590'],
  pink: ['#e57fa6', '#f2a7c4', '#cc5d8a'],
  brown: ['#7a5232', '#94673f', '#5e3d24'],
  neutral: ['#f2f0ec', '#8a8d96', '#2a2b30'],
};

/** Scenes she might have shot, each with the families that make it up. */
const SCENES: { kind: SceneKind; families: ColorFamily[]; captions: (string | undefined)[] }[] = [
  { kind: 'beach', families: ['blue', 'teal', 'yellow', 'neutral'], captions: ['summer vacay', 'beach day', 'Cape Cod', undefined] },
  { kind: 'sunset', families: ['orange', 'pink', 'purple', 'yellow'], captions: ['golden hour', 'sunset walk', 'last night of the trip'] },
  { kind: 'forest', families: ['green', 'brown', 'teal'], captions: ['hike!', 'camping w/ the girls', 'the big tree', undefined] },
  { kind: 'party', families: ['pink', 'purple', 'yellow', 'red'], captions: ["Mom's birthday", "Jules' 30th", 'NYE', 'the cake'] },
  { kind: 'snow', families: ['neutral', 'blue', 'teal'], captions: ['first snow', 'snow day', 'Tahoe'] },
  { kind: 'city', families: ['neutral', 'blue', 'orange', 'red'], captions: ['NYC', 'rooftop', 'late night pizza', undefined] },
  { kind: 'garden', families: ['green', 'pink', 'yellow', 'red'], captions: ['tulips', "Grandma's garden", 'farmers market'] },
  { kind: 'cozy', families: ['brown', 'orange', 'red', 'neutral'], captions: ['coffee date', 'fireplace', 'Sunday'] },
];

export type SceneKind = 'beach' | 'sunset' | 'forest' | 'party' | 'snow' | 'city' | 'garden' | 'cozy';

export interface SampleSpec {
  id: string;
  year: number;
  month?: number;
  day?: number;
  caption?: string;
  /** What she might have written on the border, such as "07.14.2024 ~summer vacay~". */
  handwriting?: string;
  scene: SceneKind;
  /** Biggest share first. Shares add up to 1. */
  swatches: ColorSwatch[];
  addedAt: Date;
  hangOffset: number;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function handwritingFor(s: { year: number; month?: number; day?: number; caption?: string }, style: number): string | undefined {
  let date: string;
  if (s.month != null && s.day != null) {
    date = style % 2 === 0 ? `${pad(s.month)}.${pad(s.day)}.${s.year}` : `${pad(s.month)}/${pad(s.day)}/${String(s.year).slice(2)}`;
  } else if (s.month != null) {
    const months = ['Jan', 'Feb', 'March', 'April', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
    date = `${months[s.month - 1]} ${s.year}`;
  } else {
    date = style % 3 === 0 ? `'${String(s.year).slice(2)}` : String(s.year);
  }
  if (!s.caption) return style % 5 === 0 ? undefined : date;
  return style % 3 === 1 ? `${date} ~${s.caption}~` : `${date} ${s.caption}`;
}

export function sampleSpecs(seed = SAMPLE_SEED, count = SAMPLE_COUNT): SampleSpec[] {
  const rand = seededRandom(seed);
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]!;
  const specs: SampleSpec[] = [];

  for (let i = 0; i < count; i++) {
    const year = 2019 + (i % 8);
    const scene = SCENES[(i * 5 + 3) % SCENES.length]!;

    // About a quarter year-only, a few month-only, the rest full dates.
    let month: number | undefined;
    let day: number | undefined;
    if (i % 4 !== 0) {
      // Keep 2026 dates before today (Nov 29, 2026).
      month = 1 + Math.floor(rand() * (year === 2026 ? 10 : 12));
      if (i % 7 !== 3) day = 1 + Math.floor(rand() * 28);
    }

    const caption = pick(scene.captions);

    // 3–5 swatches from the scene's families, shares that add up to 1.
    const n = 3 + Math.floor(rand() * Math.min(3, scene.families.length - 2));
    const families = scene.families.slice(0, n);
    const weights = families.map((_, k) => (k === 0 ? 3 : 1) * (0.6 + rand()));
    const total = weights.reduce((a, b) => a + b, 0);
    const swatches = families
      .map((family, k) => ({
        family,
        hex: pick(FAMILY_SHADES[family]),
        share: Math.round((weights[k]! / total) * 100) / 100,
      }))
      .sort((a, b) => b.share - a.share);
    const drift = 1 - swatches.reduce((a, s) => a + s.share, 0);
    swatches[0]!.share = Math.round((swatches[0]!.share + drift) * 100) / 100;

    const spec: SampleSpec = {
      id: seededUuid(rand),
      year,
      scene: scene.kind,
      swatches,
      addedAt: new Date(Date.UTC(2026, 10, 28, 20) - i * 26 * 3600 * 1000),
      hangOffset: rand(),
    };
    if (month != null) spec.month = month;
    if (day != null) spec.day = day;
    if (caption) spec.caption = caption;
    const handwriting = handwritingFor(spec, i);
    if (handwriting) spec.handwriting = handwriting;
    specs.push(spec);
  }
  return specs;
}
