import React from 'react';

export const PawLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    className={className}
    aria-hidden="true"
  >
    <circle cx="32" cy="32" r="30" fill="#FFC82C" />
    <path
      d="M32 34c-6.5 0-12 5.2-12 10.2 0 3.6 3 5.8 6.8 5.8 2 0 3.5-.7 5.2-.7s3.2.7 5.2.7c3.8 0 6.8-2.2 6.8-5.8C44 39.2 38.5 34 32 34z"
      fill="#F97316"
    />
    <circle cx="18" cy="27" r="4.8" fill="#F97316" />
    <circle cx="26.5" cy="19.5" r="5" fill="#F97316" />
    <circle cx="37.5" cy="19.5" r="5" fill="#F97316" />
    <circle cx="46" cy="27" r="4.8" fill="#F97316" />
  </svg>
);

export const SunburstRays: React.FC<{
  side: 'left' | 'right';
  color?: string;
  size?: number;
}> = ({ side, color = '#FFC82C', size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    style={{ transform: side === 'right' ? 'scaleX(-1)' : undefined }}
    className="shrink-0"
    aria-hidden="true"
  >
    <rect x="4" y="4" width="12" height="4" rx="2" fill={color} transform="rotate(24 4 4)" />
    <rect x="2" y="12.5" width="13" height="4" rx="2" fill={color} />
    <rect x="4" y="21" width="12" height="4" rx="2" fill={color} transform="rotate(-24 4 21)" />
  </svg>
);

export const CornerClouds: React.FC = () => (
  <svg
    viewBox="0 0 400 120"
    preserveAspectRatio="none"
    className="pointer-events-none absolute top-0 left-0 right-0 w-full h-28 z-0"
    aria-hidden="true"
  >
    <path
      d="M-10 92 C14 68, 36 82, 50 104 L50 120 L-10 120 Z"
      fill="#FFD44D"
      opacity="0.72"
    />
    <path
      d="M410 92 C384 66, 362 82, 348 104 L348 120 L410 120 Z"
      fill="#FFD44D"
      opacity="0.72"
    />
  </svg>
);
