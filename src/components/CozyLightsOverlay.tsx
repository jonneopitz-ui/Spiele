import React from 'react';

interface CozyLightsOverlayProps {
  resolvedTheme: 'dark' | 'light';
  hideCornerProps?: boolean;
}

interface BulbSpec {
  cx: number;
  cy: number;
  color: string;
  delay: string;
  duration: string;
}

const FAIRY_BULBS: readonly BulbSpec[] = [
  { cx: 28, cy: 11, color: '#ffd57a', delay: '0s', duration: '4.6s' },
  { cx: 74, cy: 19, color: '#ffb067', delay: '1.1s', duration: '5.6s' },
  { cx: 122, cy: 17, color: '#fff0bd', delay: '0.5s', duration: '4.4s' },
  { cx: 172, cy: 11, color: '#ff9d88', delay: '1.9s', duration: '5.9s' },
  { cx: 224, cy: 17, color: '#ffd87c', delay: '0.8s', duration: '5.0s' },
  { cx: 274, cy: 20, color: '#c4e38d', delay: '1.6s', duration: '5.8s' },
  { cx: 324, cy: 15, color: '#fff1c2', delay: '0.3s', duration: '4.7s' },
  { cx: 374, cy: 11, color: '#ffae66', delay: '2.2s', duration: '5.4s' },
  { cx: 422, cy: 18, color: '#ffd478', delay: '1.2s', duration: '5.1s' },
  { cx: 468, cy: 12, color: '#ffa28c', delay: '0.6s', duration: '5.7s' },
];

// Positioned intentionally along screen margins & top/bottom areas so they are clearly visible on phones!
const FOREGROUND_FIREFLIES = [
  { left: '4%', top: '14%', size: 8, delay: '0s', duration: '5.2s', warm: true },
  { left: '91%', top: '16%', size: 9, delay: '1.3s', duration: '6.0s', warm: false },
  { left: '6%', top: '36%', size: 6, delay: '2.1s', duration: '4.9s', warm: false },
  { left: '93%', top: '42%', size: 8, delay: '0.6s', duration: '5.7s', warm: true },
  { left: '3%', top: '61%', size: 7, delay: '1.7s', duration: '6.2s', warm: true },
  { left: '92%', top: '65%', size: 7, delay: '0.3s', duration: '5.4s', warm: false },
  { left: '16%', top: '82%', size: 6, delay: '2.6s', duration: '5.8s', warm: true },
  { left: '84%', top: '80%', size: 8, delay: '1.0s', duration: '6.3s', warm: true },
  { left: '48%', top: '9%', size: 5, delay: '1.8s', duration: '4.8s', warm: false },
] as const;

const FOREGROUND_SPARKLES = [
  { left: '5%', top: '12%', size: 16, delay: '0s' },
  { left: '90%', top: '11%', size: 15, delay: '1.3s' },
  { left: '93%', top: '34%', size: 13, delay: '0.7s' },
  { left: '3%', top: '46%', size: 14, delay: '2.0s' },
  { left: '91%', top: '63%', size: 15, delay: '1.5s' },
  { left: '4%', top: '76%', size: 13, delay: '0.4s' },
  { left: '81%', top: '82%', size: 12, delay: '2.4s' },
] as const;

