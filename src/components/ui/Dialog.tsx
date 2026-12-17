import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { useIsPhone } from '../../hooks/useMediaQuery';
import { usePresence } from '../../hooks/usePresence';
import { IconButton } from './IconButton';
import { CloseIcon } from './icons';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** Names the dialog for screen readers and is shown as its heading. */
  title: string;
  /** Keep the title for screen readers only, when the content draws its own heading. */
  hideTitle?: boolean;
  /** One line under the title. */
  description?: string;
  children?: React.ReactNode;
  /** Actions row, separated from the body by a hairline. Put the primary action last. */
  footer?: React.ReactNode;
  /** Desktop width: sm 400px, md 560px, lg 620px. */
  size?: 'sm' | 'md' | 'lg';
  /** `top` pins the dialog near the top of the window (command palette). */
  placement?: 'center' | 'top';
  /** Element to focus on open. Defaults to the first focusable element inside. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** When false, Escape, pressing outside and dragging down do not close it. */
  dismissible?: boolean;
  /** Show a close button in the header. Use it when there is no footer action that closes. */
  showClose?: boolean;
  /** Remove the default padding around `children`. */
  flush?: boolean;
  /** Extra classes for the panel. */
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<DialogProps['size']>, string> = {
  sm: 'max-w-[400px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[620px]',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

const DRAG_CLOSE_DISTANCE = 96;
const SHEET_EXIT_MS = 180;

/** Ids of open dialogs, innermost last. Only the last one handles keys and traps focus. */
const openDialogs: string[] = [];

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => element.getClientRects().length > 0
  );
}

/**
 * The one modal wrapper: a centred dialog on desktop, a bottom sheet with a drag handle
 * below 720px. It names itself from `title`, moves focus inside on open, keeps Tab and
 * Shift+Tab inside, closes on Escape, and returns focus to the trigger on close.
 */
