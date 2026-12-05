import React from 'react';

/**
 * Hand-inked field-guide SVG illustrations for the visual-first start screen.
 */

export const StepMoveIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-10',
}) => (
  <svg
    viewBox="0 0 88 56"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Wooden walkway strip */}
    <rect x="6" y="34" width="76" height="14" rx="3" fill="#B68B59" stroke="#241A12" strokeWidth="1.6" />
    <line x1="22" y1="34" x2="22" y2="48" stroke="#5A3F25" strokeWidth="1.2" />
    <line x1="38" y1="34" x2="38" y2="48" stroke="#5A3F25" strokeWidth="1.2" />
    <line x1="54" y1="34" x2="54" y2="48" stroke="#5A3F25" strokeWidth="1.2" />
    <line x1="70" y1="34" x2="70" y2="48" stroke="#5A3F25" strokeWidth="1.2" />

    {/* Curled-tail Chameleon Engineer */}
    <path
      d="M16 32c-4 0-6-3-5-6 1-2.5 4-2.5 5-.5"
      stroke="#241A12"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <ellipse cx="26" cy="30" rx="10" ry="6.5" fill="#4E7D4A" stroke="#241A12" strokeWidth="1.7" />
    {/* Tiny brass goggles + head */}
    <circle cx="37" cy="28" r="5.5" fill="#5D8C54" stroke="#241A12" strokeWidth="1.7" />
    <circle cx="39" cy="26.5" r="2.1" fill="#F4EBD4" stroke="#241A12" strokeWidth="1.2" />
    <circle cx="39.4" cy="26.5" r="0.9" fill="#241A12" />
    <rect x="33" y="22.5" width="6" height="3" rx="1.2" fill="#D5A850" stroke="#241A12" strokeWidth="1.1" />

    {/* Dashed path arrow towards brass wheel */}
    <path
      d="M47 28h14"
      stroke="#9C5316"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="3 3"
    />
    <path
      d="M58 24l5 4-5 4"
      stroke="#9C5316"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Target capstan silhouette */}
    <circle cx="72" cy="28" r="8" fill="#B5893D" stroke="#241A12" strokeWidth="1.7" />
    <circle cx="72" cy="28" r="3" fill="#F4EBD4" stroke="#241A12" strokeWidth="1.4" />
  </svg>
);

export const StepDockIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-10',
}) => (
  <svg
    viewBox="0 0 88 56"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Capstan wheel with handles */}
    <circle cx="38" cy="27" r="14" fill="#9A7536" stroke="#241A12" strokeWidth="1.8" />
    <circle cx="38" cy="27" r="7.5" fill="#D4B06A" stroke="#241A12" strokeWidth="1.5" />
    <line x1="38" y1="8" x2="38" y2="46" stroke="#241A12" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="19" y1="27" x2="57" y2="27" stroke="#241A12" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="38" cy="27" r="3.5" fill="#3F7982" stroke="#241A12" strokeWidth="1.4" />

    {/* Hemp rope latching outward */}
    <path
      d="M52 27c8 0 13 6 24 6"
      stroke="#C9A263"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M52 27c8 0 13 6 24 6"
      stroke="#241A12"
      strokeWidth="1.1"
      strokeDasharray="2 3"
      strokeLinecap="round"
    />
    {/* Brass snap ring highlight */}
    <circle cx="62" cy="29" r="5" fill="#D8E7E8" stroke="#3F7982" strokeWidth="1.7" />
    <path
      d="M60 29l1.6 1.6L64.5 27.5"
      stroke="#1D3A3F"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const StepHaulIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-10',
}) => (
  <svg
    viewBox="0 0 88 56"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* River water strip */}
    <rect x="4" y="28" width="80" height="22" rx="4" fill="#3B727A" stroke="#241A12" strokeWidth="1.5" />
    <path
      d="M10 44c5-2 10-2 15 0s10 2 15 0 10-2 15 0 10 2 15 0"
      stroke="#B6D7D4"
      strokeWidth="1.3"
      strokeLinecap="round"
    />

    {/* Tight taut haul rope pulling from right */}
    <line x1="48" y1="34" x2="78" y2="16" stroke="#D9B16B" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="78" cy="16" r="4.5" fill="#4E7D4A" stroke="#241A12" strokeWidth="1.5" />

    {/* Timber Cargo Boat */}
    <path
      d="M18 33c0-5 5-8 14-8h15l8 8-8 8H32c-9 0-14-3-14-8z"
      fill="#8A5E3B"
      stroke="#241A12"
      strokeWidth="1.8"
    />
    <rect x="28" y="29" width="12" height="8" rx="1.5" fill="#C49A6C" stroke="#241A12" strokeWidth="1.3" />
    <line x1="28" y1="29" x2="40" y2="37" stroke="#5A3F25" strokeWidth="1.1" />
    <line x1="40" y1="29" x2="28" y2="37" stroke="#5A3F25" strokeWidth="1.1" />

    {/* Forward pull chevron */}
    <path
      d="M60 36h12m-4-4l4 4-4 4"
      stroke="#F4EBD4"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const TouchDpadMiniIcon: React.FC = () => (
  <span
    className="inline-grid grid-cols-3 gap-0.5 w-8 h-6 items-center justify-items-center"
    aria-hidden="true"
  >
    <span />
    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#e6dac0] border border-[#6e553b] text-[6px] leading-none flex items-center justify-center font-bold">
      ▲
    </span>
    <span />
    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#e6dac0] border border-[#6e553b] text-[6px] leading-none flex items-center justify-center font-bold">
      ◀
    </span>
    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#e6dac0] border border-[#6e553b] text-[6px] leading-none flex items-center justify-center font-bold">
      ▼
    </span>
    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#e6dac0] border border-[#6e553b] text-[6px] leading-none flex items-center justify-center font-bold">
      ▶
    </span>
  </span>
);

export const StatDots: React.FC<{
  level: 1 | 2 | 3;
  fillColor: string;
}> = ({ level, fillColor }) => (
  <span className="inline-flex items-center gap-0.5" aria-hidden="true">
    {[1, 2, 3].map(idx => (
      <span
        key={idx}
        className="w-2.5 h-1.5 rounded-[2px] border border-[#241A12]/40"
        style={{
          backgroundColor: idx <= level ? fillColor : 'rgba(94, 76, 58, 0.16)',
        }}
      />
    ))}
  </span>
);
