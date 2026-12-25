interface GoldenSpiralOverlayProps {
  active: boolean;
  targetDark: boolean;
  origin: { x: number; y: number };
}

/**
 * Renders a transient 800ms Golden Ratio spiral & blueprint compass guide
 * along the sweeping theme transition edge.
 */
export function GoldenSpiralOverlay({
  active,
  targetDark,
  origin,
}: GoldenSpiralOverlayProps) {
  if (!active) return null;

  const strokeColor = targetDark ? '#38bdf8' : '#4338ca';
  const accentColor = targetDark ? '#7dd3fc' : '#d97706';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {/* Expanding Geometric Compass Ring anchored at click origin */}
      <div
        className="animate-golden-ring absolute -translate-x-1/2 -translate-y-1/2"
        style={{
          left: `${origin.x}px`,
          top: `${origin.y}px`,
          width: '68vmax',
          height: '68vmax',
        }}
      >
        <svg viewBox="0 0 400 400" fill="none" className="h-full w-full">
          <circle
            cx="200"
            cy="200"
            r="192"
            stroke={strokeColor}
            strokeOpacity="0.45"
            strokeWidth="1.25"
            strokeDasharray="6 6"
          />
          <circle
            cx="200"
            cy="200"
            r="118.6"
            stroke={accentColor}
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          {/* Blueprint cardinal tick marks */}
          <line x1="200" y1="0" x2="200" y2="20" stroke={strokeColor} strokeOpacity="0.6" strokeWidth="1.5" />
          <line x1="200" y1="380" x2="200" y2="400" stroke={strokeColor} strokeOpacity="0.6" strokeWidth="1.5" />
          <line x1="0" y1="200" x2="20" y2="200" stroke={strokeColor} strokeOpacity="0.6" strokeWidth="1.5" />
          <line x1="380" y1="200" x2="400" y2="200" stroke={strokeColor} strokeOpacity="0.6" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Golden Spiral Arc & Blueprint Tick Guides sweeping across viewport */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="h-full w-full"
      >
        {/* Primary Golden Ratio Fibonacci Spiral Arc */}
        <path
          d="M 1320 44 C 1320 340, 1080 560, 780 560 C 560 560, 420 420, 420 260 C 420 150, 510 76, 610 76 C 680 76, 730 125, 730 185 C 730 225, 695 255, 655 255"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          pathLength={1}
          className="animate-golden-arc"
        />

        {/* Secondary Harmonic Arc */}
        <path
          d="M 1420 180 C 1180 680, 580 860, 120 620"
          stroke={accentColor}
          strokeWidth="1.4"
          strokeDasharray="5 7"
          strokeLinecap="round"
          pathLength={1}
          className="animate-golden-arc"
        />
      </svg>
    </div>
  );
}
