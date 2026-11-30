/** What VoiceOver reads for a Polaroid (SPEC.md › Accessibility). */
import { formatEnteredDate } from './dates';
import { COLOR_FAMILIES, type Polaroid } from './model';

/** "Polaroid, July 14, 2024, summer vacay, colors: blue, pink" */
export function polaroidLabel(p: Pick<Polaroid, 'year' | 'month' | 'day' | 'caption' | 'colorFamilies'>): string {
  const parts = ['Polaroid', formatEnteredDate(p)];
  if (p.caption) parts.push(p.caption);
  const colors = COLOR_FAMILIES.filter((f) => p.colorFamilies.has(f));
  if (colors.length) parts.push(`colors: ${colors.join(', ')}`);
  return parts.join(', ');
}
