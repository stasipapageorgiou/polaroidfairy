import { useEffect, useLayoutEffect, useRef } from 'react';
import { HangingString } from '../../design-system/HangingString';
import { reducedMotion } from '../../hooks/useReducedMotion';
import { toStrings, yearStarts } from '../../services/gallery/layout';
import type { Polaroid } from '../../services/storage/model';
import { GalleryPhoto } from './GalleryPhoto';
import './GalleryView.css';

const MAX_SWAY_DEG = 2;

/** Where the gallery was scrolled, kept for the session so coming back from Details keeps her place. */
let savedScrollLeft = 0;

/** Sets --sway on the scroller from scroll speed; photos spring back to rest when it stops. */
function useSway(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lastX = el.scrollLeft;
    let lastT = performance.now();
    let frame = 0;
    let settle: ReturnType<typeof setTimeout> | undefined;

    const onScroll = () => {
      if (reducedMotion()) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame((t) => {
        const v = (el.scrollLeft - lastX) / Math.max(t - lastT, 1); // px per ms
        lastX = el.scrollLeft;
        lastT = t;
        // Content moving left swings the bottoms of the photos to the right, like a real string.
        const sway = Math.max(-MAX_SWAY_DEG, Math.min(MAX_SWAY_DEG, v * 1.2));
        el.style.setProperty('--sway', `${sway.toFixed(2)}deg`);
      });
      clearTimeout(settle);
      settle = setTimeout(() => el.style.setProperty('--sway', '0deg'), 120);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [ref]);
}

/** The hanging gallery: strings of 3 photos, scrolled sideways with momentum and snap. */
export function GalleryView({ polaroids }: { polaroids: Polaroid[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  useSway(scroller);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollLeft = savedScrollLeft;
    const save = () => {
      savedScrollLeft = el.scrollLeft;
    };
    el.addEventListener('scroll', save, { passive: true });
    return () => el.removeEventListener('scroll', save);
  }, []);
  const strings = toStrings(polaroids);
  const starts = yearStarts(polaroids);

  return (
    <section className="gallery" aria-label="Your Polaroids">
      <div className="gallery__scroller" ref={scroller}>
        {strings.map((photos) => (
          <div className="gallery__string" key={photos[0]!.id}>
            <HangingString seed={photos[0]!.hangOffset} />
            {photos.map((p) => (
              <GalleryPhoto key={p.id} polaroid={p} yearHeading={starts.get(p.id)} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
