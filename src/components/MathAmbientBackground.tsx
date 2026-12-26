import { useLocation } from 'react-router-dom';

interface MathAmbientBackgroundProps {
  darkMode: boolean;
  transitionCount: number;
}

/**
 * Ambient mathematical graph paper / blueprint background.
 * Prominently displays subtle slow-rotating geometric & Golden Ratio motifs on
 * About, Library, and Formulas pages, and dims them on Document/Admin
 * pages for distraction-free reading and management.
 */
export function MathAmbientBackground({
  darkMode,
  transitionCount,
}: MathAmbientBackgroundProps) {
  const location = useLocation();
  const isShowcasePage =
    location.pathname === '/' ||
    location.pathname === '/library' ||
    location.pathname.startsWith('/formulas');

  // Subtle 15° rotation step each time theme toggles for tactile feedback
  const toggleStepAngle = transitionCount * 15;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Graph Paper (Light) / Blueprint (Dark) Coordinate Grid */}
      <div
        className={`math-grid-bg absolute inset-0 transition-opacity duration-500 ${
          isShowcasePage ? 'opacity-100' : 'opacity-35'
        }`}
      />

      {/* Soft Radial Vignette for Paper/Blueprint Depth */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          darkMode
            ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(56,189,248,0.08),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(99,102,241,0.08),transparent_55%)]'
            : 'bg-[radial-gradient(ellipse_at_top_right,rgba(79,70,229,0.05),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(217,119,6,0.05),transparent_55%)]'
        }`}
      />

      {/* Geometric & Golden Ratio Ornaments (Visible on Library & Formulas) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          isShowcasePage ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Top-Right: Slow-rotating Compass & Inscribed Hexagon */}
        <div
          className="absolute -top-28 -right-28 h-[460px] w-[460px] transition-transform duration-700 ease-out sm:-top-20 sm:-right-20 sm:h-[540px] sm:w-[540px]"
          style={{ transform: `rotate(${toggleStepAngle}deg)` }}
        >
          <svg
            viewBox="0 0 400 400"
            fill="none"
            className={`animate-math-orbit-slow h-full w-full ${
              darkMode
                ? 'text-sky-400/[0.11]'
                : 'text-indigo-700/[0.085]'
            }`}
          >
            <circle cx="200" cy="200" r="180" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="200" cy="200" r="145" stroke="currentColor" strokeWidth="0.9" />
            <circle cx="200" cy="200" r="89.6" stroke="currentColor" strokeWidth="0.85" strokeDasharray="2 4" />
            {/* Inscribed Hexagon */}
            <polygon
              points="200,55 325.6,127.5 325.6,272.5 200,345 74.4,272.5 74.4,127.5"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            {/* Crosshair axes */}
            <line x1="200" y1="8" x2="200" y2="392" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 5" />
            <line x1="8" y1="200" x2="392" y2="200" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 5" />
          </svg>
        </div>

        {/* Bottom-Left: Golden Ratio Rectangle & Fibonacci Spiral */}
        <div
          className="absolute -bottom-24 -left-24 h-[380px] w-[380px] transition-transform duration-700 ease-out sm:-bottom-16 sm:-left-16 sm:h-[460px] sm:w-[460px]"
          style={{ transform: `rotate(${-toggleStepAngle}deg)` }}
        >
          <svg
            viewBox="0 0 400 400"
            fill="none"
            className={`animate-math-orbit-reverse h-full w-full ${
              darkMode
                ? 'text-cyan-300/[0.09]'
                : 'text-amber-700/[0.08]'
            }`}
          >
            {/* Outer Golden Rectangle Frame */}
            <rect x="40" y="76" width="320" height="198" stroke="currentColor" strokeWidth="0.9" />
            <line x1="238" y1="76" x2="238" y2="274" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 4" />
            <line x1="238" y1="198" x2="360" y2="198" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 4" />
            {/* Golden Spiral Arcs */}
            <path
              d="M 40 274 A 198 198 0 0 1 238 76 A 122 122 0 0 1 360 198 A 76 76 0 0 1 284 274 A 46 46 0 0 1 238 228 A 30 30 0 0 1 268 198"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <circle cx="268" cy="198" r="3" fill="currentColor" />
          </svg>
        </div>
      </div>
    </div>
  );
}
