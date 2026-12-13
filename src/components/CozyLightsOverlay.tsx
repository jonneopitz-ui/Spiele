import React from 'react';

interface CozyLightsOverlayProps {
  resolvedTheme: 'dark' | 'light';
}

interface BulbSpec {
  cx: number;
  cy: number;
  color: string;
  glow: string;
  delay: string;
  duration: string;
}

const FAIRY_BULBS: readonly BulbSpec[] = [
  { cx: 34, cy: 13, color: '#ffd57a', glow: '#ffbe4f', delay: '0s', duration: '5.2s' },
  { cx: 78, cy: 19, color: '#ffb067', glow: '#ff9248', delay: '1.1s', duration: '6.1s' },
  { cx: 124, cy: 17, color: '#fff0bd', glow: '#ffd670', delay: '0.5s', duration: '4.8s' },
  { cx: 172, cy: 12, color: '#ff9d88', glow: '#ff7e6b', delay: '2.0s', duration: '6.6s' },
  { cx: 222, cy: 17, color: '#ffd87c', glow: '#ffbf52', delay: '0.8s', duration: '5.5s' },
  { cx: 270, cy: 20, color: '#c4e38d', glow: '#a8cf6b', delay: '1.7s', duration: '6.3s' },
  { cx: 318, cy: 15, color: '#fff1c2', glow: '#ffd670', delay: '0.3s', duration: '5.0s' },
  { cx: 366, cy: 12, color: '#ffae66', glow: '#ff9248', delay: '2.4s', duration: '6.0s' },
  { cx: 414, cy: 18, color: '#ffd478', glow: '#ffbe4f', delay: '1.3s', duration: '5.4s' },
  { cx: 462, cy: 14, color: '#ffa28c', glow: '#ff826e', delay: '0.6s', duration: '6.4s' },
];

const DARK_FIREFLIES = [
  { left: '9%', top: '18%', size: 8, delay: '0s', duration: '6.4s', warm: true },
  { left: '88%', top: '15%', size: 10, delay: '1.4s', duration: '7.2s', warm: false },
  { left: '16%', top: '44%', size: 6, delay: '2.2s', duration: '5.8s', warm: false },
  { left: '92%', top: '49%', size: 8, delay: '0.7s', duration: '6.9s', warm: true },
  { left: '7%', top: '74%', size: 9, delay: '1.9s', duration: '7.5s', warm: true },
  { left: '83%', top: '79%', size: 7, delay: '0.4s', duration: '6.0s', warm: false },
  { left: '52%', top: '28%', size: 5, delay: '3.1s', duration: '7.0s', warm: true },
  { left: '34%', top: '86%', size: 7, delay: '1.2s', duration: '6.6s', warm: false },
] as const;

const LIGHT_SPARKLES = [
  { left: '8%', top: '14%', size: 16, delay: '0s' },
  { left: '89%', top: '12%', size: 14, delay: '1.6s' },
  { left: '92%', top: '56%', size: 13, delay: '0.9s' },
  { left: '6%', top: '68%', size: 15, delay: '2.3s' },
] as const;

export const CozyLightsOverlay: React.FC<CozyLightsOverlayProps> = ({
  resolvedTheme,
}) => {
  if (resolvedTheme === 'dark') {
    return (
      <>
        {/* Ambient candlelight bokeh & tiny twinkling fireflies behind cards */}
        <div className="cozy-ambient-layer" aria-hidden="true">
          <div className="cozy-lamp-glow cozy-lamp-top-left" />
          <div className="cozy-lamp-glow cozy-lamp-top-right" />
          <div className="cozy-lamp-glow cozy-lamp-bottom" />
          {DARK_FIREFLIES.map((dot, idx) => (
            <span
              key={idx}
              className={`cozy-firefly ${dot.warm ? 'warm' : 'peach'}`}
              style={{
                left: dot.left,
                top: dot.top,
                width: dot.size,
                height: dot.size,
                animationDelay: dot.delay,
                animationDuration: dot.duration,
              }}
            />
          ))}
        </div>

        {/* Delicate illustrated fairy-light string draped along the very top edge */}
        <div className="cozy-garland-bar" aria-hidden="true">
          <svg
            viewBox="0 0 500 42"
            preserveAspectRatio="none"
            className="cozy-garland-svg"
          >
            <defs>
              <radialGradient id="cozyBulbHaloWarm" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffd77d" stopOpacity="0.62" />
                <stop offset="55%" stopColor="#ffae52" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#ffae52" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Softly draped warm bronze wire */}
            <path
              d="M 0 3 Q 82 22 172 7 Q 270 24 366 7 Q 434 21 500 4"
              fill="none"
              stroke="#6c4d43"
              strokeWidth="2.1"
              strokeLinecap="round"
            />

            {FAIRY_BULBS.map((b, i) => (
              <g
                key={i}
                className="cozy-bulb-group"
                style={{
                  animationDelay: b.delay,
                  animationDuration: b.duration,
                }}
              >
                {/* Soft glowing halo */}
                <circle
                  cx={b.cx}
                  cy={b.cy + 4}
                  r="14"
                  fill="url(#cozyBulbHaloWarm)"
                />
                {/* Tiny socket cap */}
                <rect
                  x={b.cx - 2}
                  y={b.cy - 2}
                  width="4"
                  height="3.2"
                  rx="1"
                  fill="#78564b"
                />
                {/* Warm teardrop bulb */}
                <ellipse
                  cx={b.cx}
                  cy={b.cy + 4.4}
                  rx="3.3"
                  ry="4.5"
                  fill={b.color}
                  stroke="#5d3b2e"
                  strokeWidth="1"
                />
                {/* Tiny inner filament highlight */}
                <circle
                  cx={b.cx - 0.8}
                  cy={b.cy + 3.2}
                  r="1"
                  fill="#fffdf4"
                  opacity="0.9"
                />
              </g>
            ))}
          </svg>
        </div>
      </>
    );
  }

  // Cozy Light: gentle pastel sky clouds & tiny hand-drawn sparkles behind content
  return (
    <div className="cozy-ambient-layer cozy-ambient-light" aria-hidden="true">
      <div className="cozy-cloud cozy-cloud-1" />
      <div className="cozy-cloud cozy-cloud-2" />
      <div className="cozy-cloud cozy-cloud-3" />
      {LIGHT_SPARKLES.map((sp, idx) => (
        <svg
          key={idx}
          className="cozy-day-sparkle"
          viewBox="0 0 24 24"
          style={{
            left: sp.left,
            top: sp.top,
            width: sp.size,
            height: sp.size,
            animationDelay: sp.delay,
          }}
        >
          <path
            d="M12 2 L14.4 9.6 L22 12 L14.4 14.4 L12 22 L9.6 14.4 L2 12 L9.6 9.6 Z"
            fill="#fff8dc"
            stroke="#c79e63"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
};
