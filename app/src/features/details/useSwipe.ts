import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { reducedMotion } from '../../hooks/useReducedMotion';

export interface SwipeHandlers {
  /** Finger moved left: show the next photo. */
  onSwipeLeft?: () => void;
  /** Finger moved right: show the previous photo. */
  onSwipeRight?: () => void;
  /** A swipe right that starts at the left edge: go back (home-screen apps have no back button). */
  onEdgeBack?: () => void;
}

const EDGE = 24; // px from the left edge
const DISTANCE = 60; // px
const EDGE_DISTANCE = 80; // px
const FLICK = 0.45; // px per ms

type Start = { x: number; y: number; t: number; edge: boolean; id: number };

/**
 * Horizontal swipes on an element, with the element following the finger.
 * Returns props to spread on the element, so it responds from its first render.
 * Vertical scrolling is left to the browser (touch-action: pan-y).
 */
export function useSwipe(handlers: SwipeHandlers) {
  const start = useRef<Start | null>(null);
  const horizontal = useRef<boolean | null>(null);

  const reset = (el: HTMLElement) => {
    el.style.transition = reducedMotion() ? '' : 'transform var(--duration-spring) var(--ease-spring)';
    el.style.transform = '';
    start.current = null;
    horizontal.current = null;
  };

  return {
    style: { touchAction: 'pan-y' as const },
    onPointerDown(e: ReactPointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      start.current = { x: e.clientX, y: e.clientY, t: performance.now(), edge: e.clientX < EDGE, id: e.pointerId };
      horizontal.current = null;
      e.currentTarget.style.transition = 'none';
    },
    onPointerMove(e: ReactPointerEvent<HTMLElement>) {
      const s = start.current;
      if (!s || e.pointerId !== s.id) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (horizontal.current == null && Math.hypot(dx, dy) > 8) {
        horizontal.current = Math.abs(dx) > Math.abs(dy);
        if (horizontal.current) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // The pointer may already be gone; the swipe still works without capture.
          }
        }
      }
      if (horizontal.current && !reducedMotion()) e.currentTarget.style.transform = `translateX(${dx * 0.6}px)`;
    },
    onPointerUp(e: ReactPointerEvent<HTMLElement>) {
      const s = start.current;
      if (!s || e.pointerId !== s.id) return;
      const dx = e.clientX - s.x;
      const v = Math.abs(dx) / Math.max(performance.now() - s.t, 1);
      const wasHorizontal = horizontal.current;
      reset(e.currentTarget);
      if (!wasHorizontal) return;
      if (s.edge && dx > EDGE_DISTANCE) return handlers.onEdgeBack?.();
      if (dx < -DISTANCE || (dx < -20 && v > FLICK)) return handlers.onSwipeLeft?.();
      if (dx > DISTANCE || (dx > 20 && v > FLICK)) return handlers.onSwipeRight?.();
    },
    onPointerCancel(e: ReactPointerEvent<HTMLElement>) {
      reset(e.currentTarget);
    },
  };
}
