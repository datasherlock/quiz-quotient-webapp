import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { AlertIcon } from './icons';
import { Kbd } from './Kbd';

export type ToastDismissReason = 'timeout' | 'action' | 'replaced' | 'dismissed';

export interface ToastOptions {
  message: string;
  /** Label of the single action, for example "Undo" or "Retry". */
  actionLabel?: string;
  onAction?: () => void;
  /** Keyboard hint beside the action (shown with a mouse only), for example "⌘Z". */
  actionHint?: string;
  /** `error` is announced immediately and shows an alert mark. */
  tone?: 'default' | 'error';
  /** How long it stays. Defaults to 6000ms. The clock pauses while it is hovered or focused. */
  durationMs?: number;
  /**
   * Called exactly once when the toast goes away, with the reason. Use it to commit work
   * that was held back while Undo was on offer (anything except `action` means "not undone").
   */
  onDismiss?: (reason: ToastDismissReason) => void;
}

export interface ToastApi {
  /** Shows a toast, replacing the current one. Returns its id. */
  showToast: (options: ToastOptions) => number;
  /** Dismisses the current toast, or only the one with this id. */
  dismissToast: (id?: number) => void;
}

interface ActiveToast extends ToastOptions {
  id: number;
}

const DEFAULT_DURATION_MS = 6000;
const EXIT_MS = 120;

const ToastContext = createContext<ToastApi | undefined>(undefined);

/**
 * One toast at a time: bottom centre on desktop, above the bottom tab bar when that bar is shown.
 * While a toast is visible, <html> carries `data-toast="1"` so other fixed controls can move.
 */
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const [leaving, setLeaving] = useState<ActiveToast | null>(null);
  const currentRef = useRef<ActiveToast | null>(null);
  const nextId = useRef(1);
  const timer = useRef<number | null>(null);
  const deadline = useRef(0);
  const remaining = useRef(0);

  const stopTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const finish = useCallback(
    (reason: ToastDismissReason, id?: number) => {
      const current = currentRef.current;
      if (!current || (id !== undefined && current.id !== id)) return;
      stopTimer();
      currentRef.current = null;
      setToast(null);
      setLeaving(reason === 'replaced' ? null : current);
      current.onDismiss?.(reason);
    },
    [stopTimer]
  );

  const startTimer = useCallback(
    (ms: number) => {
      stopTimer();
      remaining.current = ms;
      deadline.current = Date.now() + ms;
      const id = currentRef.current?.id;
      timer.current = window.setTimeout(() => finish('timeout', id), ms);
    },
    [finish, stopTimer]
  );

  const showToast = useCallback(
    (options: ToastOptions): number => {
      // An onDismiss handler may itself show a toast; replace that one too (bounded).
      for (let pass = 0; pass < 3 && currentRef.current; pass += 1) finish('replaced');
      const next: ActiveToast = { ...options, id: nextId.current++ };
      currentRef.current = next;
      setLeaving(null);
      setToast(next);
      startTimer(options.durationMs ?? DEFAULT_DURATION_MS);
      return next.id;
    },
    [finish, startTimer]
  );

  const dismissToast = useCallback((id?: number) => finish('dismissed', id), [finish]);

  const pause = useCallback(() => {
    if (timer.current === null) return;
    remaining.current = Math.max(0, deadline.current - Date.now());
    stopTimer();
  }, [stopTimer]);

  const resume = useCallback(() => {
    if (!currentRef.current || timer.current !== null) return;
    startTimer(Math.max(1000, remaining.current));
  }, [startTimer]);

  // Remove the outgoing toast once its exit animation has played.
  useEffect(() => {
    if (!leaving) return undefined;
    const handle = window.setTimeout(() => setLeaving(null), EXIT_MS);
    return () => window.clearTimeout(handle);
  }, [leaving]);

  useEffect(() => {
    const root = document.documentElement;
    if (toast) root.dataset.toast = '1';
    else delete root.dataset.toast;
  }, [toast]);

  useEffect(() => stopTimer, [stopTimer]);

  const api = useMemo<ToastApi>(() => ({ showToast, dismissToast }), [showToast, dismissToast]);
  const shown = toast ?? leaving;
  const isLeaving = !toast && Boolean(leaving);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(68px+env(safe-area-inset-bottom,0px))] z-[80] flex justify-center px-3 lg:bottom-12"
      >
        {shown ? (
          <div
            key={shown.id}
            role={shown.tone === 'error' ? 'alert' : undefined}
            onPointerEnter={pause}
            onPointerLeave={resume}
            onFocus={pause}
            onBlur={resume}
            className={clsx(
              // A minimum height, not a fixed one: a long message wraps to a second line.
              'flex min-h-11 max-w-full items-center gap-3 rounded-surface bg-ink pl-3.5 pr-2 text-13 text-on-ink shadow-menu',
              'max-tablet:min-h-12 max-tablet:w-full max-tablet:justify-between',
              isLeaving ? 'animate-fade-out' : 'pointer-events-auto animate-toast-in'
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              {shown.tone === 'error' ? <AlertIcon size={16} className="shrink-0" /> : null}
              {/* One line when it fits; otherwise two. Clamped at two as a last resort. */}
              <span className="line-clamp-2 min-w-0 break-words py-1 tablet:max-w-[460px]">{shown.message}</span>
            </span>
            {shown.actionLabel ? (
              <span className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = shown.id;
                    shown.onAction?.();
                    finish('action', id);
                  }}
                  className="h-8 min-w-11 whitespace-nowrap rounded-control px-2 font-medium underline underline-offset-[3px] coarse:h-11"
                >
                  {shown.actionLabel}
                </button>
                {shown.actionHint ? (
                  <Kbd tone="on-ink" className="mr-1.5 coarse:hidden">
                    {shown.actionHint}
                  </Kbd>
                ) : null}
              </span>
            ) : (
              <span className="w-1.5" />
            )}
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return context;
}
