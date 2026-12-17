import React from 'react';
import { clsx } from 'clsx';
import { Kbd } from './Kbd';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = ink; secondary = bordered; quiet = text only. */
  variant?: ButtonVariant;
  /** Keyboard hint shown after the label (hidden on touch devices). */
  shortcut?: string;
  /** Stretch to the width of the container. */
  block?: boolean;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-on-ink fine:hover:opacity-90 active:opacity-80',
  secondary: 'border border-line bg-surface text-fg fine:hover:bg-hover active:bg-hover',
  quiet: 'text-fg-2 fine:hover:bg-hover fine:hover:text-fg active:bg-hover',
};

/**
 * The one button. 32px tall with a mouse, 44px on touch devices.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', shortcut, block = false, className, children, type = 'button', ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control px-3 font-medium select-none',
        'h-8 text-13 coarse:h-11 coarse:px-4 coarse:text-14',
        'transition-colors duration-120 ease-standard',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASS[variant],
        block && 'w-full',
        className
      )}
      aria-keyshortcuts={shortcut}
      {...rest}
    >
      {children}
      {shortcut ? (
        // The hint is for the eye; assistive technology gets it from aria-keyshortcuts.
        <span aria-hidden="true" className="inline-flex coarse:hidden">
          <Kbd tone={variant === 'primary' ? 'on-ink' : 'default'}>{shortcut}</Kbd>
        </span>
      ) : null}
    </button>
  );
});
