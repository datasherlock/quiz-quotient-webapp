import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { LightboxAsset } from '../../types/quiz';
import { Button } from '../ui/Button';

interface LightboxProps {
  asset: LightboxAsset | null;
  onClose: () => void;
}

/** Full-width accessible image lightbox for archival book pages and newspaper scans. */
export const Lightbox: React.FC<LightboxProps> = ({ asset, onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!asset) return undefined;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, [asset, onClose]);

  if (!asset) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={asset.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[75] flex animate-fade-in items-center justify-center bg-scrim p-3 tablet:p-6"
    >
      <div className="flex max-h-[92dvh] w-full max-w-[920px] animate-dialog-in flex-col overflow-hidden rounded-surface border border-line bg-surface text-fg shadow-dialog">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-14 font-semibold text-fg">{asset.title}</p>
            <p className="truncate text-12 text-fg-3">{asset.caption}</p>
          </div>
          <Button ref={closeRef} variant="secondary" shortcut="Esc" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="custom-scrollbar flex justify-center overflow-auto bg-canvas p-3 tablet:p-4">
          <img
            src={asset.src}
            alt={asset.alt}
            className="block h-auto max-w-full rounded-control border border-line"
          />
        </div>
      </div>
    </div>,
    document.body
  );
};
