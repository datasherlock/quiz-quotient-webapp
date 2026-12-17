import React from 'react';
import { clsx } from 'clsx';

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** Required: the accessible name. Also shown as the tooltip unless `title` is given. */
  'aria-label': string;
  /** Visible box in pixels with a mouse. */
  size?: 24 | 28 | 32;
  /**
   * How the 44px tap area is provided on touch devices.
   * `grow` (default): the button itself becomes 44×44.
   * `overlay`: the button keeps its visible size and an invisible area extends around it.
   *            Use this in dense rows, and keep neighbouring controls at least 8px away.
   */
  touch?: 'grow' | 'overlay';
  /** Show a hairline border and surface fill (the "⋯" row button). */
  bordered?: boolean;
}

const SIZE_CLASS: Record<NonNullable<IconButtonProps['size']>, string> = {
  24: 'h-6 w-6',
  28: 'h-7 w-7',
  32: 'h-8 w-8',
};

/**
 * An icon-only button. The tap area is at least 28px with a mouse and 44px on touch devices.
 */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { size = 28, touch = 'grow', bordered = false, className, children, type = 'button', title, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      title={title ?? rest['aria-label']}
      className={clsx(
        'relative inline-flex shrink-0 items-center justify-center rounded-control text-fg-2 select-none',
        'transition-colors duration-120 ease-standard fine:hover:bg-hover fine:hover:text-fg active:bg-hover',
        'disabled:pointer-events-none disabled:opacity-50',
        SIZE_CLASS[size],
        bordered && 'border border-line bg-surface',
        // Invisible hit area: never smaller than 28px; 44px on touch when the box itself does not grow.
        "before:absolute before:left-1/2 before:top-1/2 before:h-7 before:min-h-full before:w-7 before:min-w-full before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']",
        // A 44px box draws its focus ring inside itself, so the ring is not clipped at the window edge.
        touch === 'grow'
          ? 'coarse:h-11 coarse:w-11 coarse:focus-visible:-outline-offset-2'
          : 'coarse:before:h-11 coarse:before:w-11',
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
