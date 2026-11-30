import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { CameraButton } from '../../design-system/CameraButton';
import { Clothespin } from '../../design-system/HangingString';
import { SortMenu } from '../../design-system/SortMenu';
import { enableDevMode, isDevMode } from '../dev/devMode';
import { GalleryView } from './GalleryView';
import { useGallery } from './GalleryState';
import './Home.css';

function EmptyState() {
  return (
    <div className="home__empty">
      <div className="home__empty-string" aria-hidden="true">
        <Clothespin empty />
      </div>
      <p>Your Polaroids will hang here</p>
    </div>
  );
}

/** Home: the hanging gallery, the Sort menu, and the camera button. */
export function Home() {
  const { polaroids, sort, setSort } = useGallery();
  const [dev, setDev] = useState(isDevMode);
  const taps = useRef({ count: 0, last: 0 });
  const empty = polaroids?.length === 0;
  const homeRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLElement>(null);

  // The bar floats over the strings; the gallery starts below its real height, which grows with text size.
  useLayoutEffect(() => {
    const bar = barRef.current;
    const home = homeRef.current;
    if (!bar || !home || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => home.style.setProperty('--bar-h', `${bar.offsetHeight}px`));
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  // Five quick taps on the title unlock the dev menu (milestones 1–6 only).
  function onTitleTap() {
    const now = Date.now();
    taps.current.count = now - taps.current.last < 600 ? taps.current.count + 1 : 1;
    taps.current.last = now;
    if (taps.current.count >= 5 && !dev) {
      enableDevMode();
      setDev(true);
    }
  }

  return (
    <main className="home" ref={homeRef}>
      <header className="home__bar" ref={barRef}>
        <h1 className="home__title" onClick={onTitleTap}>
          The Polaroid Fairy
        </h1>
        <div className="home__bar-actions">
          {dev ? (
            <Link className="home__dev" to="/dev">
              Dev
            </Link>
          ) : null}
          {/* SPEC-GAP: the Filter button arrives with filters (milestone 3), Settings with sync (milestone 6). */}
          {polaroids && polaroids.length > 0 ? <SortMenu value={sort} onChange={setSort} /> : null}
        </div>
      </header>

      {empty ? <EmptyState /> : null}
      {polaroids && polaroids.length > 0 ? <GalleryView polaroids={polaroids} /> : null}

      <div className="home__camera">
        <CameraButton pulse={empty} />
      </div>
    </main>
  );
}
