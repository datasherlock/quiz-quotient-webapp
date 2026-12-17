import { useCallback, useEffect, useState } from 'react';
import { AppRoute } from '../types/quiz';

function basePrefix(): string {
  const raw = import.meta.env.BASE_URL || '/';
  return raw === '/' ? '' : raw.replace(/\/$/, '');
}

function parsePathname(pathname: string): AppRoute {
  const prefix = basePrefix();
  const rel = prefix && pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname;
  const clean = rel.replace(/\/+$/, '') || '/';
  if (clean === '/archive') return 'archive';
  if (clean === '/about') return 'about';
  return 'play';
}

export function routeToPath(route: AppRoute): string {
  const prefix = basePrefix();
  if (route === 'play') return prefix ? `${prefix}/` : '/';
  return `${prefix}/${route}`;
}

export function isEmbedDailyMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('embed') === 'daily';
}

export function useRoute(): [AppRoute, (next: AppRoute) => void] {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window === 'undefined' ? 'play' : parsePathname(window.location.pathname)
  );

  useEffect(() => {
    const onPop = () => setRoute(parsePathname(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const target = routeToPath(next);
    if (window.location.pathname !== target) {
      window.history.pushState(null, '', target);
    }
    window.scrollTo({ top: 0 });
  }, []);

  return [route, navigate];
}
