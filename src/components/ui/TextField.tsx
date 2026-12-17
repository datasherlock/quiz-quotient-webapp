import React, { useId } from 'react';
import { clsx } from 'clsx';

export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Visible label above the field. If omitted, pass `aria-label`. */
  label?: string;
  /** Helper text under the field. */
  hint?: string;
  /** Error text under the field; also marks the field invalid. */
  error?: string;
  /** Content inside the field before the text (an icon). */
  leading?: React.ReactNode;
  /** Content inside the field after the text (a clear button, a key hint). */
  trailing?: React.ReactNode;
  /** `canvas` gives the grey fill used by the search field in the top bar. */
  tone?: 'surface' | 'canvas';
  /** Classes for the bordered box. */
  fieldClassName?: string;
}

/**
 * A single-line text field. Text is 14px with a mouse and 16px on touch devices,
 * so that iOS does not zoom the page when the field takes focus.
 */
export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, leading, trailing, tone = 'surface', className, fieldClassName, id, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const noteId = `${inputId}-note`;
  const note = error ?? hint;

  return (
    <div className={clsx('flex min-w-0 flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={inputId} className="text-13 text-fg-3">
          {label}
        </label>
      ) : null}
      <div
        className={clsx(
          'flex h-8 items-center gap-2 rounded-control border px-2.5 coarse:h-11',
          'transition-colors duration-120 ease-standard',
          // The focus ring hugs the border so it is never clipped at the edge of the window.
          'focus-within:outline focus-within:outline-2 focus-within:outline-offset-0 focus-within:outline-focus',
          tone === 'canvas' ? 'bg-canvas' : 'bg-surface',
          error ? 'border-danger' : 'border-line',
          fieldClassName
        )}
      >
        {leading ? <span className="flex shrink-0 items-center text-fg-3">{leading}</span> : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-14 text-fg outline-none placeholder:text-fg-3 coarse:h-11 coarse:text-16"
          {...rest}
        />
        {trailing ? <span className="flex shrink-0 items-center">{trailing}</span> : null}
      </div>
      {note ? (
        <p id={noteId} className={clsx('text-12', error ? 'text-danger' : 'text-fg-3')}>
          {note}
        </p>
      ) : null}
    </div>
  );
});
