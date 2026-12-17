import { useCallback, useSyncExternalStore } from 'react';

/** Phone layout applies below this width. Matches the `tablet` breakpoint in tailwind.config.js. */
export const PHONE_MAX_WIDTH_QUERY = '(max-width: 719.98px)';
/** Desktop top-bar navigation starts at this width. Matches Tailwind's `lg` breakpoint. */
export const DESKTOP_MIN_WIDTH_QUERY = '(min-width: 1024px)';
export const COARSE_POINTER_QUERY = '(pointer: coarse)';

export function matchesMedia(query: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(query).matches
    : false;
}

/** Subscribes to a CSS media query and re-renders when it starts or stops matching. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => undefined;
      }
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => matchesMedia(query),
    () => false
  );
}

/** True when the viewport is narrower than 720px (phone layout). */
export function useIsPhone(): boolean {
  return useMediaQuery(PHONE_MAX_WIDTH_QUERY);
}

/** True when the primary pointer is a finger (touch sizing applies at any width). */
export function useCoarsePointer(): boolean {
  return useMediaQuery(COARSE_POINTER_QUERY);
}

/** True when the desktop layout (inline header nav and footer) applies (1024px and wider). */
export function useIsDesktop(): boolean {
  return useMediaQuery(DESKTOP_MIN_WIDTH_QUERY);
}
