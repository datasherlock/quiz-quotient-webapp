import React from 'react';
import { Dialog } from '../ui/Dialog';
import { Kbd } from '../ui/Kbd';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const ROWS: { keys: string[]; label: string }[] = [
  { keys: ['A', 'B', 'C', 'D'], label: 'Pick an option (or 1–4)' },
  { keys: ['Enter'], label: 'Confirm in Hot Seat, or advance to next question' },
  { keys: ['O'], label: 'Compare with verbatim 2005 print after reveal' },
  { keys: ['B'], label: 'Bookmark / remove current question' },
  { keys: ['F'], label: 'Use 50:50 lifeline (once per Hot Seat run)' },
  { keys: ['Esc'], label: 'Exit session or close lightbox' },
];

export const ShortcutsDialog: React.FC<ShortcutsDialogProps> = ({ open, onClose }) => (
  <Dialog open={open} onClose={onClose} title="Keyboard shortcuts" size="sm" showClose>
    <ul className="divide-y divide-line">
      {ROWS.map((row) => (
        <li key={row.label} className="flex items-center justify-between gap-3 py-2.5 text-13">
          <span className="text-fg-2">{row.label}</span>
          <span className="flex shrink-0 items-center gap-1">
            {row.keys.map((k) => (
              <Kbd key={k}>{k}</Kbd>
            ))}
          </span>
        </li>
      ))}
    </ul>
  </Dialog>
);
