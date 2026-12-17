import React, { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { useIsDesktop, useIsPhone } from '../../hooks/useMediaQuery';
import { AppRoute, Settings } from '../../types/quiz';
import { resolveDarkTheme } from '../../lib/storage';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { IconButton } from '../ui/IconButton';
import { Menu, MenuEntry, useMenuTrigger } from '../ui/Menu';
import { MoreIcon } from '../ui/icons';
import { BrandMark } from './BrandMark';
import { ShortcutsDialog } from './ShortcutsDialog';

interface HeaderProps {
  route: AppRoute;
  inSession: boolean;
  onNavigate: (route: AppRoute) => void;
  answeredCount: number;
  playableCount: number;
  settings: Settings;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onExportProgress: () => void;
  onImportProgress: (file: File) => void;
  onResetProgress: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  route,
  inSession,
  onNavigate,
  answeredCount,
  playableCount,
  settings,
  onUpdateSettings,
  onExportProgress,
  onImportProgress,
  onResetProgress,
}) => {
  const isPhone = useIsPhone();
  const isDesktop = useIsDesktop();
  const menu = useMenuTrigger<HTMLButtonElement>();
  const fileRef = useRef<HTMLInputElement>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '?' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      event.preventDefault();
      setShortcutsOpen((open) => !open);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isDark = resolveDarkTheme(settings);

  const navClass = (active: boolean) =>
    clsx(
      'inline-flex h-8 items-center gap-1.5 rounded-control px-2.5 text-13 font-medium select-none coarse:h-11',
      'transition-colors duration-120 ease-standard',
      active ? 'bg-hover text-fg' : 'text-fg-2 fine:hover:bg-hover fine:hover:text-fg'
    );

  const menuItems: MenuEntry[] = [
    {
      id: 'dark-theme',
      label: 'Dark theme',
      checked: isDark,
      keepOpen: true,
      onSelect: () => onUpdateSettings({ darkTheme: !isDark }),
    },
    { type: 'separator' },
    { type: 'label', label: 'Default edition' },
    {
      id: 'ed-edited',
      label: 'Revised (2026)',
      checked: settings.defaultEdition === 'edited',
      keepOpen: true,
      onSelect: () => onUpdateSettings({ defaultEdition: 'edited' }),
    },
    {
      id: 'ed-original',
      label: 'Original print (2005)',
      checked: settings.defaultEdition === 'original',
      keepOpen: true,
      onSelect: () => onUpdateSettings({ defaultEdition: 'original' }),
    },
    { type: 'separator' },
    { type: 'label', label: 'Hot Seat options' },
    {
      id: 'hs-confirm',
      label: 'Confirm before locking answer',
      checked: settings.hotSeatConfirm,
      keepOpen: true,
      onSelect: () => onUpdateSettings({ hotSeatConfirm: !settings.hotSeatConfirm }),
    },
    {
      id: 'hs-timer',
      label: '30-second countdown',
      checked: settings.hotSeatTimerSec === 30,
      keepOpen: true,
      onSelect: () => onUpdateSettings({ hotSeatTimerSec: settings.hotSeatTimerSec === 30 ? 0 : 30 }),
    },
    { type: 'separator' },
    {
      id: 'shortcuts',
      label: 'Keyboard shortcuts',
      hint: '?',
      onSelect: () => setShortcutsOpen(true),
    },
    {
      id: 'export',
      label: 'Export progress (.json)',
      onSelect: onExportProgress,
    },
    {
      id: 'import',
      label: 'Import progress (.json)',
      onSelect: () => fileRef.current?.click(),
    },
    { type: 'separator' },
    {
      id: 'reset',
      label: 'Reset progress',
      danger: true,
      onSelect: () => setResetOpen(true),
    },
  ];

  return (
    <header
      className={clsx(
        'sticky top-0 z-30 flex shrink-0 items-center border-b border-line bg-surface pt-safe',
        isPhone
          ? 'h-[calc(3rem+env(safe-area-inset-top,0px))] gap-2 px-4'
          : 'h-[calc(3.5rem+env(safe-area-inset-top,0px))] gap-3 px-6'
      )}
    >
      <div className="mx-auto flex w-full max-w-[1080px] items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('play')}
          aria-label="Quiz Quotient, go to Play"
          className="flex shrink-0 items-center gap-2 rounded-control py-0.5 text-left select-none coarse:min-h-11"
        >
          <BrandMark size={isPhone ? 24 : 26} />
          <span className="font-serif text-20 font-medium tracking-[-0.015em] text-fg">Quiz Quotient</span>
        </button>

        {!isPhone ? (
          <>
            <span aria-hidden="true" className="h-5 w-px shrink-0 bg-line" />
            <nav aria-label="Main" className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => onNavigate('play')}
                aria-current={route === 'play' || inSession ? 'page' : undefined}
                className={navClass(route === 'play' || inSession)}
              >
                Play
              </button>
              <button
                type="button"
                onClick={() => onNavigate('archive')}
                aria-current={!inSession && route === 'archive' ? 'page' : undefined}
                className={navClass(!inSession && route === 'archive')}
              >
                <span>Archive</span>
                <span className="font-normal text-fg-3">1,000</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                aria-current={!inSession && route === 'about' ? 'page' : undefined}
                className={navClass(!inSession && route === 'about')}
              >
                About
              </button>
            </nav>
          </>
        ) : null}

        <span className="flex-1" />

        {isDesktop && playableCount > 0 ? (
          <span className="whitespace-nowrap text-13 text-fg-3">
            {answeredCount} / {playableCount} answered
          </span>
        ) : null}

        <IconButton aria-label="Settings and progress" size={32} {...menu.triggerProps}>
          <MoreIcon size={18} />
        </IconButton>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImportProgress(file);
          e.target.value = '';
        }}
      />

      <Menu
        open={menu.open}
        onClose={menu.close}
        anchorRef={menu.anchorRef}
        items={menuItems}
        width={256}
        aria-label="Settings and progress"
      />

      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <Dialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        size="sm"
        title="Reset local progress?"
        description="Your answers, bookmarks, daily history, and reader stamps on this device will be cleared. You can undo right after."
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setResetOpen(false);
                onResetProgress();
              }}
            >
              Reset
            </Button>
          </>
        }
      />
    </header>
  );
};
