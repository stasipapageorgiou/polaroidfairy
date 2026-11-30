import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { contrastRatio, over, parseHex } from './contrast';

const SRC = join(__dirname, '..');
const theme = readFileSync(join(__dirname, 'theme.css'), 'utf8');

function token(name: string): string {
  const m = new RegExp(`--${name}:\\s*([^;]+);`).exec(theme);
  if (!m) throw new Error(`Missing token --${name}`);
  return m[1]!.trim();
}

describe('theme.css tokens', () => {
  it('has every color token from the spec with its exact value', () => {
    expect(token('color-bg')).toBe('#151826');
    expect(token('color-bg-raised')).toBe('#1e2234');
    expect(token('color-frame')).toBe('#f4f1ea');
    expect(token('color-text-primary')).toBe('#f5f2eb');
    expect(token('color-text-secondary')).toBe('#a9aec2');
    expect(token('color-text-on-frame')).toBe('#2b2b2b');
    expect(token('color-accent')).toBe('#f3c969');
    expect(token('color-string')).toBe('rgb(217 212 199 / 0.7)');
    expect(token('color-error')).toBe('#ff8a80');
    expect(token('color-success')).toBe('#9be3b0');
  });

  it('has the spec radii, margins, and frame proportions', () => {
    expect(token('radius-card')).toBe('16px');
    expect(token('radius-control')).toBe('12px');
    expect(token('radius-round')).toBe('999px');
    expect(token('radius-frame')).toBe('3px');
    expect(token('screen-margin')).toBe('24px');
    expect(token('touch-target')).toBe('44px');
    expect(token('frame-ratio')).toBe('88 / 107');
    expect(token('frame-image-share')).toBe('89.8%');
    expect(token('frame-side-share')).toBe('5.1%');
    expect(token('frame-top-share')).toBe('6.8%');
    expect(token('frame-bottom-share')).toBe('25%');
    expect(token('frame-shadow')).toBe('0 6px 16px rgb(0 0 0 / 0.35)');
  });

  it('keeps the handwritten font at 15 px or larger', () => {
    expect(token('text-hand-min')).toBe('15px');
    expect(token('text-hand')).toContain('var(--text-hand-min)');
  });
});

describe('contrast (WCAG 2.2 AA)', () => {
  const bg = parseHex(token('color-bg'));
  const raised = parseHex(token('color-bg-raised'));
  const text = [
    ['text-primary on bg', token('color-text-primary'), bg],
    ['text-primary on bg-raised', token('color-text-primary'), raised],
    ['text-secondary on bg', token('color-text-secondary'), bg],
    ['text-secondary on bg-raised', token('color-text-secondary'), raised],
    ['error on bg', token('color-error'), bg],
    ['error on bg-raised', token('color-error'), raised],
    ['success on bg', token('color-success'), bg],
    ['accent on bg', token('color-accent'), bg],
    ['text-on-frame on frame', token('color-text-on-frame'), parseHex(token('color-frame'))],
    ['text-on-accent on accent', token('color-text-on-accent'), parseHex(token('color-accent'))],
  ] as const;

  it.each(text)('%s is at least 4.5:1', (_name, fg, back) => {
    expect(contrastRatio(parseHex(fg), back)).toBeGreaterThanOrEqual(4.5);
  });

  it('strings are at least 3:1 against the background (non-text)', () => {
    const string = over({ r: 217, g: 212, b: 199 }, 0.7, bg);
    expect(contrastRatio(string, bg)).toBeGreaterThanOrEqual(3);
  });
});

describe('no hard-coded colors outside theme.css', () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
  const files = Object.fromEntries(
    walk(SRC)
      .filter((p) => /\.(ts|tsx|css)$/.test(p))
      .filter((p) => !p.endsWith('theme.css') && !/\.test\./.test(p) && !p.includes('/services/sample/'))
      .map((p) => [p.slice(SRC.length), readFileSync(p, 'utf8')]),
  );

  it.each(Object.entries(files))('%s has no hex, rgb, or hsl color literals', (_path, source) => {
    expect(source).not.toMatch(/#[0-9a-f]{3,8}\b(?![\w-])|\brgba?\(|\bhsla?\(/i);
  });
});
