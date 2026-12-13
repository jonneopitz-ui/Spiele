import React from 'react';
import type { DesignStyle } from '../core/cozyTheme';

export type KnownGameIconKey =
  | 'flip7'
  | 'flip7-fies'
  | 'dalmuti'
  | 'skat'
  | 'doppelkopf'
  | 'generic';

interface GameIconProps {
  gameId: string;
  gameName?: string;
  designStyle?: DesignStyle;
  resolvedTheme?: 'dark' | 'light';
  size?: number;
  className?: string;
}

export function resolveGameIconKey(gameId: string, gameName?: string): KnownGameIconKey {
  const norm = `${gameId} ${gameName ?? ''}`.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (norm.includes('fies') || norm.includes('vengeance') || norm.includes('evil')) {
    return 'flip7-fies';
  }
  if (norm.includes('flip7') || norm === 'flip') {
    return 'flip7';
  }
  if (norm.includes('dalmuti')) {
    return 'dalmuti';
  }
  if (norm.includes('skat')) {
    return 'skat';
  }
  if (norm.includes('doppel') || norm.includes('doko')) {
    return 'doppelkopf';
  }
  return 'generic';
}

export const GAME_ICON_SHOWCASE: readonly {
  id: KnownGameIconKey;
  label: string;
}[] = [
  { id: 'flip7', label: 'Flip 7' },
  { id: 'flip7-fies', label: 'Echt fies' },
  { id: 'dalmuti', label: 'Dalmuti' },
  { id: 'skat', label: 'Skat' },
  { id: 'doppelkopf', label: 'Doko' },
];

