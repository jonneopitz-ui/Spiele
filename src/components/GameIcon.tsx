import React from 'react';
import type { DesignStyle } from '../core/cozyTheme';

export type KnownGameIconKey =
  | 'flip7'
  | 'flip7-fies'
  | 'dalmuti'
  | 'skat'
  | 'doppelkopf'
  | 'werwolf'
  | 'codenames'
  | 'activity'
  | 'wizard'
  | 'seven-wonders'
  | 'chess'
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
  if (norm.includes('werwolf') || norm.includes('wolf')) {
    return 'werwolf';
  }
  if (norm.includes('codename')) {
    return 'codenames';
  }
  if (norm.includes('activity') || norm.includes('aktivity')) {
    return 'activity';
  }
  if (norm.includes('wizard')) {
    return 'wizard';
  }
  if (norm.includes('wonder') || norm.includes('7w')) {
    return 'seven-wonders';
  }
  if (norm.includes('chess') || norm.includes('schach')) {
    return 'chess';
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
  { id: 'werwolf', label: 'Werwolf' },
  { id: 'codenames', label: 'Codenames' },
  { id: 'activity', label: 'Activity' },
  { id: 'wizard', label: 'Wizard' },
  { id: 'seven-wonders', label: '7 Wonders' },
  { id: 'chess', label: 'Schach' },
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
  const isSteampunk = designStyle === 'steampunk';
  const isCyberpunk = designStyle === 'cyberpunk';
  const isIllustrated = designStyle !== 'minimal';
  const isDark = resolvedTheme === 'dark';

  const ink = isCozy
    ? isDark
      ? '#3a221b'
      : '#582b27'
    : isSteampunk
    ? isDark
      ? '#f7e6c4'
      : '#3e2313'
    : isCyberpunk
    ? isDark
      ? '#e2f8ff'
      : '#0f172a'
    : isDark
    ? '#e2e8f0'
    : '#1e293b';

  const outlineStroke = isCozy
    ? isDark
      ? '#f2be66'
      : '#582b27'
    : isSteampunk
    ? isDark
      ? '#d99b43'
      : '#5c3419'
    : isCyberpunk
    ? '#22d3ee'
    : ink;

  const strokeW = isIllustrated ? 2.3 : 1.8;
  const cardBg = isCozy
    ? isDark
      ? '#fff3d6'
      : '#fff9eb'
    : isSteampunk
    ? isDark
      ? '#2f2016'
      : '#fbf0d8'
    : isCyberpunk
    ? isDark
      ? '#111632'
      : '#f0faff'
    : isDark
    ? '#1e293b'
    : '#ffffff';

  const shadowFill = isCozy
    ? isDark
      ? '#120a13'
      : '#582b27'
    : isSteampunk
    ? '#1a0e07'
    : isCyberpunk
    ? '#ec4899'
    : 'none';

  if (key === 'flip7') {
    const backFill = isCozy
      ? '#c7de7d'
      : isSteampunk
      ? isDark
        ? '#5b3a22'
        : '#dec498'
      : isCyberpunk
      ? '#1e1345'
      : isDark
      ? '#0f172a'
      : '#e0f2fe';
    const frontFill = isCozy
      ? isDark
        ? '#8ed4dc'
        : '#8ed6e3'
      : isSteampunk
      ? isDark
        ? '#c7883b'
        : '#e7c17c'
      : isCyberpunk
      ? isDark
        ? '#0f1d3a'
        : '#e0f7ff'
      : cardBg;
    const numColor = isCozy
      ? '#4a2521'
      : isSteampunk
      ? '#3a1e0e'
      : isCyberpunk
      ? isDark
        ? '#22d3ee'
        : '#0284c7'
      : isDark
      ? '#f8fafc'
      : '#0369a1';
    const starFill = isCozy
      ? '#f9d86c'
      : isSteampunk
      ? '#fde047'
      : isCyberpunk
      ? '#f43f8e'
      : '#facc15';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isIllustrated && (
          <rect
            x="11"
            y="8"
            width="28"
            height="35"
            rx="7"
            transform="rotate(-7 25 25)"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.35 : isDark ? 0.65 : 0.85}
          />
        )}
        <rect
          x="8"
          y="9"
          width="24"
          height="32"
          rx="6"
          transform="rotate(-11 20 25)"
          fill={backFill}
          stroke={isCyberpunk ? '#ec4899' : isIllustrated ? outlineStroke : '#38bdf8'}
          strokeWidth={strokeW}
        />
        <rect
          x="13"
          y="7"
          width="26"
          height="34"
          rx="6.5"
          transform="rotate(4 26 24)"
          fill={frontFill}
          stroke={isIllustrated ? outlineStroke : '#0ea5e9'}
          strokeWidth={strokeW}
        />
        {(isCozy || isSteampunk) && (
          <rect
            x="16.5"
            y="10.5"
            width="19"
            height="27"
            rx="4"
            transform="rotate(4 26 24)"
            fill={isSteampunk ? '#fbf0d8' : '#fff9eb'}
            stroke={isSteampunk ? '#5c3419' : '#582b27'}
            strokeWidth="1.4"
          />
        )}
        <path
          d="M20 17.5 H32 L24.5 32.5"
          stroke={numColor}
          strokeWidth={isIllustrated ? 4 : 3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M39 7 L40.3 10.7 L44 12 L40.3 13.3 L39 17 L37.7 13.3 L34 12 L37.7 10.7 Z"
          fill={starFill}
          stroke={isCozy || isSteampunk ? '#582b27' : 'none'}
          strokeWidth={isCozy || isSteampunk ? 1.2 : 0}
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (key === 'flip7-fies') {
    const flame = isCozy
      ? '#de7160'
      : isSteampunk
      ? '#a83c28'
      : isCyberpunk
      ? isDark
        ? '#2a0f2e'
        : '#ffe4f2'
      : '#ef4444';
    const hornFill = isCozy
      ? '#c44d43'
      : isSteampunk
      ? '#d9822b'
      : isCyberpunk
      ? '#f43f8e'
      : '#dc2626';
    const numColor = isCozy || isSteampunk
      ? '#fff9eb'
      : isCyberpunk
      ? isDark
        ? '#f43f8e'
        : '#be185d'
      : isDark
      ? '#fef2f2'
      : '#b91c1c';
    const spark = isCyberpunk ? '#22d3ee' : isCozy ? '#fbd36a' : '#f59e0b';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        <path
          d="M15 13 C12 7 15 4 19 8 C19.5 10 19.5 11.5 19.5 13 Z"
          fill={hornFill}
          stroke={isIllustrated ? outlineStroke : hornFill}
          strokeWidth={isIllustrated ? 1.9 : 1.5}
          strokeLinejoin="round"
        />
        <path
          d="M33 13 C36 7 33 4 29 8 C28.5 10 28.5 11.5 28.5 13 Z"
          fill={hornFill}
          stroke={isIllustrated ? outlineStroke : hornFill}
          strokeWidth={isIllustrated ? 1.9 : 1.5}
          strokeLinejoin="round"
        />
        {isIllustrated && (
          <rect
            x="12"
            y="12.5"
            width="25"
            height="32"
            rx="6.5"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.35 : isDark ? 0.65 : 0.85}
          />
        )}
        <rect
          x="11"
          y="10"
          width="26"
          height="32"
          rx="6.5"
          fill={isIllustrated ? flame : cardBg}
          stroke={isCyberpunk ? '#f43f8e' : isIllustrated ? outlineStroke : flame}
          strokeWidth={strokeW}
        />
        <path
          d="M18.5 19.5 H30 L22.5 34"
          stroke={numColor}
          strokeWidth={isIllustrated ? 4 : 3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M39 24 L34 31 H38.5 L36.5 38 L43 29.5 H38.5 Z"
          fill={spark}
          stroke={isCozy || isSteampunk ? '#582b27' : 'none'}
          strokeWidth={isCozy || isSteampunk ? 1.3 : 0}
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (key === 'dalmuti') {
    const crownGold = isCozy
      ? '#f6d167'
      : isSteampunk
      ? '#d89a42'
      : isCyberpunk
      ? '#facc15'
      : '#eab308';
    const bandFill = isCozy
      ? '#e59a54'
      : isSteampunk
      ? '#9e5c24'
      : isCyberpunk
      ? '#ec4899'
      : '#ca8a04';
    const crownStroke = isCyberpunk
      ? '#22d3ee'
      : isIllustrated
      ? outlineStroke
      : '#a16207';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isIllustrated && (
          <path
            d="M8.5 36.5 L11.5 18.5 L19.5 25 L24.5 13.5 L29.5 25 L37.5 18.5 L40.5 36.5 Z"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.35 : isDark ? 0.65 : 0.85}
          />
        )}
        <path
          d="M8 34 L11 16.5 L19 23 L24 12 L29 23 L37 16.5 L40 34 Z"
          fill={crownGold}
          stroke={crownStroke}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
        <rect
          x="8"
          y="33"
          width="32"
          height="6.5"
          rx="3"
          fill={bandFill}
          stroke={crownStroke}
          strokeWidth={strokeW}
        />
        <circle cx="11" cy="14" r="2.6" fill="#fff7d6" stroke={crownStroke} strokeWidth="1.6" />
        <circle cx="24" cy="9.5" r="3" fill="#fff7d6" stroke={crownStroke} strokeWidth="1.6" />
        <circle cx="37" cy="14" r="2.6" fill="#fff7d6" stroke={crownStroke} strokeWidth="1.6" />
        <circle cx="16" cy="36.2" r="1.8" fill={isCyberpunk ? '#22d3ee' : '#97d8e5'} />
        <circle cx="24" cy="36.2" r="2.1" fill={isCyberpunk ? '#facc15' : '#de7160'} />
        <circle cx="32" cy="36.2" r="1.8" fill={isCyberpunk ? '#a855f7' : '#b8d36b'} />
      </svg>
    );
  }

  if (key === 'skat') {
    const leftCardFill = isCozy
      ? '#fde9c9'
      : isSteampunk
      ? isDark
        ? '#482e1d'
        : '#f2dfb8'
      : isCyberpunk
      ? isDark
        ? '#1a113b'
        : '#f5e8ff'
      : cardBg;
    const heartFill = isCyberpunk ? '#f43f8e' : isSteampunk ? '#c2412d' : isCozy ? '#de7160' : '#ef4444';
    const clubFill = isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#f0c471'
        : '#4a2915'
      : isCozy
      ? '#4d6f3d'
      : isDark
      ? '#e2e8f0'
      : '#0f172a';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        <g transform="rotate(-12 18 25)">
          <rect
            x="7"
            y="10"
            width="22"
            height="30"
            rx="5.5"
            fill={leftCardFill}
            stroke={isCyberpunk ? '#ec4899' : isIllustrated ? outlineStroke : '#64748b'}
            strokeWidth={strokeW}
          />
          <path
            d="M18 29 C18 29 12.5 25.4 12.5 21.8 C12.5 19.9 14 18.6 15.6 18.6 C16.7 18.6 17.5 19.2 18 20 C18.5 19.2 19.3 18.6 20.4 18.6 C22 18.6 23.5 19.9 23.5 21.8 C23.5 25.4 18 29 18 29 Z"
            fill={heartFill}
          />
        </g>
        <g transform="rotate(10 30 25)">
          {isIllustrated && (
            <rect
              x="20"
              y="11"
              width="22"
              height="30"
              rx="5.5"
              fill={shadowFill}
              opacity={isCyberpunk ? 0.35 : isDark ? 0.6 : 0.85}
            />
          )}
          <rect
            x="19"
            y="9"
            width="22"
            height="30"
            rx="5.5"
            fill={cardBg}
            stroke={isIllustrated ? outlineStroke : isDark ? '#94a3b8' : '#334155'}
            strokeWidth={strokeW}
          />
          <circle cx="30" cy="20" r="3.4" fill={clubFill} />
          <circle cx="26.8" cy="24.4" r="3.3" fill={clubFill} />
          <circle cx="33.2" cy="24.4" r="3.3" fill={clubFill} />
          <path d="M29.2 25 L27.5 30.2 H32.5 L30.8 25 Z" fill={clubFill} />
        </g>
      </svg>
    );
  }

  if (key === 'doppelkopf') {
    const cardA = isCozy
      ? '#f8df96'
      : isSteampunk
      ? isDark
        ? '#5b3921'
        : '#ecd09b'
      : isCyberpunk
      ? isDark
        ? '#1a123b'
        : '#fce7f3'
      : isDark
      ? '#1e293b'
      : '#fef3c7';
    const cardB = isCozy
      ? '#d6e9a6'
      : isSteampunk
      ? isDark
        ? '#334438'
        : '#dbe3c7'
      : isCyberpunk
      ? isDark
        ? '#0f223d'
        : '#e0f7ff'
      : cardBg;
    const clubDark = isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#f7d387'
        : '#3d2211'
      : isCozy
      ? '#4a2521'
      : isDark
      ? '#f8fafc'
      : '#1e293b';
    const foxColor = isCyberpunk ? '#ec4899' : isSteampunk ? '#d98a36' : isCozy ? '#de7c4a' : '#f97316';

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
          x="6"
          y="10"
          width="21"
          height="29"
          rx="5.5"
          transform="rotate(-8 16 24)"
          fill={cardA}
          stroke={isCyberpunk ? '#ec4899' : isIllustrated ? outlineStroke : '#d97706'}
          strokeWidth={strokeW}
        />
        <rect
          x="21"
          y="10"
          width="21"
          height="29"
          rx="5.5"
          transform="rotate(8 32 24)"
          fill={cardB}
          stroke={isCyberpunk ? '#22d3ee' : isIllustrated ? outlineStroke : '#6366f1'}
          strokeWidth={strokeW}
        />
        <path
          d="M11 19 L12.5 14 L15.5 16.5 L18.5 14 L20 19 Z"
          fill={foxColor}
          stroke={isCozy || isSteampunk ? '#582b27' : 'none'}
          strokeWidth={isCozy || isSteampunk ? 1.2 : 0}
          strokeLinejoin="round"
        />
        <path
          d="M28 19 L29.5 14 L32.5 16.5 L35.5 14 L37 19 Z"
          fill={foxColor}
          stroke={isCozy || isSteampunk ? '#582b27' : 'none'}
          strokeWidth={isCozy || isSteampunk ? 1.2 : 0}
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24.5" r="3.4" fill={clubDark} />
        <circle cx="20.6" cy="28.8" r="3.3" fill={clubDark} />
        <circle cx="27.4" cy="28.8" r="3.3" fill={clubDark} />
        <path d="M23.1 29.2 L21.4 34.5 H26.6 L24.9 29.2 Z" fill={clubDark} />
      </svg>
    );
  }

  if (key === 'werwolf') {
    const moonFill = isCozy
      ? '#fde68a'
      : isSteampunk
      ? isDark
        ? '#f2be5c'
        : '#38bdf8'
      : isCyberpunk
      ? isDark
        ? '#ec4899'
        : '#0891b2'
      : isDark
      ? '#fde68a'
      : '#c4b5fd';
    const skyBg = isCozy
      ? isDark
        ? '#31233c'
        : '#4c3a69'
      : isSteampunk
      ? isDark
        ? '#2a1b13'
        : '#f4eedf'
      : isCyberpunk
      ? isDark
        ? '#0d142c'
        : '#e6f5ff'
      : isDark
      ? '#1e1b4b'
      : '#ede9fe';
    const wolfFill = isCozy
      ? '#5b4363'
      : isSteampunk
      ? isDark
        ? '#704426'
        : '#2b3245'
      : isCyberpunk
      ? isDark
        ? '#18244a'
        : '#0f172a'
      : isDark
      ? '#0f172a'
      : '#312e81';
    const eyeGlow = isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#fde047'
        : '#38bdf8'
      : isCozy
      ? '#fef08a'
      : '#facc15';
    const badgeStroke = isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#d99b43'
        : '#c59b3e'
      : isCozy
      ? outlineStroke
      : '#7c3aed';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isIllustrated && (
          <circle
            cx="25"
            cy="26"
            r="19"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.3 : isDark ? 0.55 : 0.7}
          />
        )}
        {/* Night Medallion */}
        <circle
          cx="24"
          cy="24"
          r="19"
          fill={skyBg}
          stroke={badgeStroke}
          strokeWidth={strokeW}
        />
        {/* Full Moon behind wolf */}
        <circle
          cx="28.5"
          cy="17.5"
          r="9.2"
          fill={moonFill}
          stroke={isSteampunk && !isDark ? '#c59b3e' : 'none'}
          strokeWidth={isSteampunk && !isDark ? 1.4 : 0}
        />
        {/* Tiny night star / sparkle */}
        <circle cx="13.5" cy="14" r="1.5" fill={eyeGlow} />
        <circle cx="36" cy="28" r="1.2" fill={moonFill} opacity="0.8" />
        {/* Stylized Wolf Head & Howling Silhouette */}
        <path
          d="M11 36.5 L15.5 23 L14.5 15 L20.5 19.5 H25.5 L30.5 14.5 L30 22.5 L36.5 26.5 L32 30.5 L34.5 36.5 C31.5 39.2 27.8 41 24 41 C19 41 14.4 39.2 11 36.5 Z"
          fill={wolfFill}
          stroke={isCyberpunk ? '#22d3ee' : isSteampunk ? badgeStroke : isCozy ? '#fff9eb' : '#a78bfa'}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Glowing wolf eyes */}
        <polygon points="18.5,24.2 22.5,25.4 19.5,27" fill={eyeGlow} />
        <polygon points="28.2,24.2 24.4,25.4 27.2,27" fill={eyeGlow} />
        {/* Snout highlight */}
        <circle cx="31.5" cy="27.2" r="1.3" fill={isCyberpunk ? '#ec4899' : '#f8fafc'} />
      </svg>
    );
  }

  if (key === 'codenames') {
    const frameBg = isCozy
      ? isDark
        ? '#30232b'
        : '#fff8ea'
      : isSteampunk
      ? isDark
        ? '#261a12'
        : '#fcf8ec'
      : isCyberpunk
      ? isDark
        ? '#0c1329'
        : '#f0f9ff'
      : isDark
      ? '#131d33'
      : '#f8fafc';
    const frameStroke = isCyberpunk
      ? isDark
        ? '#22d3ee'
        : '#0891b2'
      : isSteampunk
      ? isDark
        ? '#d99b43'
        : '#c59b3e'
      : isCozy
      ? outlineStroke
      : isDark
      ? '#64748b'
      : '#334155';
    const redTile = isCozy
      ? '#f0746c'
      : isCyberpunk
      ? '#ec4899'
      : isSteampunk
      ? '#c84b31'
      : '#ef4444';
    const blueTile = isCozy
      ? '#6fb7db'
      : isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#4585a3'
        : '#0ea5e9'
      : '#3b82f6';
    const neutralTile = isCozy
      ? '#f5dc93'
      : isSteampunk
      ? '#e2c286'
      : isCyberpunk
      ? isDark
        ? '#334155'
        : '#cbd5e1'
      : '#d6c39e';
    const assassinTile = isCyberpunk
      ? '#090d1a'
      : isSteampunk
      ? '#1d120b'
      : '#111827';
    const lensRing = isCyberpunk
      ? '#facc15'
      : isSteampunk
      ? '#e6ad4e'
      : isCozy
      ? '#582b27'
      : isDark
      ? '#f8fafc'
      : '#0f172a';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isIllustrated && (
          <rect
            x="9"
            y="10"
            width="32"
            height="32"
            rx="8"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.3 : isDark ? 0.55 : 0.7}
          />
        )}
        {/* Keycard Dossier Frame */}
        <rect
          x="7"
          y="7"
          width="32"
          height="32"
          rx="7.5"
          fill={frameBg}
          stroke={frameStroke}
          strokeWidth={strokeW}
        />
        {/* 2x2 Secret Keycard Grid (Red, Blue, Neutral, Assassin) */}
        <rect x="11.5" y="11.5" width="10" height="10" rx="2.4" fill={redTile} />
        <rect x="24.5" y="11.5" width="10" height="10" rx="2.4" fill={blueTile} />
        <rect x="11.5" y="24.5" width="10" height="10" rx="2.4" fill={neutralTile} />
        <rect
          x="24.5"
          y="24.5"
          width="10"
          height="10"
          rx="2.4"
          fill={assassinTile}
          stroke="#ef4444"
          strokeWidth="1.1"
        />
        {/* Tiny Assassin X inside black tile */}
        <path
          d="M27.6 27.6 L31.4 31.4 M31.4 27.6 L27.6 31.4"
          stroke="#fca5a5"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Secret Agent Magnifying Glass Overlay */}
        <circle
          cx="32.5"
          cy="32.5"
          r="7.2"
          fill={isDark ? '#0f172a' : '#ffffff'}
          fillOpacity="0.72"
          stroke={lensRing}
          strokeWidth="2.3"
        />
        <line
          x1="37.8"
          y1="37.8"
          x2="42.5"
          y2="42.5"
          stroke={lensRing}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="30.5" cy="30.3" r="1.4" fill={isCyberpunk ? '#22d3ee' : '#ffffff'} opacity="0.85" />
      </svg>
    );
  }

  if (key === 'activity') {
    const boardBg = isCozy
      ? isDark
        ? '#33252c'
        : '#fff8ea'
      : isSteampunk
      ? isDark
        ? '#2a1c13'
        : '#fbf6e8'
      : isCyberpunk
      ? isDark
        ? '#0d142b'
        : '#ecfeff'
      : isDark
      ? '#162038'
      : '#fffbeb';
    const ringStroke = isCyberpunk
      ? isDark
        ? '#22d3ee'
        : '#0891b2'
      : isSteampunk
      ? isDark
        ? '#d99b43'
        : '#c59b3e'
      : isCozy
      ? outlineStroke
      : '#f59e0b';
    const bubbleFill = isCozy
      ? '#7cc6e8'
      : isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#4585a3'
        : '#38bdf8'
      : '#0ea5e9';
    const pencilFill = isCozy
      ? '#f7da7c'
      : isCyberpunk
      ? '#facc15'
      : isSteampunk
      ? '#e6ad4e'
      : '#f59e0b';
    const pantoFill = isCozy
      ? '#d8a8f0'
      : isCyberpunk
      ? '#ec4899'
      : isSteampunk
      ? '#c85a32'
      : '#a855f7';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isIllustrated && (
          <circle
            cx="25"
            cy="26"
            r="19"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.3 : isDark ? 0.55 : 0.7}
          />
        )}
        {/* Emblem Base */}
        <circle
          cx="24"
          cy="24"
          r="19"
          fill={boardBg}
          stroke={ringStroke}
          strokeWidth={strokeW}
        />
        {/* Speech Bubble (Erklären) top-left */}
        <path
          d="M11 16.5 C11 13.5 13.8 11.5 17.5 11.5 H22.5 C25.8 11.5 28 13.5 28 16.5 C28 19.3 25.8 21.2 22.5 21.2 H18.5 L14.2 24.4 V21.2 C12.2 20.6 11 18.8 11 16.5 Z"
          fill={bubbleFill}
          stroke={isIllustrated ? outlineStroke : '#0369a1'}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="16.5" cy="16.4" r="1.2" fill="#ffffff" />
        <circle cx="20" cy="16.4" r="1.2" fill="#ffffff" />
        <circle cx="23.5" cy="16.4" r="1.2" fill="#ffffff" />
        {/* Theater / Pantomime Star Mask bottom-left */}
        <circle
          cx="17"
          cy="32"
          r="6.2"
          fill={pantoFill}
          stroke={isIllustrated ? outlineStroke : '#7e22ce'}
          strokeWidth="1.5"
        />
        <circle cx="15" cy="30.8" r="1.05" fill="#ffffff" />
        <circle cx="19" cy="30.8" r="1.05" fill="#ffffff" />
        <path
          d="M14.6 33.4 Q17 35.6 19.4 33.4"
          stroke="#ffffff"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Diagonal Pencil (Zeichnen) right side */}
        <g transform="rotate(34 32 27)">
          <rect
            x="29"
            y="14"
            width="6.5"
            height="19.5"
            rx="1.6"
            fill={pencilFill}
            stroke={isIllustrated ? outlineStroke : '#b45309'}
            strokeWidth="1.5"
          />
          <rect
            x="29"
            y="14"
            width="6.5"
            height="4"
            rx="1"
            fill={isCyberpunk ? '#ec4899' : '#f472b6'}
            stroke={isIllustrated ? outlineStroke : '#b45309'}
            strokeWidth="1.3"
          />
          <polygon
            points="29,33.5 35.5,33.5 32.25,39.5"
            fill="#fef3c7"
            stroke={isIllustrated ? outlineStroke : '#b45309'}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <polygon points="31.2,37.2 33.3,37.2 32.25,39.5" fill={outlineStroke} />
        </g>
      </svg>
    );
  }

  if (key === 'wizard') {
    const bgFill = isCozy
      ? isDark
        ? '#2d2240'
        : '#eef2ff'
      : isSteampunk
      ? isDark
        ? '#251a13'
        : '#f6f1e4'
      : isCyberpunk
      ? isDark
        ? '#0d132c'
        : '#ecfeff'
      : isDark
      ? '#171b3a'
      : '#eef2ff';
    const hatFill = isCozy
      ? '#6b5ca5'
      : isSteampunk
      ? isDark
        ? '#5b3921'
        : '#2b3b5c'
      : isCyberpunk
      ? isDark
        ? '#1e1b4b'
        : '#0f172a'
      : '#4f46e5';
    const hatBand = isCyberpunk
      ? '#ec4899'
      : isSteampunk
      ? '#e6ad4e'
      : isCozy
      ? '#f7da7c'
      : '#f59e0b';
    const ringStroke = isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#d99b43'
        : '#c59b3e'
      : isCozy
      ? outlineStroke
      : '#6366f1';
    const starFill = isCyberpunk
      ? '#22d3ee'
      : isSteampunk && !isDark
      ? '#38bdf8'
      : '#fde047';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isIllustrated && (
          <circle
            cx="25"
            cy="26"
            r="19"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.3 : isDark ? 0.55 : 0.7}
          />
        )}
        <circle
          cx="24"
          cy="24"
          r="19"
          fill={bgFill}
          stroke={ringStroke}
          strokeWidth={strokeW}
        />
        {/* 4 Element Suit Gems around the hat (Red, Yellow, Green, Blue) */}
        <circle cx="12.5" cy="18.5" r="2.1" fill="#ef4444" />
        <circle cx="35.5" cy="18.5" r="2.1" fill="#eab308" />
        <circle cx="14.5" cy="36.5" r="2.1" fill="#10b981" />
        <circle cx="33.5" cy="36.5" r="2.1" fill="#3b82f6" />
        {/* Pointed Wizard Hat */}
        <path
          d="M11 32 C15 28.5 33 28.5 37 32 C33.5 34.8 14.5 34.8 11 32 Z"
          fill={hatFill}
          stroke={isIllustrated ? outlineStroke : '#312e81'}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M16 30.2 L23.5 9.5 L31.5 30.2 Z"
          fill={hatFill}
          stroke={isIllustrated ? outlineStroke : '#312e81'}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Golden / Neon Hat Band */}
        <path
          d="M16.9 27.6 Q24 25.5 30.6 27.6 L31.2 29.8 Q24 28 16.3 29.8 Z"
          fill={hatBand}
        />
        {/* Magic Spark Star on Hat */}
        <path
          d="M23.8 16.5 L24.7 19.2 L27.4 20 L24.7 20.8 L23.8 23.5 L22.9 20.8 L20.2 20 L22.9 19.2 Z"
          fill={starFill}
        />
      </svg>
    );
  }

  if (key === 'seven-wonders') {
    const bgFill = isCozy
      ? isDark
        ? '#262e38'
        : '#fdf4dc'
      : isSteampunk
      ? isDark
        ? '#231912'
        : '#f7f1e1'
      : isCyberpunk
      ? isDark
        ? '#0a1228'
        : '#ecfeff'
      : isDark
      ? '#0d2137'
      : '#fef3c7';
    const ringStroke = isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#d99b43'
        : '#c59b3e'
      : isCozy
      ? outlineStroke
      : '#d97706';
    const goldMain = isCyberpunk
      ? '#facc15'
      : isSteampunk
      ? '#e6ad4e'
      : isCozy
      ? '#f5c55a'
      : '#f59e0b';
    const laurelColor = isCyberpunk
      ? '#22d3ee'
      : isSteampunk && !isDark
      ? '#0284c7'
      : isCozy
      ? '#8cc070'
      : '#eab308';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isIllustrated && (
          <circle
            cx="25"
            cy="26"
            r="19"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.3 : isDark ? 0.55 : 0.7}
          />
        )}
        <circle
          cx="24"
          cy="24"
          r="19"
          fill={bgFill}
          stroke={ringStroke}
          strokeWidth={strokeW}
        />
        {/* Golden Laurel Wreath Arcs */}
        <path
          d="M17.5 36.2 C10.5 32.5 9.2 21.8 14.2 14.2"
          stroke={laurelColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M30.5 36.2 C37.5 32.5 38.8 21.8 33.8 14.2"
          stroke={laurelColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Tiny Laurel Leaves */}
        <circle cx="11.5" cy="24" r="1.9" fill={laurelColor} />
        <circle cx="13" cy="18.2" r="1.7" fill={laurelColor} />
        <circle cx="13.5" cy="30.2" r="1.8" fill={laurelColor} />
        <circle cx="36.5" cy="24" r="1.9" fill={laurelColor} />
        <circle cx="35" cy="18.2" r="1.7" fill={laurelColor} />
        <circle cx="34.5" cy="30.2" r="1.8" fill={laurelColor} />
        {/* Iconic Golden 7 */}
        <path
          d="M17.5 14.5 H31.5 L22.2 35.2"
          stroke={goldMain}
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {isIllustrated && (
          <path
            d="M17.5 14.5 H31.5 L22.2 35.2"
            stroke={isCyberpunk ? '#ec4899' : '#fff7ed'}
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />
        )}
      </svg>
    );
  }

  if (key === 'chess') {
    const bgFill = isCyberpunk
      ? isDark
        ? '#0f172a'
        : '#eef6fa'
      : isSteampunk
      ? isDark
        ? '#2a1b11'
        : '#f8f2e4'
      : isCozy
      ? isDark
        ? '#3f2e25'
        : '#f8edd8'
      : isDark
      ? '#1e293b'
      : '#f1f5f9';
    const sqDark = isCyberpunk
      ? '#22d3ee'
      : isSteampunk
      ? isDark
        ? '#7c4d27'
        : '#3f6a96'
      : isCozy
      ? '#88a472'
      : '#769656';
    const knightFill = isCyberpunk
      ? isDark
        ? '#f8fafc'
        : '#0f172a'
      : isSteampunk
      ? isDark
        ? '#f5c667'
        : '#1e3a5f'
      : isCozy
      ? '#fff9eb'
      : isDark
      ? '#f8fafc'
      : '#1e293b';
    const knightStroke = isCyberpunk
      ? '#ec4899'
      : isSteampunk
      ? isDark
        ? '#3a2010'
        : '#d9b157'
      : isCozy
      ? outlineStroke
      : '#0f172a';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        className={`game-icon-svg ${className}`.trim()}
        aria-hidden="true"
      >
        {isIllustrated && (
          <rect
            x="9"
            y="10"
            width="32"
            height="32"
            rx="8"
            fill={shadowFill}
            opacity={isCyberpunk ? 0.3 : isDark ? 0.55 : 0.7}
          />
        )}
        <rect
          x="7"
          y="7"
          width="34"
          height="34"
          rx="8"
          fill={bgFill}
          stroke={isIllustrated ? outlineStroke : ink}
          strokeWidth={strokeW}
        />
        <rect x="9" y="9" width="15" height="15" rx="4" fill={sqDark} opacity="0.28" />
        <rect x="24" y="24" width="15" height="15" rx="4" fill={sqDark} opacity="0.28" />
        <path
          d="M15.5 36.5 H33.5 V33.2 C33.5 23.5 29.8 16.2 23.2 14.2 L22.2 11.6 C20.3 12.2 19.2 13.7 19.2 13.7 L17.3 13.7 C16.3 14.8 15.6 16.5 15.6 16.5 L12.5 22.8 C12.2 24.4 13.8 25.4 15.2 24.8 L19.4 23.2 C19.4 23.2 21.8 24.5 20.4 27.6 C18.8 30.8 15.5 31.8 15.5 36.5 Z"
          fill={knightFill}
          stroke={knightStroke}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <circle cx="19.6" cy="18.2" r="1.25" fill={knightStroke} />
      </svg>
    );
  }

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
        stroke={isIllustrated ? outlineStroke : ink}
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
