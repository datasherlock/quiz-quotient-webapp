import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { useCoarsePointer, useIsPhone } from '../../hooks/useMediaQuery';
import { CheckIcon } from './icons';
import { Kbd } from './Kbd';

export interface MenuActionItem {
  type?: 'item';
  id: string;
  label: string;
  /** Keyboard hint shown on the right (hidden in the bottom sheet). */
  hint?: string;
  /** Destructive action: shown in the danger colour. */
  danger?: boolean;
  disabled?: boolean;
  /** When set, the item is a toggle and shows a tick while true. */
  checked?: boolean;
  /** Keep the menu open after selecting (useful for toggles). */
  keepOpen?: boolean;
  onSelect: () => void;
}

export interface MenuSeparator {
  type: 'separator';
}

export interface MenuLabel {
  type: 'label';
  label: string;
}

export type MenuEntry = MenuActionItem | MenuSeparator | MenuLabel;

export interface MenuProps {
  open: boolean;
  onClose: () => void;
  /** The trigger. The menu is positioned from its bounding box and focus returns to it. */
  anchorRef: React.RefObject<HTMLElement | null>;
  items: MenuEntry[];
  /** Accessible name of the menu. */
  'aria-label': string;
  /** Which edge of the trigger the popover lines up with. */
  align?: 'start' | 'end';
  /** Popover width in pixels. */
  width?: number;
  /** Non-interactive content above the items (for example the signed-in account). */
  header?: React.ReactNode;
}

interface Position {
  left: number;
  top: number;
}

const GAP = 6;
const VIEWPORT_MARGIN = 8;

const isAction = (entry: MenuEntry): entry is MenuActionItem =>
  entry.type === undefined || entry.type === 'item';

/**
 * State and trigger props for a Menu.
 *
 *   const menu = useMenuTrigger();
 *   <IconButton aria-label="More" {...menu.triggerProps}>…</IconButton>
 *   <Menu open={menu.open} onClose={menu.close} anchorRef={menu.anchorRef} items={…} aria-label="Task actions" />
 */
export function useMenuTrigger<T extends HTMLElement = HTMLButtonElement>() {
  const anchorRef = useRef<T>(null);
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen((value) => !value), []);
  const close = useCallback(() => setOpen(false), []);
  return {
    open,
    anchorRef,
    toggle,
    close,
    triggerProps: {
      ref: anchorRef,
      'aria-haspopup': 'menu' as const,
      'aria-expanded': open,
      onClick: toggle,
    },
  };
}

/**
 * A menu anchored to its trigger and rendered into document.body, so nothing can cover it.
 * It flips above the trigger when it would leave the viewport, and closes on outside press,
 * Escape, Tab, scroll and resize. Arrow keys, Home and End move between items.
 * Below 720px, or with a touch pointer, it becomes a bottom action sheet with 48px rows.
 */
