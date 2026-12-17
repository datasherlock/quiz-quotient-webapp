import React from 'react';
import { clsx } from 'clsx';
import { CheckIcon } from './icons';

export interface CheckProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Accessible name, for example `Complete "Send the report"`. */
  label: string;
  /**
   * Circle diameter. `sm`: 16px with a mouse, 22px on touch (task rows).
   * `md`: 20px with a mouse, 24px on touch (the editor header).
   */
  size?: 'sm' | 'md';
  disabled?: boolean;
  /** Extra classes for the tap area, for example `self-stretch w-[30px] coarse:w-12`. */
  className?: string;
}

const CIRCLE_CLASS: Record<NonNullable<CheckProps['size']>, string> = {
  sm: 'h-4 w-4 coarse:h-[22px] coarse:w-[22px]',
  md: 'h-5 w-5 coarse:h-6 coarse:w-6',
};

/**
 * The round "complete" control. The button is the tap area (at least 28px, 44px on touch);
 * the circle inside it is only the visible mark.
 */
export const Check = React.forwardRef<HTMLButtonElement, CheckProps>(function Check(
  { checked, onChange, label, size = 'sm', disabled = false, className },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!checked);
      }}
      className={clsx(
        'group/check inline-grid min-h-7 min-w-7 shrink-0 place-items-center rounded-control select-none',
        'coarse:min-h-11 coarse:min-w-11 disabled:pointer-events-none disabled:opacity-50',
        className
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          'grid place-items-center rounded-full border-[1.5px] transition-colors duration-120 ease-standard',
          CIRCLE_CLASS[size],
          checked
            ? 'border-ink bg-ink text-on-ink'
            : 'border-fg-3 text-transparent fine:group-hover/check:border-fg fine:group-hover/check:text-fg-3'
        )}
      >
        <CheckIcon size={size === 'sm' ? 12 : 14} className="coarse:scale-125" />
      </span>
    </button>
  );
});