export const CozyLightsOverlay: React.FC<CozyLightsOverlayProps> = ({
  resolvedTheme,
  hideCornerProps = false,
}) => {
  if (resolvedTheme === 'dark') {
    return (
      <>
        {/* Soft warm lamp glows behind the page */}
        <div className="cozy-ambient-layer" aria-hidden="true">
          <div className="cozy-lamp-glow cozy-lamp-top-left" />
          <div className="cozy-lamp-glow cozy-lamp-top-right" />
          <div className="cozy-lamp-glow cozy-lamp-bottom" />
        </div>

        {/* Visible floating fireflies along the screen edges (never blocks clicks) */}
        <div className="cozy-foreground-twinkles" aria-hidden="true">
          {FOREGROUND_FIREFLIES.map((dot, idx) => (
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

        {/* Top illustrated fairy-light garland with botanical vine leaves */}
        <div className="cozy-garland-bar" aria-hidden="true">
          <svg
            viewBox="0 0 500 44"
            preserveAspectRatio="none"
            className="cozy-garland-svg"
          >
            <defs>
              <radialGradient id="cozyBulbHaloWarm" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffd77d" stopOpacity="0.72" />
                <stop offset="55%" stopColor="#ffae52" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#ffae52" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Draped bronze fairy-light cord */}
            <path
              d="M 0 3 Q 82 22 172 7 Q 270 24 374 7 Q 438 20 500 4"
              fill="none"
              stroke="#78564b"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {/* Tiny cozy leaves tucked onto the cord */}
            <ellipse cx="49" cy="14" rx="5.5" ry="2.6" transform="rotate(24 49 14)" fill="#88b062" stroke="#472a22" strokeWidth="1" />
            <ellipse cx="147" cy="11" rx="5" ry="2.4" transform="rotate(-18 147 11)" fill="#9ac472" stroke="#472a22" strokeWidth="1" />
            <ellipse cx="298" cy="17" rx="5.5" ry="2.5" transform="rotate(14 298 17)" fill="#88b062" stroke="#472a22" strokeWidth="1" />
            <ellipse cx="445" cy="14" rx="5" ry="2.4" transform="rotate(-20 445 14)" fill="#9ac472" stroke="#472a22" strokeWidth="1" />

            {FAIRY_BULBS.map((b, i) => (
              <g
                key={i}
                className="cozy-bulb-group"
                style={{
                  animationDelay: b.delay,
                  animationDuration: b.duration,
                }}
              >
                <circle cx={b.cx} cy={b.cy + 4.5} r="15" fill="url(#cozyBulbHaloWarm)" />
                <rect x={b.cx - 2} y={b.cy - 2} width="4" height="3.2" rx="1" fill="#7c5a4f" />
                <ellipse
                  cx={b.cx}
                  cy={b.cy + 4.5}
                  rx="3.4"
                  ry="4.7"
                  fill={b.color}
                  stroke="#5d3b2e"
                  strokeWidth="1"
                />
                <circle cx={b.cx - 0.8} cy={b.cy + 3.2} r="1" fill="#fffdf4" opacity="0.95" />
              </g>
            ))}
          </svg>
        </div>

        {/* Bottom-corner Cozy Mushroom Lamp & Potted Plant + Candle perched above bottom nav */}
        {!hideCornerProps && (
          <div className="cozy-corner-shelf" aria-hidden="true">
            {/* Left: Warm Glowing Cozy Mushroom Lamp */}
            <svg
              className="cozy-prop cozy-prop-left"
              width="52"
              height="56"
              viewBox="0 0 56 60"
              fill="none"
            >
              <defs>
                <radialGradient id="cozyMushroomGlow" cx="50%" cy="46%" r="50%">
                  <stop offset="0%" stopColor="#ffd77d" stopOpacity="0.65" />
                  <stop offset="55%" stopColor="#ffae52" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#ffae52" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* Soft warm lamp halo */}
              <circle cx="28" cy="27" r="26" fill="url(#cozyMushroomGlow)" className="cozy-prop-glow" />
              {/* Wooden/ceramic lamp stem */}
              <path
                d="M22 33 H34 L36 53 C36 55.2 34 57 31.5 57 H24.5 C22 57 20 55.2 20 53 Z"
                fill="#f0dfc2"
                stroke="#582b27"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Warm inner under-glow */}
              <ellipse cx="28" cy="33" rx="14" ry="4" fill="#ffe194" />
              {/* Cozy terracotta mushroom lampshade */}
              <path
                d="M9 33 C9 18 17.5 11 28 11 C38.5 11 47 18 47 33 C41 35.2 15 35.2 9 33 Z"
                fill="#e2835c"
                stroke="#582b27"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Cute creamy spots on shade */}
              <circle cx="20" cy="21" r="2.6" fill="#fff2d2" opacity="0.9" />
              <circle cx="34" cy="19" r="3.2" fill="#fff2d2" opacity="0.9" />
              <circle cx="39" cy="27" r="2" fill="#fff2d2" opacity="0.85" />
              {/* Tiny pull cord */}
              <line x1="33" y1="34" x2="33" y2="43" stroke="#582b27" strokeWidth="1.6" />
              <circle cx="33" cy="44" r="2" fill="#f6c768" stroke="#582b27" strokeWidth="1.3" />
            </svg>

            {/* Right: Cozy Potted Sprout Plant + Little Glowing Candle */}
            <svg
              className="cozy-prop cozy-prop-right"
              width="58"
              height="54"
              viewBox="0 0 64 58"
              fill="none"
            >
              {/* Little glowing candle jar */}
              <circle cx="15" cy="34" r="13" fill="rgba(255, 208, 108, 0.28)" className="cozy-prop-glow" />
              <path
                d="M15 24 C17.5 27.5 18 30.2 15 32.5 C12 30.2 12.5 27.5 15 24 Z"
                fill="#ffd86e"
                stroke="#582b27"
                strokeWidth="1.4"
              />
              <rect x="9" y="34" width="12" height="19" rx="3.5" fill="#fff3d8" stroke="#582b27" strokeWidth="2.2" />
              <rect x="9" y="42" width="12" height="11" rx="2" fill="#f3b671" stroke="#582b27" strokeWidth="1.8" />

              {/* Potted cozy plant */}
              {/* Leaves */}
              <path
                d="M42 32 C34 25 32 14 39 10 C45 14 46 24 42 32 Z"
                fill="#9ac96b"
                stroke="#582b27"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M43 32 C50 26 57 18 53 13 C47 14 43 22 43 32 Z"
                fill="#7eb056"
                stroke="#582b27"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M41 33 C34 31 28 24 31 19 C36 19 40 26 41 33 Z"
                fill="#b4db7e"
                stroke="#582b27"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              {/* Terracotta pot */}
              <path
                d="M31 35 H55 L52 53 C51.6 54.8 50.2 56 48.4 56 H37.6 C35.8 56 34.4 54.8 34 53 Z"
                fill="#cf7858"
                stroke="#582b27"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <rect x="29" y="31" width="28" height="6" rx="2.5" fill="#de8c68" stroke="#582b27" strokeWidth="2.3" />
            </svg>
          </div>
        )}
      </>
    );
  }

  // ==================== COZY LIGHT (Pastell-Wolken, Funkeln, Pflanzen & Teetasse) ====================
  return (
    <>
      {/* Soft pastel sky background clouds */}
      <div className="cozy-ambient-layer cozy-ambient-light" aria-hidden="true">
        <div className="cozy-cloud cozy-cloud-1" />
        <div className="cozy-cloud cozy-cloud-2" />
        <div className="cozy-cloud cozy-cloud-3" />
      </div>

      {/* Top Illustrated Pastel Cloud & Sun Trim — clearly visible on phones! */}
      <div className="cozy-sky-banner" aria-hidden="true">
        <svg
          viewBox="0 0 420 38"
          preserveAspectRatio="none"
          className="cozy-sky-banner-svg"
        >
          {/* Peeking warm pastel sun on top right */}
          <circle cx="364" cy="4" r="14" fill="#fde073" stroke="#582b27" strokeWidth="2" />
          <line x1="344" y1="7" x2="338" y2="9" stroke="#d99a32" strokeWidth="2" strokeLinecap="round" />
          <line x1="353" y1="21" x2="350" y2="26" stroke="#d99a32" strokeWidth="2" strokeLinecap="round" />
          <line x1="374" y1="21" x2="377" y2="26" stroke="#d99a32" strokeWidth="2" strokeLinecap="round" />

          {/* Left fluffy Focus-Friend cloud */}
          <path
            d="M -6 -2 H 104 C 102 10 92 16 80 15 C 74 23 58 25 48 18 C 38 25 18 24 12 15 C 2 16 -4 10 -6 -2 Z"
            fill="#ffffff"
            stroke="#582b27"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Center-right mini puff cloud */}
          <path
            d="M 218 -2 H 294 C 292 8 283 13 274 12 C 268 19 254 20 246 13 C 237 18 224 15 218 -2 Z"
            fill="#fffdf6"
            stroke="#582b27"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />

          {/* Right corner puff cloud */}
          <path
            d="M 358 -2 H 426 V 14 C 414 20 398 18 391 12 C 382 17 366 13 358 -2 Z"
            fill="#ffffff"
            stroke="#582b27"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Tiny hanging sprout/sparkle accents */}
          <path
            d="M156 6 L158 11 L163 13 L158 15 L156 20 L154 15 L149 13 L154 11 Z"
            fill="#ffe587"
            stroke="#582b27"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="192" cy="10" r="2.2" fill="#f7c6c7" stroke="#582b27" strokeWidth="1.1" />
        </svg>
      </div>

      {/* Visible twinkling hand-drawn sparkles around the screen edges */}
      <div className="cozy-foreground-twinkles" aria-hidden="true">
        {FOREGROUND_SPARKLES.map((sp, idx) => (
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
              d="M12 2 L14.6 9.4 L22 12 L14.6 14.6 L12 22 L9.4 14.6 L2 12 L9.4 9.4 Z"
              fill="#ffe484"
              stroke="#582b27"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        ))}
      </div>

      {/* Bottom-corner Illustrated Potted Plant & Cozy Tea Mug + Succulent */}
      {!hideCornerProps && (
        <div className="cozy-corner-shelf" aria-hidden="true">
          {/* Left: Focus-Friend-style Potted Sprout Plant */}
          <svg
            className="cozy-prop cozy-prop-left"
            width="50"
            height="54"
            viewBox="0 0 54 58"
            fill="none"
          >
            {/* Leaves & cute flower bud */}
            <path
              d="M27 32 C18 25 14 14 21 9 C27 12 30 22 27 32 Z"
              fill="#b5d86e"
              stroke="#582b27"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path
              d="M28 32 C36 26 44 17 39 11 C32 13 28 21 28 32 Z"
              fill="#8ec05a"
              stroke="#582b27"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path
              d="M25 33 C17 32 10 26 13 20 C19 19 24 26 25 33 Z"
              fill="#c9e386"
              stroke="#582b27"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Tiny pink blossom dot */}
            <circle cx="29" cy="11" r="3.6" fill="#f7b2b7" stroke="#582b27" strokeWidth="1.8" />
            <circle cx="29" cy="11" r="1.2" fill="#ffe57f" />
            {/* Terracotta pot */}
            <path
              d="M15 35 H39 L36 53 C35.6 54.8 34.2 56 32.4 56 H21.6 C19.8 56 18.4 54.8 18 53 Z"
              fill="#d6805c"
              stroke="#582b27"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <rect x="13" y="31" width="28" height="6" rx="2.5" fill="#e59470" stroke="#582b27" strokeWidth="2.4" />
          </svg>

          {/* Right: Steaming Cozy Tea Cup + Mini Cactus */}
          <svg
            className="cozy-prop cozy-prop-right"
            width="58"
            height="54"
            viewBox="0 0 64 58"
            fill="none"
          >
            {/* Gentle rising steam curls */}
            <path
              d="M17 26 C14 22 20 19 17 15"
              stroke="#8c6860"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="cozy-steam"
            />
            <path
              d="M24 25 C21 21 27 18 24 14"
              stroke="#8c6860"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="cozy-steam cozy-steam-2"
            />
            {/* Mug handle */}
            <path
              d="M28 36 C33.5 36 34 46 28 46"
              stroke="#582b27"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            />
            {/* Pastel sky-blue mug body */}
            <rect x="8" y="31" width="21" height="23" rx="6" fill="#a2dbe6" stroke="#582b27" strokeWidth="2.3" />
            {/* Tiny smiling heart on mug */}
            <path
              d="M18.5 46 C18.5 46 14.5 43.4 14.5 40.9 C14.5 39.6 15.5 38.7 16.7 38.7 C17.5 38.7 18.1 39.2 18.5 39.8 C18.9 39.2 19.5 38.7 20.3 38.7 C21.5 38.7 22.5 39.6 22.5 40.9 C22.5 43.4 18.5 46 18.5 46 Z"
              fill="#f39a8e"
              stroke="#582b27"
              strokeWidth="1.2"
            />

            {/* Mini Potted Succulent next to mug */}
            <ellipse cx="48" cy="29" rx="7.5" ry="10" fill="#9bc96d" stroke="#582b27" strokeWidth="2.2" />
            <ellipse cx="42" cy="32" rx="4.5" ry="6.5" transform="rotate(-24 42 32)" fill="#b7dc7e" stroke="#582b27" strokeWidth="2" />
            <ellipse cx="54" cy="32" rx="4.5" ry="6.5" transform="rotate(24 54 32)" fill="#88b85c" stroke="#582b27" strokeWidth="2" />
            <circle cx="48" cy="18.5" r="2.6" fill="#ffe175" stroke="#582b27" strokeWidth="1.5" />
            <path
              d="M39 38 H57 L55 53 C54.7 54.4 53.6 55.4 52.2 55.4 H43.8 C42.4 55.4 41.3 54.4 41 53 Z"
              fill="#e4b06b"
              stroke="#582b27"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <rect x="37.5" y="35" width="21" height="5" rx="2" fill="#f0c27d" stroke="#582b27" strokeWidth="2.2" />
          </svg>
        </div>
      )}
    </>
  );
};
