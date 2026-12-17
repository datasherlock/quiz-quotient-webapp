import React from 'react';
import { AppRoute } from '../../types/quiz';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => (
  <footer className="max-tablet:hidden shrink-0 border-t border-line bg-surface">
    <div className="mx-auto flex h-8 w-full max-w-[1080px] items-center justify-between gap-4 px-6 text-12 text-fg-3">
      <span>
        Quiz Quotient · 1998–2005 ·{' '}
        <a
          href="https://www.jeromerajan.com"
          target="_blank"
          rel="noreferrer"
          className="rounded-control text-fg-2 transition-colors duration-120 ease-standard fine:hover:text-fg"
        >
          Jerome Rajan
        </a>
      </span>
      <nav aria-label="Footer links" className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="rounded-control transition-colors duration-120 ease-standard fine:hover:text-fg"
        >
          About the book
        </button>
        <a
          href="https://ippovey.com"
          target="_blank"
          rel="noreferrer"
          className="rounded-control transition-colors duration-120 ease-standard fine:hover:text-fg"
        >
          Ippovey
        </a>
        <a
          href="https://www.jeromerajan.com"
          target="_blank"
          rel="noreferrer"
          className="rounded-control transition-colors duration-120 ease-standard fine:hover:text-fg"
        >
          jeromerajan.com
        </a>
        <a
          href="https://github.com/datasherlock/quiz-quotient-webapp"
          target="_blank"
          rel="noreferrer"
          className="rounded-control transition-colors duration-120 ease-standard fine:hover:text-fg"
        >
          GitHub
        </a>
      </nav>
    </div>
  </footer>
);
