import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 28, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        className="fill-zinc-900 dark:fill-zinc-100"
      />
      <path
        d="M11 9.5H16.2C20.2 9.5 22.8 12.1 22.8 16C22.8 19.9 20.2 22.5 16.2 22.5H11V9.5Z"
        className="stroke-white dark:stroke-zinc-950"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <circle cx="15.5" cy="16" r="2.2" className="fill-emerald-500" />
    </svg>
  );
};
