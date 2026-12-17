import { useEffect, useState } from 'react';

interface Presence {
  /** Keep the element in the tree while this is true. */
  mounted: boolean;
  /** True during the exit animation, after `open` turned false. */
  closing: boolean;
}

/**
 * Keeps an overlay mounted for `exitMs` after it closes so that it can animate out.
 */
export function usePresence(open: boolean, exitMs = 120): Presence {
  const [lingering, setLingering] = useState(open);

  useEffect(() => {
    if (open) {
      setLingering(true);
      return undefined;
    }
    const timer = window.setTimeout(() => setLingering(false), exitMs);
    return () => window.clearTimeout(timer);
  }, [open, exitMs]);

  return { mounted: open || lingering, closing: !open && lingering };
}
