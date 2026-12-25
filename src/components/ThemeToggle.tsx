import type { MouseEvent } from 'react';

interface ThemeToggleProps {
  darkMode: boolean;
  onToggle: (e: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

/**
 * Compact 36x36px geometric morphing theme toggle:
 * Light mode: Two concentric rotated squares forming an 8-pointed geometric sun + center point.
 * Dark mode: Smoothly rotates and morphs into a crisp geometric crescent moon + star coordinate dot.
 */
export function ThemeToggle({ darkMode, onToggle, className = '' }: ThemeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={darkMode ? 'สลับเป็นโหมดกลางวัน (Warm Graph Paper)' : 'สลับเป็นโหมดกลางคืน (Blueprint Navy)'}
      title={darkMode ? 'โหมดกลางวัน (กระดาษกราฟ)' : 'โหมดกลางคืน (พิมพ์เขียว)'}
      className={`group relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 dark:focus-visible:ring-sky-400/60 ${
        darkMode
          ? 'border-[#1E3A5F] bg-[#0B192D] text-sky-300 hover:border-sky-400/50 hover:bg-[#132948] hover:text-sky-200'
          : 'border-[#E4DFD1] bg-[#FFFDF8] text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-800'
      } ${className}`}
    >
      {/* Subtle geometric background glow on hover */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${
          darkMode
            ? 'bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.18),transparent_70%)]'
            : 'bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.16),transparent_70%)]'
        }`}
      />

      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="relative h-5 w-5"
        aria-hidden="true"
      >
        {/* Minimalist Sun: two overlapping squares rotated 0° & 45° */}
        <g
          className={`origin-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            darkMode
              ? 'scale-0 rotate-90 opacity-0'
              : 'scale-100 rotate-0 opacity-100'
          }`}
        >
          <rect
            x="6.5"
            y="6.5"
            width="11"
            height="11"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-amber-500"
          />
          <rect
            x="6.5"
            y="6.5"
            width="11"
            height="11"
            rx="1.5"
            transform="rotate(45 12 12)"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-indigo-600"
          />
          <circle cx="12" cy="12" r="2.6" fill="currentColor" className="text-amber-500" />
        </g>

        {/* Minimalist Crescent Moon + Geometric Star Dot */}
        <g
          className={`origin-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            darkMode
              ? 'scale-100 rotate-0 opacity-100'
              : 'scale-0 -rotate-90 opacity-0'
          }`}
        >
          <path
            d="M19.5 14.2A7.5 7.5 0 0 1 9.8 4.5a7.5 7.5 0 1 0 9.7 9.7Z"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="fill-sky-400/20 text-sky-300"
          />
          {/* Tiny 4-point geometric coordinate star */}
          <path
            d="M17.5 5.2v2.6M16.2 6.5h2.6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="text-sky-200"
          />
        </g>
      </svg>
    </button>
  );
}
