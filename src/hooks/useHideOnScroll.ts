import { useEffect, useRef, useState } from 'react';

const SHOW_NEAR_TOP = 4;
const HIDE_AFTER = 56;
const MIN_DELTA = 6;
/** Hiding the bar makes the scroller taller; only hide when there is clearly room left to scroll. */
const MIN_SCROLL_ROOM = 160;
const SETTLE_MS = 300;

/**
 * Hide-on-scroll for a top bar. Watches every scroller inside `rootRef`: scrolling down
 * hides, scrolling up or reaching the top shows. Returns the state and a setter so the
 * caller can force the bar back (on navigation, or when something inside it takes focus).
 */
export function useHideOnScroll(
  rootRef: React.RefObject<HTMLElement | null>,
  enabled: boolean
): [boolean, (hidden: boolean) => void] {
  const [hidden, setHidden] = useState(false);
  const hiddenRef = useRef(false);
  const settleUntil = useRef(0);

  const set = useRef((next: boolean) => {
    if (hiddenRef.current === next) return;
    hiddenRef.current = next;
    settleUntil.current = performance.now() + SETTLE_MS;
    setHidden(next);
  }).current;

  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) {
      set(false);
      return undefined;
    }
    const lastTop = new WeakMap<EventTarget, number>();

    const onScroll = (event: Event) => {
      const scroller = event.target;
      if (!(scroller instanceof HTMLElement)) return;
      const top = scroller.scrollTop;
      const delta = top - (lastTop.get(scroller) ?? 0);
      lastTop.set(scroller, top);
      // Ignore the scroll events caused by our own layout change.
      if (performance.now() < settleUntil.current) return;
      if (top <= SHOW_NEAR_TOP || delta < -MIN_DELTA) {
        set(false);
      } else if (
        delta > MIN_DELTA &&
        top > HIDE_AFTER &&
        scroller.scrollHeight - scroller.clientHeight > MIN_SCROLL_ROOM
      ) {
        set(true);
      }
    };

    root.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => root.removeEventListener('scroll', onScroll, { capture: true });
  }, [enabled, rootRef, set]);

  return [hidden, set];
}
