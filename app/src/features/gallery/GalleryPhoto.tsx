import { useRef, type CSSProperties } from 'react';
import { Link, useViewTransitionState } from 'react-router';
import { Clothespin } from '../../design-system/HangingString';
import { PolaroidFrame } from '../../design-system/PolaroidFrame';
import { useImageUrl } from '../../hooks/useImageUrl';
import { useInView } from '../../hooks/useInView';
import { hangPose } from '../../services/storage/hang';
import { polaroidLabel } from '../../services/storage/label';
import type { Polaroid } from '../../services/storage/model';

/** One photo hanging from its clothespin. Its thumbnail loads only when it comes near the screen. */
export function GalleryPhoto({ polaroid, yearHeading }: { polaroid: Polaroid; yearHeading?: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const near = useInView(ref);
  const src = useImageUrl(polaroid.id, 'thumb', near);
  const { drop, tiltDeg } = hangPose(polaroid.hangOffset);
  const to = `/p/${polaroid.id}`;
  const transitioning = useViewTransitionState(to);

  const slotStyle = { '--drop': drop.toFixed(3), '--tilt': `${tiltDeg.toFixed(2)}deg` } as CSSProperties;

  return (
    <div className="gallery__slot" style={slotStyle}>
      {yearHeading != null ? <h2 className="visually-hidden">{yearHeading}</h2> : null}
      <Link
        ref={ref}
        to={to}
        viewTransition
        className="gallery__photo"
        aria-label={polaroidLabel(polaroid)}
        data-id={polaroid.id}
        style={transitioning ? { viewTransitionName: 'polaroid' } : undefined}
      >
        <Clothespin />
        <PolaroidFrame src={src} />
      </Link>
    </div>
  );
}
