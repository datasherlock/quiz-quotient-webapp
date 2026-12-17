import React, { useRef } from 'react';
import { clsx } from 'clsx';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  /** Optional number shown after the label. */
  count?: number;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Accessible name of the tab list. */
  'aria-label': string;
  /**
   * `underline`: equal-width tabs with a line under the selected one (phone quadrant switcher).
   * `segmented`: a filled track with a raised selected option (the quadrant control in the editor).
   */
  variant?: 'underline' | 'segmented';
  /** Number of columns for `segmented`; defaults to one row. Use 2 on phones. */
  columns?: number;
  /** Builds the id of the panel a tab controls, for `aria-controls`. */
  panelId?: (id: T) => string;
  className?: string;
}

/**
 * Tabs with arrow-key navigation. Only the selected tab is in the Tab order.
 */
export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'underline',
  columns,
  panelId,
  className,
  ...rest
}: TabsProps<T>): React.ReactElement {
  const listRef = useRef<HTMLDivElement>(null);

  const focusTab = (index: number) => {
    const next = items[(index + items.length) % items.length];
    if (!next) return;
    onChange(next.id);
    const tabs = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs?.[(index + items.length) % items.length]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const current = items.findIndex((item) => item.id === value);
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      focusTab(current + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      focusTab(current - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusTab(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusTab(items.length - 1);
    }
  };

  const gridStyle: React.CSSProperties = {
    gridTemplateColumns: `repeat(${columns ?? items.length}, minmax(0, 1fr))`,
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={rest['aria-label']}
      onKeyDown={onKeyDown}
      style={gridStyle}
      className={clsx(
        'grid',
        variant === 'underline'
          ? 'border-b border-line px-2'
          : 'gap-[3px] rounded-surface bg-hover p-[3px]',
        className
      )}
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId ? panelId(item.id) : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={clsx(
              'flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap font-medium select-none',
              'transition-colors duration-120 ease-standard',
              variant === 'underline'
                ? [
                    '-mb-px h-11 border-b-2 text-14',
                    selected ? 'border-fg text-fg' : 'border-transparent text-fg-3 fine:hover:text-fg-2',
                  ]
                : [
                    'h-[30px] rounded-control text-13 coarse:h-11 coarse:text-14',
                    selected ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 fine:hover:text-fg',
                  ]
            )}
          >
            <span className="truncate">{item.label}</span>
            {item.count !== undefined ? <span className="font-normal text-fg-3">{item.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
