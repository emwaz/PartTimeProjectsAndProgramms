import React from 'react';

export default function LuffyLogo({ size = 36 }) {
  const uid = React.useId().replace(/:/g, '');
  const hatGradId = `hat-${uid}`;
  const brimGradId = `brim-${uid}`;
  const bgGradId = `bg-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="OneGame Straw Hat Jolly Roger Logo"
      className="luffy-logo"
    >
      <defs>
        <linearGradient id={bgGradId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#161922" />
          <stop offset="100%" stopColor="#090a0e" />
        </linearGradient>
        <linearGradient id={hatGradId} x1="21" y1="14" x2="43" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
        <linearGradient id={brimGradId} x1="13" y1="24" x2="51" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ca8a04" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
      </defs>

      {/* Flag emblem base */}
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        fill={`url(#${bgGradId})`}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.5"
      />
      {/* Subtle inner sheen */}
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="13.5"
        stroke="rgba(250,204,21,0.14)"
        strokeWidth="0.75"
      />

      {/* Crossbones */}
      <g stroke="#e4e6ed" strokeWidth="4" strokeLinecap="round">
        <path d="M16 48L48 19" />
        <path d="M48 48L16 19" />
      </g>
      <g fill="#e4e6ed">
        <circle cx="14.5" cy="17.5" r="2.7" />
        <circle cx="17.5" cy="20.5" r="2.3" />
        <circle cx="49.5" cy="17.5" r="2.7" />
        <circle cx="46.5" cy="20.5" r="2.3" />
        <circle cx="14.5" cy="49.5" r="2.7" />
        <circle cx="17.5" cy="46.5" r="2.3" />
        <circle cx="49.5" cy="49.5" r="2.7" />
        <circle cx="46.5" cy="46.5" r="2.3" />
      </g>

      {/* Skull */}
      <circle cx="32" cy="34" r="10.8" fill="#f8fafc" />
      <rect x="26.2" y="40.5" width="11.6" height="7" rx="3.2" fill="#f8fafc" />
      {/* Jaw & teeth lines */}
      <path d="M26.5 43.2H37.5" stroke="#0d1017" strokeWidth="1.15" />
      <path d="M29.4 41.2V47.3M32 41.2V47.5M34.6 41.2V47.3" stroke="#0d1017" strokeWidth="1.15" />
      {/* Eyes & nose */}
      <circle cx="27.7" cy="34.2" r="2.7" fill="#0d1017" />
      <circle cx="36.3" cy="34.2" r="2.7" fill="#0d1017" />
      <path d="M32 37.2L30.8 39.2H33.2L32 37.2Z" fill="#0d1017" />

      {/* Straw Hat */}
      <path
        d="M21.2 26.2C21.2 18.4 26 14.2 32 14.2C38 14.2 42.8 18.4 42.8 26.2H21.2Z"
        fill={`url(#${hatGradId})`}
      />
      {/* Red ribbon band */}
      <path d="M21.4 22.8H42.6V25.9H21.4V22.8Z" fill="#e11d48" />
      <path d="M21.4 22.8H42.6" stroke="#fb7185" strokeWidth="0.6" strokeOpacity="0.6" />
      {/* Hat brim */}
      <ellipse cx="32" cy="26.4" rx="18.2" ry="3.3" fill={`url(#${brimGradId})`} />
      <ellipse cx="32" cy="26.4" rx="18.2" ry="3.3" stroke="rgba(113,63,18,0.45)" strokeWidth="0.7" />
      {/* Subtle brim shadow onto skull */}
      <path
        d="M22.2 29.2C25.2 30.2 38.8 30.2 41.8 29.2"
        stroke="rgba(15,23,42,0.22)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