export const GameIcon: React.FC<GameIconProps> = ({
  gameId,
  gameName,
  designStyle = 'minimal',
  resolvedTheme = 'dark',
  size = 36,
  className = '',
}) => {
  const key = resolveGameIconKey(gameId, gameName);
  const isCozy = designStyle === 'cozy';
  const isDark = resolvedTheme === 'dark';

  // Outline & surface colors adapt cleanly between Minimal, Cozy Light, and Cozy Dark
  const ink = isCozy ? (isDark ? '#3a221b' : '#582b27') : isDark ? '#e2e8f0' : '#1e293b';
  const cozyStroke = isCozy ? (isDark ? '#f2be66' : '#582b27') : ink;
  const strokeW = isCozy ? 2.4 : 1.8;
  const cardBg = isCozy ? (isDark ? '#fff3d6' : '#fff9eb') : isDark ? '#1e293b' : '#ffffff';

  if (key === 'flip7') {
    const accent = isCozy ? (isDark ? '#8ed4dc' : '#8ed6e3') : '#0ea5e9';
    const numColor = isCozy ? '#4a2521' : isDark ? '#f8fafc' : '#0369a1';
    const starFill = isCozy ? '#f9d86c' : '#facc15';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isCozy && (
          <rect
            x="11"
            y="8"
            width="28"
            height="35"
            rx="7"
            transform="rotate(-7 25 25)"
            fill={isDark ? '#120a13' : '#582b27'}
            opacity={isDark ? 0.65 : 0.9}
          />
        )}
        {/* Back tilted card */}
        <rect
          x="8"
          y="9"
          width="24"
          height="32"
          rx="6"
          transform="rotate(-11 20 25)"
          fill={isCozy ? '#c7de7d' : isDark ? '#0f172a' : '#e0f2fe'}
          stroke={isCozy ? cozyStroke : '#38bdf8'}
          strokeWidth={strokeW}
        />
        {/* Front hero card */}
        <rect
          x="13"
          y="7"
          width="26"
          height="34"
          rx="6.5"
          transform="rotate(4 26 24)"
          fill={isCozy ? accent : cardBg}
          stroke={isCozy ? cozyStroke : accent}
          strokeWidth={strokeW}
        />
        {/* Inner cream frame on cozy card */}
        {isCozy && (
          <rect
            x="16.5"
            y="10.5"
            width="19"
            height="27"
            rx="4"
            transform="rotate(4 26 24)"
            fill="#fff9eb"
            stroke="#582b27"
            strokeWidth="1.4"
          />
        )}
        {/* Bold stylized 7 */}
        <path
          d="M20 17.5 H32 L24.5 32.5"
          stroke={numColor}
          strokeWidth={isCozy ? 4 : 3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Flip sparkle */}
        <path
          d="M39 7 L40.3 10.7 L44 12 L40.3 13.3 L39 17 L37.7 13.3 L34 12 L37.7 10.7 Z"
          fill={starFill}
          stroke={isCozy ? '#582b27' : 'none'}
          strokeWidth={isCozy ? 1.3 : 0}
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (key === 'flip7-fies') {
    const flame = isCozy ? '#de7160' : '#ef4444';
    const hornFill = isCozy ? '#c44d43' : '#dc2626';
    const numColor = isCozy ? '#fff9eb' : isDark ? '#fef2f2' : '#b91c1c';
    const spark = isCozy ? '#fbd36a' : '#f59e0b';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {/* Cheeky little devil horns popping above the card */}
        <path
          d="M15 13 C12 7 15 4 19 8 C19.5 10 19.5 11.5 19.5 13 Z"
          fill={hornFill}
          stroke={isCozy ? cozyStroke : hornFill}
          strokeWidth={isCozy ? 2 : 1.5}
          strokeLinejoin="round"
        />
        <path
          d="M33 13 C36 7 33 4 29 8 C28.5 10 28.5 11.5 28.5 13 Z"
          fill={hornFill}
          stroke={isCozy ? cozyStroke : hornFill}
          strokeWidth={isCozy ? 2 : 1.5}
          strokeLinejoin="round"
        />
        {isCozy && (
          <rect
            x="12"
            y="12.5"
            width="25"
            height="32"
            rx="6.5"
            fill={isDark ? '#120a13' : '#582b27'}
            opacity={isDark ? 0.65 : 0.9}
          />
        )}
        {/* Main mischievous card */}
        <rect
          x="11"
          y="10"
          width="26"
          height="32"
          rx="6.5"
          fill={isCozy ? flame : cardBg}
          stroke={isCozy ? cozyStroke : flame}
          strokeWidth={strokeW}
        />
        {/* Stylized 7 */}
        <path
          d="M18.5 19.5 H30 L22.5 34"
          stroke={numColor}
          strokeWidth={isCozy ? 4 : 3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Little lightning spark */}
        <path
          d="M39 24 L34 31 H38.5 L36.5 38 L43 29.5 H38.5 Z"
          fill={spark}
          stroke={isCozy ? '#582b27' : 'none'}
          strokeWidth={isCozy ? 1.4 : 0}
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (key === 'dalmuti') {
    const crownGold = isCozy ? '#f6d167' : '#eab308';
    const bandFill = isCozy ? '#e59a54' : '#ca8a04';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isCozy && (
          <path
            d="M8.5 36.5 L11.5 18.5 L19.5 25 L24.5 13.5 L29.5 25 L37.5 18.5 L40.5 36.5 Z"
            fill={isDark ? '#120a13' : '#582b27'}
            opacity={isDark ? 0.65 : 0.9}
          />
        )}
        {/* Royal Dalmuti Crown */}
        <path
          d="M8 34 L11 16.5 L19 23 L24 12 L29 23 L37 16.5 L40 34 Z"
          fill={crownGold}
          stroke={isCozy ? cozyStroke : '#a16207'}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
        {/* Crown base band */}
        <rect
          x="8"
          y="33"
          width="32"
          height="6.5"
          rx="3"
          fill={bandFill}
          stroke={isCozy ? cozyStroke : '#a16207'}
          strokeWidth={strokeW}
        />
        {/* Crown pearls */}
        <circle cx="11" cy="14" r="2.6" fill="#fff7d6" stroke={isCozy ? cozyStroke : '#a16207'} strokeWidth="1.6" />
        <circle cx="24" cy="9.5" r="3" fill="#fff7d6" stroke={isCozy ? cozyStroke : '#a16207'} strokeWidth="1.6" />
        <circle cx="37" cy="14" r="2.6" fill="#fff7d6" stroke={isCozy ? cozyStroke : '#a16207'} strokeWidth="1.6" />
        {/* Jewels on band */}
        <circle cx="16" cy="36.2" r="1.8" fill={isCozy ? '#97d8e5' : '#38bdf8'} />
        <circle cx="24" cy="36.2" r="2.1" fill={isCozy ? '#de7160' : '#ef4444'} />
        <circle cx="32" cy="36.2" r="1.8" fill={isCozy ? '#b8d36b' : '#22c55e'} />
      </svg>
    );
  }

  if (key === 'skat') {
    const heartFill = isCozy ? '#de7160' : '#ef4444';
    const clubFill = isCozy ? '#4d6f3d' : isDark ? '#e2e8f0' : '#0f172a';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {/* Left card with Heart */}
        <g transform="rotate(-12 18 25)">
          <rect
            x="7"
            y="10"
            width="22"
            height="30"
            rx="5.5"
            fill={isCozy ? '#fde9c9' : cardBg}
            stroke={isCozy ? cozyStroke : '#64748b'}
            strokeWidth={strokeW}
          />
          <path
            d="M18 29 C18 29 12.5 25.4 12.5 21.8 C12.5 19.9 14 18.6 15.6 18.6 C16.7 18.6 17.5 19.2 18 20 C18.5 19.2 19.3 18.6 20.4 18.6 C22 18.6 23.5 19.9 23.5 21.8 C23.5 25.4 18 29 18 29 Z"
            fill={heartFill}
          />
        </g>
        {/* Right card with Kreuz (Club) */}
        <g transform="rotate(10 30 25)">
          {isCozy && (
            <rect
              x="20"
              y="11"
              width="22"
              height="30"
              rx="5.5"
              fill={isDark ? '#120a13' : '#582b27'}
              opacity={isDark ? 0.6 : 0.85}
            />
          )}
          <rect
            x="19"
            y="9"
            width="22"
            height="30"
            rx="5.5"
            fill={cardBg}
            stroke={isCozy ? cozyStroke : isDark ? '#94a3b8' : '#334155'}
            strokeWidth={strokeW}
          />
          {/* Club leaves */}
          <circle cx="30" cy="20" r="3.4" fill={clubFill} />
          <circle cx="26.8" cy="24.4" r="3.3" fill={clubFill} />
          <circle cx="33.2" cy="24.4" r="3.3" fill={clubFill} />
          <path d="M29.2 25 L27.5 30.2 H32.5 L30.8 25 Z" fill={clubFill} />
        </g>
      </svg>
    );
  }

  if (key === 'doppelkopf') {
    const cardA = isCozy ? '#f8df96' : isDark ? '#1e293b' : '#fef3c7';
    const cardB = isCozy ? '#d6e9a6' : cardBg;
    const clubDark = isCozy ? '#4a2521' : isDark ? '#f8fafc' : '#1e293b';
    const foxColor = isCozy ? '#de7c4a' : '#f97316';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {/* Left Queen / Kreuz-Dame Card */}
        <rect
          x="6"
          y="10"
          width="21"
          height="29"
          rx="5.5"
          transform="rotate(-8 16 24)"
          fill={cardA}
          stroke={isCozy ? cozyStroke : '#d97706'}
          strokeWidth={strokeW}
        />
        {/* Right Queen / Kreuz-Dame Card (Twin!) */}
        <rect
          x="21"
          y="10"
          width="21"
          height="29"
          rx="5.5"
          transform="rotate(8 32 24)"
          fill={cardB}
          stroke={isCozy ? cozyStroke : '#6366f1'}
          strokeWidth={strokeW}
        />
        {/* Twin mini crowns on top of the cards */}
        <path
          d="M11 19 L12.5 14 L15.5 16.5 L18.5 14 L20 19 Z"
          fill={foxColor}
          stroke={isCozy ? '#582b27' : 'none'}
          strokeWidth={isCozy ? 1.2 : 0}
          strokeLinejoin="round"
        />
        <path
          d="M28 19 L29.5 14 L32.5 16.5 L35.5 14 L37 19 Z"
          fill={foxColor}
          stroke={isCozy ? '#582b27' : 'none'}
          strokeWidth={isCozy ? 1.2 : 0}
          strokeLinejoin="round"
        />
        {/* Central bold Kreuz emblem bridging the twin cards */}
        <circle cx="24" cy="24.5" r="3.4" fill={clubDark} />
        <circle cx="20.6" cy="28.8" r="3.3" fill={clubDark} />
        <circle cx="27.4" cy="28.8" r="3.3" fill={clubDark} />
        <path d="M23.1 29.2 L21.4 34.5 H26.6 L24.9 29.2 Z" fill={clubDark} />
      </svg>
    );
  }

  // Fallback generic board/card game icon
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`game-icon-svg ${className}`.trim()}
      aria-hidden="true"
    >
      <rect
        x="10"
        y="10"
        width="28"
        height="28"
        rx="7"
        fill={cardBg}
        stroke={isCozy ? cozyStroke : ink}
        strokeWidth={strokeW}
      />
      <circle cx="19" cy="19" r="2.6" fill={ink} />
      <circle cx="29" cy="19" r="2.6" fill={ink} />
      <circle cx="24" cy="24" r="2.6" fill={ink} />
      <circle cx="19" cy="29" r="2.6" fill={ink} />
      <circle cx="29" cy="29" r="2.6" fill={ink} />
    </svg>
  );
};
