import React from 'react';

interface BrandMarkProps {
  size?: number;
}

/** Minimalist geometric Q squircle matching Ippovey's 22.65% corner radius. */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
    <rect width="28" height="28" rx="6.34" className="fill-ink" />
    <circle cx="13.5" cy="13.5" r="6.2" className="stroke-on-ink" strokeWidth="1.9" />
    <path d="M13.5 7.3V19.7" className="stroke-on-ink" strokeWidth="1.2" strokeOpacity="0.45" />
    <path d="M17.8 17.8L21.2 21.2" className="stroke-on-ink" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
