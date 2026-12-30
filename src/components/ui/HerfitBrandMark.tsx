import React from 'react';

export const HerfitBrandMark: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <defs>
      <linearGradient id="brandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FF5588" />
        <stop offset="55%" stopColor="#D81B73" />
        <stop offset="100%" stopColor="#8C0E75" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="18" fill="url(#brandGrad)" />
    <circle cx="32" cy="32" r="19" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="3" />
    <path
      d="M32 13 A19 19 0 1 1 15 40"
      stroke="#FFFFFF"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M32 41 C32 41 22.5 34.6 22.5 27.6 C22.5 23.7 25.4 21 28.8 21 C30.6 21 31.4 22.1 32 23.1 C32.6 22.1 33.4 21 35.2 21 C38.6 21 41.5 23.7 41.5 27.6 C41.5 34.6 32 41 32 41 Z"
      fill="#FFFFFF"
    />
  </svg>
);
