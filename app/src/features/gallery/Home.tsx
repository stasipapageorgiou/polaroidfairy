import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { PolaroidFrame } from '../../design-system/PolaroidFrame';
import { usePolaroids } from '../../hooks/usePolaroids';
import { useThumbUrl } from '../../hooks/useThumbUrl';
import { sortDate } from '../../services/storage/dates';
import { polaroidLabel } from '../../services/storage/label';
import type { Polaroid } from '../../services/storage/model';
import { enableDevMode, isDevMode } from '../dev/devMode';
import './Home.css';

function Thumb({ polaroid }: { polaroid: Polaroid }) {
  const src = useThumbUrl(polaroid.id);
  return (
    <li className="home__item">
      <PolaroidFrame src={src} label={polaroidLabel(polaroid)} />
    </li>
  );
}

/**
 * Milestone 1 placeholder: a plain grid so the sample data can be checked on the phone.
 * The hanging gallery replaces it in milestone 2.
 */
export function Home() {
  const list = usePolaroids();
  const [dev, setDev] = useState(isDevMode);
  const taps = useRef({ count: 0, last: 0 });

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
  const sorted = list
    ?.slice()
    .sort((a, b) => sortDate(b) - sortDate(a) || b.addedAt.getTime() - a.addedAt.getTime());

  return (
    <main className="home">
      <header className="home__bar">
        <h1 className="home__title" onClick={onTitleTap}>
          The Polaroid Fairy
        </h1>
        {dev ? (
          <Link className="home__dev" to="/dev">
            Dev menu
          </Link>
        ) : null}
      </header>

      {sorted && sorted.length === 0 ? (
        <div className="home__empty">
          <PolaroidFrame width="min(60vw, 14rem)" />
          <p>Your Polaroids will hang here</p>
        </div>
      ) : null}

      {sorted && sorted.length > 0 ? (
        <ul className="home__grid" aria-label="Your Polaroids">
          {sorted.map((p) => (
            <Thumb key={p.id} polaroid={p} />
          ))}
        </ul>
      ) : null}
    </main>
  );
}
