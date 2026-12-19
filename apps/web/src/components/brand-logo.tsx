import * as React from 'react';

/**
 * Webİzci özgün geometrik radar ve web tarama simgesi
 */
export function WebIzciLogo({ className = 'size-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wi-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id="wi-sweep" x1="16" y1="16" x2="26" y2="6" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Dış çerçeve */}
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="7.5"
        stroke="url(#wi-grad)"
        strokeOpacity="0.45"
        strokeWidth="1.25"
      />
      {/* Radar çemberleri */}
      <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
      <circle cx="16" cy="16" r="6" stroke="url(#wi-grad)" strokeOpacity="0.65" strokeWidth="1.1" />
      {/* Eksen çizgileri */}
      <path
        d="M16 4.5V8M16 24V27.5M4.5 16H8M24 16H27.5"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Tarama konisi */}
      <path d="M16 16L23.5 8.5A10.5 10.5 0 0 1 26.5 16H16Z" fill="url(#wi-sweep)" />
      <line x1="16" y1="16" x2="23.5" y2="8.5" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
      {/* Tespit düğümü */}
      <circle cx="21.5" cy="10.5" r="1.6" fill="#38BDF8" />
      <circle cx="16" cy="16" r="2.1" fill="url(#wi-grad)" />
    </svg>
  );
}
