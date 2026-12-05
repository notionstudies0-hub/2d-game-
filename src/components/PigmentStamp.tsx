import React from 'react';
import { PigmentMode } from '../game/types';

interface PigmentStampProps {
  mode: PigmentMode;
  className?: string;
}

/**
 * Hand-inked field-guide SVG glyph stamps for color-independent identification:
 * - MOSS: Botanical three-leaf fern sprig
 * - MIST: Twin mineral river wave crests
 * - AMBER: Sunlit brass compass rosette
 */
export const PigmentStamp: React.FC<PigmentStampProps> = ({ mode, className = 'w-4 h-4' }) => {
  if (mode === 'MOSS') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M12 20V7" />
        <path d="M12 7c-3.5-3.5-7-2-7 1.5C5 11 8.5 12 12 10" />
        <path d="M12 7c3.5-3.5 7-2 7 1.5C19 11 15.5 12 12 10" />
        <path d="M12 13c-3-2-5.5-.5-5.5 2 0 2 2.5 2.5 5.5 1" />
        <path d="M12 13c3-2 5.5-.5 5.5 2 0 2-2.5 2.5-5.5 1" />
      </svg>
    );
  }

  if (mode === 'MIST') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M3 9c2.5-2.2 5-2.2 7.5 0s5 2.2 7.5 0c1-.9 2-1.3 3-1.4" />
        <path d="M3 14.5c2.5-2.2 5-2.2 7.5 0s5 2.2 7.5 0c1-.9 2-1.3 3-1.4" />
        <path d="M5 19c2-1.2 4-1.2 6 0s4 1.2 6 0" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
      <path d="M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" />
    </svg>
  );
};
