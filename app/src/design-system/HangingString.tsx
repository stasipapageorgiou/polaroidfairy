import type { CSSProperties } from 'react';
import { seededRandom } from '../services/random';
import './HangingString.css';

/**
 * A thin string dropping from the top edge, with small lights spaced along it.
 * Decorative: hidden from VoiceOver. Lights twinkle with a slow, random 1.5–3 s pulse.
 */
export function HangingString({ seed, lights = 9 }: { seed: number; lights?: number }) {
  const rand = seededRandom(Math.floor(seed * 1e9) + 7);
  return (
    <div className="hs" aria-hidden="true">
      <div className="hs__line" />
      {Array.from({ length: lights }, (_, i) => {
        const style = {
          '--hs-top': `${((i + 0.3 + rand() * 0.4) / lights) * 100}%`,
          '--hs-twinkle': `${1.5 + rand() * 1.5}s`,
          '--hs-delay': `${-rand() * 3}s`,
        } as CSSProperties;
        return <span key={i} className="hs__light" style={style} />;
      })}
    </div>
  );
}

/** A tiny wooden clothespin, placed at the top center of a hanging photo. Decorative. */
export function Clothespin({ empty = false }: { empty?: boolean }) {
  return <span className={empty ? 'clothespin clothespin--empty' : 'clothespin'} aria-hidden="true" />;
}
