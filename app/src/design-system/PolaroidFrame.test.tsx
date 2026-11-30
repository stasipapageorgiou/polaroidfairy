import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PolaroidFrame } from './PolaroidFrame';

describe('PolaroidFrame', () => {
  it('shows a scan as is, read by VoiceOver with its label', () => {
    const { container } = render(<PolaroidFrame src="blob:scan" label="Polaroid, July 14, 2024, summer vacay" caption="summer vacay" />);
    expect(screen.getByRole('img', { name: 'Polaroid, July 14, 2024, summer vacay' })).toBeTruthy();
    expect(container.querySelector('img.pf__scan')?.getAttribute('src')).toBe('blob:scan');
    // Her handwriting is on the scan, so no typed caption is printed over it.
    expect(container.querySelector('.pf__caption')).toBeNull();
  });

  it('draws an empty cream frame with a caption when there is no scan', () => {
    const { container } = render(<PolaroidFrame caption="Your Polaroids will hang here" />);
    expect(container.querySelector('.pf')?.getAttribute('data-state')).toBe('drawn');
    expect(container.querySelector('.pf__caption')?.textContent).toBe('Your Polaroids will hang here');
  });

  it('is hidden from VoiceOver when it has no label', () => {
    const { container } = render(<PolaroidFrame />);
    expect(container.querySelector('.pf__card')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('sizes by width only', () => {
    const { container } = render(<PolaroidFrame width="12rem" />);
    expect((container.querySelector('.pf') as HTMLElement).style.getPropertyValue('--pf-width')).toBe('12rem');
  });
});
