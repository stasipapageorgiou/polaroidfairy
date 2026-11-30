import { useState, type CSSProperties } from 'react';
import './PolaroidFrame.css';

export interface PolaroidFrameProps {
  /**
   * The scan: a full 88:107 Polaroid, border and handwriting included. It is shown as is.
   * Without it, the frame draws an empty cream Polaroid (empty state, loading).
   */
  src?: string;
  /** What VoiceOver reads, such as "Polaroid, July 14, 2024, summer vacay". Omit for decorative frames. */
  label?: string;
  /** Printed in the bottom border, only on a drawn frame. A scan already shows her handwriting. */
  caption?: string;
  /** Frame width, any CSS length. Height always follows the 88:107 ratio. */
  width?: string;
  className?: string;
}

// SPEC-GAP: the spec has PolaroidFrame print captions in the bottom border, but scans already
// include her handwriting there. Decided Nov 29, 2026: show scans as is, and print a caption only
// on drawn (image-less) frames. See docs/plans/milestone-1.md.
export function PolaroidFrame({ src, label, caption, width, className }: PolaroidFrameProps) {
  const [loaded, setLoaded] = useState(false);
  const style = width ? ({ '--pf-width': width } as CSSProperties) : undefined;
  const decorative = !label;

  return (
    <div
      className={['pf', className].filter(Boolean).join(' ')}
      style={style}
      data-state={src ? (loaded ? 'scan' : 'loading') : 'drawn'}
    >
      <div
        className="pf__card"
        role={decorative ? undefined : 'img'}
        aria-label={label}
        aria-hidden={decorative ? true : undefined}
      >
        <div className="pf__window" />
        {!src && caption ? <p className="pf__caption">{caption}</p> : null}
        {src ? (
          <img
            className="pf__scan"
            src={src}
            alt=""
            decoding="async"
            loading="lazy"
            draggable={false}
            onLoad={() => setLoaded(true)}
          />
        ) : null}
      </div>
    </div>
  );
}