export const Menu: React.FC<MenuProps> = ({
  open,
  onClose,
  anchorRef,
  items,
  align = 'end',
  width = 236,
  header,
  ...rest
}) => {
  const isPhone = useIsPhone();
  const isCoarse = useCoarsePointer();
  const sheet = isPhone || isCoarse;
  const panelRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const close = useCallback(
    (returnFocus: boolean) => {
      onCloseRef.current();
      if (returnFocus) anchorRef.current?.focus({ preventScroll: true });
    },
    [anchorRef]
  );

  const getItems = useCallback(
    (): HTMLElement[] =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]:not([disabled])') ?? []
      ),
    []
  );

  // Place the popover from the trigger's box before the first paint.
  useLayoutEffect(() => {
    if (!open || sheet) {
      setPosition(null);
      return;
    }
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const box = anchor.getBoundingClientRect();
    const panelHeight = panel.offsetHeight;
    const panelWidth = panel.offsetWidth;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let top = box.bottom + GAP;
    if (top + panelHeight > viewportHeight - VIEWPORT_MARGIN) {
      const above = box.top - GAP - panelHeight;
      top = above >= VIEWPORT_MARGIN ? above : Math.max(VIEWPORT_MARGIN, viewportHeight - VIEWPORT_MARGIN - panelHeight);
    }
    let left = align === 'end' ? box.right - panelWidth : box.left;
    left = Math.min(Math.max(VIEWPORT_MARGIN, left), Math.max(VIEWPORT_MARGIN, viewportWidth - VIEWPORT_MARGIN - panelWidth));
    setPosition({ left, top });
  }, [open, sheet, align, anchorRef, items.length, width]);

  // Move focus to the first item once the menu is visible (a hidden element cannot take focus).
  const visible = open && (sheet || position !== null);
  useEffect(() => {
    if (!visible) return;
    getItems()[0]?.focus({ preventScroll: true });
  }, [visible, getItems]);

  // Keys, and closing on outside press, scroll and resize.
  useEffect(() => {
    if (!open) return undefined;
    // Capture phase on document: the menu owns these keys while it is open, wherever focus is.
    const onKeyDown = (event: KeyboardEvent) => {
      const list = getItems();
      const index = list.indexOf(document.activeElement as HTMLElement);
      const focusAt = (next: number) => {
        event.preventDefault();
        event.stopPropagation();
        if (list.length > 0) list[(next + list.length) % list.length].focus({ preventScroll: true });
      };
      switch (event.key) {
        case 'ArrowDown':
          focusAt(index + 1);
          break;
        case 'ArrowUp':
          focusAt(index <= 0 ? list.length - 1 : index - 1);
          break;
        case 'Home':
          focusAt(0);
          break;
        case 'End':
          focusAt(list.length - 1);
          break;
        case 'Escape':
        case 'Tab':
          event.preventDefault();
          event.stopPropagation();
          close(true);
          break;
        default:
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      close(false);
    };
    const onScroll = (event: Event) => {
      if (sheet) return;
      const target = event.target as Node | null;
      if (target && panelRef.current?.contains(target)) return;
      close(false);
    };
    const onResize = () => close(false);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open, sheet, close, anchorRef, getItems]);

  if (!open) return null;

  const select = (item: MenuActionItem) => {
    if (item.disabled) return;
    if (!item.keepOpen) close(true);
    item.onSelect();
  };

  const body = (
    <>
      {header ? <div className={clsx('text-fg-2', sheet ? 'px-3 pb-2 pt-1 text-14' : 'px-2 pb-1.5 pt-1 text-13')}>{header}</div> : null}
      {header ? <div role="separator" className={clsx('h-px bg-line', sheet ? '-mx-2 mb-2' : '-mx-1.5 mb-1.5')} /> : null}
      {items.map((entry, index) => {
        if (entry.type === 'separator') {
          return <div key={`separator-${index}`} role="separator" className={clsx('h-px bg-line', sheet ? '-mx-2 my-2' : '-mx-1.5 my-1.5')} />;
        }
        if (entry.type === 'label') {
          return (
            <div key={`label-${index}`} role="presentation" className={clsx('text-fg-3', sheet ? 'px-3 pb-0.5 pt-2 text-13' : 'px-2 pb-0.5 pt-1.5 text-12')}>
              {entry.label}
            </div>
          );
        }
        if (!isAction(entry)) return null;
        const isToggle = entry.checked !== undefined;
        return (
          <button
            key={entry.id}
            type="button"
            role={isToggle ? 'menuitemcheckbox' : 'menuitem'}
            aria-checked={isToggle ? entry.checked : undefined}
            data-menu-item=""
            tabIndex={-1}
            disabled={entry.disabled}
            onClick={() => select(entry)}
            className={clsx(
              'flex w-full items-center justify-between gap-3 rounded-control text-left select-none',
              'transition-colors duration-120 ease-standard fine:hover:bg-hover focus-visible:bg-hover focus-visible:-outline-offset-2 active:bg-hover',
              'disabled:pointer-events-none disabled:opacity-50',
              sheet ? 'min-h-12 px-3 text-16' : 'h-8 px-2 text-13',
              entry.danger ? 'text-danger' : 'text-fg'
            )}
          >
            <span className="min-w-0 truncate">{entry.label}</span>
            {isToggle ? (
              <span className="flex h-4 w-4 shrink-0 items-center justify-center text-fg">
                {entry.checked ? <CheckIcon size={sheet ? 18 : 16} /> : null}
              </span>
            ) : entry.hint && !sheet ? (
              <Kbd>{entry.hint}</Kbd>
            ) : null}
          </button>
        );
      })}
    </>
  );

  if (sheet) {
    return createPortal(
      <div className="fixed inset-0 z-[70]" data-floating="menu">
        <div className="absolute inset-0 animate-fade-in bg-scrim" aria-hidden="true" />
        <div
          ref={panelRef}
          role="menu"
          aria-label={rest['aria-label']}
          className="absolute inset-x-0 bottom-0 mx-auto max-h-[85dvh] max-w-[560px] animate-sheet-in overflow-y-auto rounded-t-sheet bg-surface px-2 pb-[max(20px,env(safe-area-inset-bottom,0px))] pt-2 shadow-dialog"
        >
          <div aria-hidden="true" className="mx-auto mb-2 h-1 w-9 rounded-full bg-line" />
          {body}
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div
      ref={panelRef}
      role="menu"
      aria-label={rest['aria-label']}
      data-floating="menu"
      style={{
        width,
        left: position?.left ?? 0,
        top: position?.top ?? 0,
        visibility: position ? 'visible' : 'hidden',
      }}
      className="fixed z-[70] max-h-[calc(100dvh-16px)] animate-menu-in overflow-y-auto rounded-surface bg-surface p-1.5 shadow-menu"
    >
      {body}
    </div>,
    document.body
  );
};
