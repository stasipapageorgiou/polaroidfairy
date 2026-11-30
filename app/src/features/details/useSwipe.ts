import { useEffect, type RefObject } from 'react';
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

/**
 * Horizontal swipes on an element, with the element following the finger.
 * Vertical scrolling is left to the browser (touch-action: pan-y).
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, handlers: SwipeHandlers) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.touchAction = 'pan-y';
    let start: { x: number; y: number; t: number; edge: boolean; id: number } | null = null;
    let horizontal: boolean | null = null;

    const reset = () => {
      el.style.transition = reducedMotion() ? '' : 'transform var(--duration-spring) var(--ease-spring)';
      el.style.transform = '';
      start = null;
      horizontal = null;
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY, t: performance.now(), edge: e.clientX < EDGE, id: e.pointerId };
      horizontal = null;
      el.style.transition = 'none';
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (horizontal == null && Math.hypot(dx, dy) > 8) {
        horizontal = Math.abs(dx) > Math.abs(dy);
        if (horizontal) el.setPointerCapture(e.pointerId);
      }
      if (horizontal && !reducedMotion()) el.style.transform = `translateX(${dx * 0.6}px)`;
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const v = Math.abs(dx) / Math.max(performance.now() - start.t, 1);
      const wasHorizontal = horizontal;
      const fromEdge = start.edge;
      reset();
      if (!wasHorizontal) return;
      if (fromEdge && dx > EDGE_DISTANCE) return handlers.onEdgeBack?.();
      if (dx < -DISTANCE || (dx < -20 && v > FLICK)) return handlers.onSwipeLeft?.();
      if (dx > DISTANCE || (dx > 20 && v > FLICK)) return handlers.onSwipeRight?.();
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', reset);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', reset);
    };
  }, [ref, handlers]);
}
