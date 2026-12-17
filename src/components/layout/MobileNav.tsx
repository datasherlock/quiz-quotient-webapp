import React from 'react';
import { clsx } from 'clsx';
import { AppRoute } from '../../types/quiz';

interface MobileNavProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const ITEMS: { id: AppRoute; label: string }[] = [
  { id: 'play', label: 'Play' },
  { id: 'archive', label: 'Archive' },
  { id: 'about', label: 'About' },
];

export const MobileNav: React.FC<MobileNavProps> = ({ route, onNavigate }) => (
  <nav
    aria-label="Mobile navigation"
    className="tablet:hidden fixed inset-x-0 bottom-0 z-30 grid h-[calc(3.5rem+env(safe-area-inset-bottom,0px))] grid-cols-3 border-t border-line bg-surface pb-safe"
  >
    {ITEMS.map((item) => {
      const active = route === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onNavigate(item.id)}
          aria-current={active ? 'page' : undefined}
          className={clsx(
            'flex min-h-11 items-center justify-center text-13 select-none',
            'transition-colors duration-120 ease-standard',
            active ? 'font-semibold text-fg' : 'font-medium text-fg-3'
          )}
        >
          {item.label}
        </button>
      );
    })}
  </nav>
);