export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  hideTitle = false,
  description,
  children,
  footer,
  size = 'md',
  placement = 'center',
  initialFocusRef,
  dismissible = true,
  showClose = false,
  flush = false,
  className,
}) => {
  const isPhone = useIsPhone();
  const { mounted, closing } = usePresence(open, isPhone ? SHEET_EXIT_MS : 120);
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dismissibleRef = useRef(dismissible);
  dismissibleRef.current = dismissible;
  const drag = useRef<{ pointerId: number; startY: number; offset: number } | null>(null);

  // Focus in on open, focus back to the trigger on close.
  useEffect(() => {
    if (!open) return undefined;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    if (panel) {
      // Clear anything a previous drag left behind (the node survives a quick close and reopen).
      panel.style.animation = '';
      panel.style.transition = '';
      panel.style.transform = '';
      const target = initialFocusRef?.current ?? focusableIn(panel)[0] ?? panel;
      target.focus({ preventScroll: true });
    }
    openDialogs.push(id);
    return () => {
      const index = openDialogs.lastIndexOf(id);
      if (index >= 0) openDialogs.splice(index, 1);
      if (trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
    };
  }, [open, id, initialFocusRef]);

  // Escape, the Tab trap and a guard that pulls stray focus back inside.
  useEffect(() => {
    if (!open) return undefined;
    const isTop = () => openDialogs[openDialogs.length - 1] === id;

    const onKeyDown = (event: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel || !isTop()) return;
      if (event.key === 'Escape') {
        if (dismissibleRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = focusableIn(panel);
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const outside = !active || !panel.contains(active);
      if (event.shiftKey && (active === first || active === panel || outside)) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && (active === last || outside)) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      const panel = panelRef.current;
      const target = event.target;
      if (!panel || !isTop() || !(target instanceof Element)) return;
      if (panel.contains(target) || target.closest('[data-floating]')) return;
      (focusableIn(panel)[0] ?? panel).focus({ preventScroll: true });
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [open, id]);

  if (!mounted) return null;

  // Phone sheet: the handle and header follow the finger; release past the threshold closes.
  const onDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isPhone || !dismissible || closing) return;
    if ((event.target as Element).closest('button, a, input, textarea, select, [role="checkbox"]')) return;
    const panel = panelRef.current;
    if (!panel) return;
    drag.current = { pointerId: event.pointerId, startY: event.clientY, offset: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
    panel.style.animation = 'none';
    panel.style.transition = 'none';
  };

  const onDragMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const panel = panelRef.current;
    if (!state || !panel || state.pointerId !== event.pointerId) return;
    state.offset = Math.max(0, event.clientY - state.startY);
    panel.style.transform = `translateY(${state.offset}px)`;
  };

  const onDragEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const panel = panelRef.current;
    if (!state || !panel || state.pointerId !== event.pointerId) return;
    drag.current = null;
    panel.style.transition = `transform ${SHEET_EXIT_MS}ms cubic-bezier(0.2, 0, 0, 1)`;
    if (event.type === 'pointerup' && state.offset > DRAG_CLOSE_DISTANCE) {
      panel.style.transform = 'translateY(100%)';
      onCloseRef.current();
    } else {
      panel.style.transform = 'translateY(0)';
    }
  };

  const dragHandlers = isPhone
    ? {
        onPointerDown: onDragStart,
        onPointerMove: onDragMove,
        onPointerUp: onDragEnd,
        onPointerCancel: onDragEnd,
      }
    : {};

  const closeButton = showClose ? (
    <IconButton aria-label="Close" onClick={onClose} className="-mr-2 -mt-1">
      <CloseIcon size={18} />
    </IconButton>
  ) : null;

  return createPortal(
    <div
      className={clsx(
        'fixed inset-0 z-[60] flex',
        isPhone ? 'items-end' : 'justify-center p-6',
        !isPhone && (placement === 'top' ? 'items-start pt-[132px]' : 'items-center'),
        closing && 'pointer-events-none animate-fade-out'
      )}
    >
      <div
        aria-hidden="true"
        className={clsx('absolute inset-0 bg-scrim', !closing && 'animate-fade-in')}
        onClick={dismissible ? onClose : undefined}
      />
      <div
        ref={panelRef}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={clsx(
          'relative flex w-full flex-col bg-surface text-fg shadow-dialog outline-none',
          isPhone
            ? ['max-h-[92dvh] rounded-t-sheet pb-safe', closing ? 'animate-sheet-out' : 'animate-sheet-in']
            : ['max-h-full rounded-surface', SIZE_CLASS[size], !closing && 'animate-dialog-in'],
          className
        )}
      >
        <div className={clsx('shrink-0', isPhone && 'touch-none')} {...dragHandlers}>
          {isPhone ? (
            <div aria-hidden="true" className="flex h-6 items-center justify-center">
              <div className="h-1 w-9 rounded-full bg-line" />
            </div>
          ) : null}
          <div
            className={clsx(
              hideTitle && !showClose
                ? 'sr-only'
                : ['flex items-start gap-3', isPhone ? 'px-5 pb-1.5 pt-1.5' : 'px-6 pb-1.5 pt-5']
            )}
          >
            <div className={clsx('min-w-0 flex-1', hideTitle && 'sr-only')}>
              <h2 id={titleId} className="text-16 font-semibold tracking-[-0.01em]">
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} className="mt-1 text-14 text-fg-2">
                  {description}
                </p>
              ) : null}
            </div>
            {hideTitle && showClose ? <span className="flex-1" /> : null}
            {closeButton}
          </div>
        </div>

        {children !== undefined && children !== null ? (
          <div className={clsx('min-h-0 flex-1 overflow-y-auto', !flush && (isPhone ? 'px-5 py-3' : 'px-6 py-3'))}>
            {children}
          </div>
        ) : null}

        {footer ? (
          <div
            className={clsx(
              'flex shrink-0 items-center justify-end gap-2 border-t border-line',
              isPhone ? 'px-5 pb-5 pt-3' : 'px-6 py-3.5',
              children === undefined || children === null ? 'mt-3' : null
            )}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
};
