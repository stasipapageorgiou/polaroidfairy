import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';

function subscribe(cb: () => void) {
  const mq = window.matchMedia(query);
  mq.addEventListener('change', cb);
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    mq.removeEventListener('change', cb);
    mo.disconnect();
  };
}

/** True when the iPhone's Reduce Motion is on (or the dev components page simulates it). */
export function reducedMotion(): boolean {
  return window.matchMedia(query).matches || document.documentElement.dataset.motion === 'reduce';
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, reducedMotion, () => false);
}
