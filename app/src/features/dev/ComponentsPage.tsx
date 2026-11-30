import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PolaroidFrame } from '../../design-system/PolaroidFrame';
import './dev.css';

/** Dev-only gallery of components, at normal size, at 200% text, and with reduced motion. */
export function ComponentsPage() {
  const [textScale, setTextScale] = useState<100 | 200>(100);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = textScale === 200 ? '200%' : '';
    if (reduceMotion) root.dataset.motion = 'reduce';
    else delete root.dataset.motion;
    return () => {
      root.style.fontSize = '';
      delete root.dataset.motion;
    };
  }, [textScale, reduceMotion]);

  return (
    <main className="dev">
      <header className="dev__header">
        <Link className="dev__back" to="/dev">
          Back to dev menu
        </Link>
        <h1>Components</h1>
      </header>

      <fieldset className="dev__toggles">
        <legend>Preview</legend>
        <label>
          <input type="checkbox" checked={textScale === 200} onChange={(e) => setTextScale(e.target.checked ? 200 : 100)} />
          200% text size
        </label>
        <label>
          <input type="checkbox" checked={reduceMotion} onChange={(e) => setReduceMotion(e.target.checked)} />
          Reduce motion
        </label>
      </fieldset>

      <section aria-labelledby="pf-heading">
        <h2 id="pf-heading">PolaroidFrame</h2>
        <p className="dev__note">Every Polaroid uses this one frame at 88:107. Scans show as is; drawn frames print the caption.</p>
        <div className="dev__row">
          <figure className="dev__specimen">
            <PolaroidFrame width="10rem" caption="summer vacay" label="Drawn frame with caption" />
            <figcaption>Drawn, with caption</figcaption>
          </figure>
          <figure className="dev__specimen">
            <PolaroidFrame width="10rem" />
            <figcaption>Drawn, empty</figcaption>
          </figure>
          <figure className="dev__specimen">
            <PolaroidFrame width="6rem" caption="a very long caption that runs past the border" label="Small drawn frame" />
            <figcaption>Small, long caption</figcaption>
          </figure>
        </div>
      </section>
    </main>
  );
}
