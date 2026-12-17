import React from 'react';
import { clsx } from 'clsx';

export interface KbdProps {
  children: React.ReactNode;
  /** Use `on-ink` inside a primary button or a toast. */
  tone?: 'default' | 'on-ink';
  className?: string;
}

/** A keyboard key hint, for example ⌘K. */
export const Kbd: React.FC<KbdProps> = ({ children, tone = 'default', className }) => (
  <kbd
    className={clsx(
      'inline-block min-w-[18px] rounded-control border px-1 text-center font-sans text-12 font-normal not-italic',
      tone === 'on-ink'
        ? 'border-[color-mix(in_srgb,var(--on-ink)_30%,transparent)] text-[color-mix(in_srgb,var(--on-ink)_75%,transparent)]'
        : 'border-line bg-surface text-fg-3',
      className
    )}
  >
    {children}
  </kbd>
);
