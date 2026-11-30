import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { PrimaryButton, SecondaryButton } from '../../design-system/Button';
import { ConfirmDialog } from '../../design-system/ConfirmDialog';
import { PolaroidFrame } from '../../design-system/PolaroidFrame';
import { useImageUrl } from '../../hooks/useImageUrl';
import { neighbors } from '../../services/gallery/neighbors';
import { formatEnteredDate } from '../../services/storage/dates';
import { polaroidLabel } from '../../services/storage/label';
import { useGallery } from '../gallery/GalleryState';
import { useSwipe } from './useSwipe';
import './DetailsPage.css';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Details: one Polaroid, large and straight, with its date, caption, and colors. */
export function DetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { polaroids, orderedIds, deleteWithUndo } = useGallery();
  const polaroid = polaroids?.find((p) => p.id === id);
  const thumb = useImageUrl(id, 'thumb');
  const full = useImageUrl(id, 'image');
  const [confirming, setConfirming] = useState(false);
  const index = orderedIds.indexOf(id);

  // The photo being shown, updated the moment a swipe or key moves on. The screen can lag the
  // address by a frame during a view transition, so neighbors are always worked out from this.
  const current = useRef(id);
  current.current = id;

  // Opened from Home: go back in history (keeps Home's place). Opened from a link: go to Home.
  const cameFromApp = location.key !== 'default';

  const handlers = useMemo(() => {
    const goBack = () => (cameFromApp ? navigate(-1) : navigate('/', { viewTransition: true }));
    const show = (which: 'prev' | 'next') => {
      const to = neighbors(orderedIds, current.current)[which];
      if (!to) return;
      current.current = to;
      navigate(`/p/${to}`, { replace: true, viewTransition: true });
    };
    return { onSwipeLeft: () => show('next'), onSwipeRight: () => show('prev'), onEdgeBack: goBack, goBack };
  }, [navigate, cameFromApp, orderedIds]);
  const { prev, next } = neighbors(orderedIds, id);

  const swipe = useSwipe(handlers);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handlers.onSwipeRight();
      if (e.key === 'ArrowRight') handlers.onSwipeLeft();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlers]);

  if (!polaroids) return <main className="details" />;

  if (!polaroid) {
    return (
      <main className="details details--missing">
        <h1 className="details__missing-title">This Polaroid isn't here anymore</h1>
        <PrimaryButton onClick={() => navigate('/', { replace: true })}>Go to the gallery</PrimaryButton>
      </main>
    );
  }

  async function onDelete() {
    setConfirming(false);
    await deleteWithUndo(id);
    handlers.goBack();
  }

  return (
    <main className="details">
      <header className="details__bar">
        <button type="button" className="details__back" onClick={handlers.goBack}>
          <svg viewBox="0 0 12 20" width="12" height="20" aria-hidden="true">
            <path d="M10 2L2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Gallery
        </button>
        {index >= 0 ? (
          <p className="details__count">
            {index + 1} of {orderedIds.length}
          </p>
        ) : null}
      </header>

      <div className="details__photo" {...swipe} style={{ ...swipe.style, viewTransitionName: 'polaroid' }}>
        <PolaroidFrame src={full ?? thumb} label={polaroidLabel(polaroid)} />
      </div>
      <p className="visually-hidden" aria-live="polite">
        {prev || next ? 'Swipe left or right for other Polaroids.' : ''}
      </p>

      <section className="details__info" aria-label="About this Polaroid">
        <h1 className="details__date">{formatEnteredDate(polaroid)}</h1>
        {polaroid.caption ? <p className="details__caption">{polaroid.caption}</p> : null}

        <h2 className="details__heading">Colors</h2>
        {/* SPEC-GAP: tapping a swatch filters Home in milestone 3. */}
        <ul className="details__swatches">
          {polaroid.dominantColors.map((s, i) => (
            <li key={`${s.hex}-${i}`} className="details__swatch">
              <span className="details__chip" style={{ backgroundColor: s.hex }} aria-hidden="true" />
              <span className="details__swatch-name">{capitalize(s.family)}</span>
              <span className="details__swatch-share">{Math.round(s.share * 100)}%</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="details__actions">
        {/* SPEC-GAP: Edit opens the details form, built in milestone 5. */}
        <SecondaryButton destructive onClick={() => setConfirming(true)}>
          Delete
        </SecondaryButton>
      </div>

      <ConfirmDialog
        open={confirming}
        title="Delete this Polaroid? This can't be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={onDelete}
        onCancel={() => setConfirming(false)}
      />
    </main>
  );
}
