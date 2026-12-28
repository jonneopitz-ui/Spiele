import React from 'react';
import type { DesignStyle } from '../cozyTheme';
import { useDesign } from '../designContext';
import { getCardShellPalette, type CardShellPalette } from './themePalette';
import type {
  CardSize,
  DalmutiCardSpec,
  Flip7CardSpec,
  GermanDeckCardSpec,
  GermanSuit,
  PlayingCardSpec,
  SevenWondersCardColor,
  SevenWondersCardSpec,
  WizardCardSpec,
  WizardCardSuit,
} from './types';

interface PlayingCardProps {
  card: PlayingCardSpec;
  faceDown?: boolean;
  size?: CardSize;
  selected?: boolean;
  playable?: boolean;
  disabled?: boolean;
  highlighted?: boolean;
  /** Optional override for design previews */
  designStyleOverride?: DesignStyle;
  resolvedThemeOverride?: 'dark' | 'light';
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

// ---- Dalmuti Rank Metadata ----
const DALMUTI_RANK_META: Record<
  number,
  { title: string; count: string; color: string }
> = {
  1: { title: 'Große:r Dalmuti', count: '1×', color: '#eab308' },
  2: { title: 'Erzbischof', count: '2×', color: '#a855f7' },
  3: { title: 'Hofmarschall', count: '3×', color: '#dc2626' },
  4: { title: 'Baronin', count: '4×', color: '#db2777' },
  5: { title: 'Äbtissin', count: '5×', color: '#0284c7' },
  6: { title: 'Ritter:in', count: '6×', color: '#2563eb' },
  7: { title: 'Schneider:in', count: '7×', color: '#0d9488' },
  8: { title: 'Steinmetz', count: '8×', color: '#64748b' },
  9: { title: 'Köchin / Koch', count: '9×', color: '#ea580c' },
  10: { title: 'Schäfer:in', count: '10×', color: '#16a34a' },
  11: { title: 'Bergmann', count: '11×', color: '#78716c' },
  12: { title: 'Tagelöhner:in', count: '12×', color: '#92400e' },
  13: { title: 'Narr', count: '2×', color: '#ec4899' },
};

// ---- Wizard Suit & Special Colors ----
const WIZARD_SUIT_META: Record<
  WizardCardSuit,
  { label: string; color: string; soft: string }
> = {
  blue: { label: 'Blau', color: '#2563eb', soft: '#3b82f6' },
  red: { label: 'Rot', color: '#dc2626', soft: '#ef4444' },
  green: { label: 'Grün', color: '#059669', soft: '#10b981' },
  yellow: { label: 'Gelb', color: '#ca8a04', soft: '#eab308' },
};

const WIZARD_SPECIAL_META: Record<
  string,
  { title: string; badge: string; color: string }
> = {
  gestaltenwandler: { title: 'Wandler', badge: 'W/N', color: '#8b5cf6' },
  drache: { title: 'Drache', badge: 'MAX', color: '#dc2626' },
  fee: { title: 'Fee', badge: '✦', color: '#ec4899' },
  bombe: { title: 'Bombe', badge: '✕', color: '#475569' },
  werwolf: { title: 'Werwolf', badge: '☽', color: '#b45309' },
  jongleur: { title: 'Jongleur', badge: '7½', color: '#0284c7' },
  wolke: { title: 'Wolke', badge: '9¾', color: '#0ea5e9' },
  hexe: { title: 'Hexe', badge: '⇄', color: '#7c3aed' },
  vampir: { title: 'Vampir', badge: '◈', color: '#991b1b' },
};

// ---- German Deck (Deutsches Blatt: Eichel, Grün, Herz, Schellen) ----
const GERMAN_SUIT_META: Record<
  GermanSuit,
  { label: string; color: string; secondary: string }
> = {
  eichel: { label: 'Eichel', color: '#92400e', secondary: '#d97706' },
  gruen: { label: 'Grün', color: '#15803d', secondary: '#4ade80' },
  herz: { label: 'Herz', color: '#dc2626', secondary: '#f87171' },
  schellen: { label: 'Schellen', color: '#ca8a04', secondary: '#facc15' },
};

const GERMAN_RANK_LONG: Record<GermanDeckCardSpec['rank'], string> = {
  '7': 'Sieben',
  '8': 'Acht',
  '9': 'Neun',
  '10': 'Zehn',
  U: 'Unter',
  O: 'Ober',
  K: 'König',
  A: 'Ass',
};

// ---- 7 Wonders Color Metadata ----
const SW_COLOR_META: Record<
  SevenWondersCardColor,
  { header: string; light: string; shape: 'square' | 'diamond' | 'rect' | 'circle' | 'cross' | 'tri' | 'star' }
> = {
  brown: { header: '#854d0e', light: '#a16207', shape: 'square' },
  grey: { header: '#475569', light: '#64748b', shape: 'diamond' },
  blue: { header: '#1d4ed8', light: '#3b82f6', shape: 'rect' },
  yellow: { header: '#ca8a04', light: '#eab308', shape: 'circle' },
  red: { header: '#b91c1c', light: '#ef4444', shape: 'cross' },
  green: { header: '#047857', light: '#10b981', shape: 'tri' },
  purple: { header: '#6d28d9', light: '#8b5cf6', shape: 'star' },
};

/** Renders a crisp German Deck suit pip centered at (cx, cy) with given scale */
function renderGermanPip(
  suit: GermanSuit,
  cx: number,
  cy: number,
  scale: number,
  strokeInk: string
): React.ReactNode {
  const m = GERMAN_SUIT_META[suit];
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {suit === 'eichel' && (
        <g>
          {/* Acorn cap & stem */}
          <path
            d="M-8 -5 C-8 -11 8 -11 8 -5 Z"
            fill="#5c2d0c"
            stroke={strokeInk}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <line x1="0" y1="-10" x2="0" y2="-14" stroke={strokeInk} strokeWidth="2" strokeLinecap="round" />
          {/* Acorn nut */}
          <path
            d="M-6.8 -5 H6.8 C6.8 3 3.5 9.5 0 12 C-3.5 9.5 -6.8 3 -6.8 -5 Z"
            fill={m.secondary}
            stroke={strokeInk}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M-2.5 -2 C-2.5 3 -1 6 0 7" stroke="#fef3c7" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
        </g>
      )}
      {suit === 'gruen' && (
        <g>
          {/* Classic German Laub / Green Leaf */}
          <path
            d="M0 -13 C7 -8 10 0 6 7 C3 10 -3 10 -6 7 C-10 0 -7 -8 0 -13 Z"
            fill={m.color}
            stroke={strokeInk}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <line x1="0" y1="-9" x2="0" y2="12" stroke="#dcfce7" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M0 -2 L-4 2 M0 1 L4 4" stroke="#dcfce7" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      )}
      {suit === 'herz' && (
        <path
          d="M0 11 C-9 4 -11 -4 -6 -9 C-3 -12 0 -9 0 -6 C0 -9 3 -12 6 -9 C11 -4 9 4 0 11 Z"
          fill={m.color}
          stroke={strokeInk}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      )}
      {suit === 'schellen' && (
        <g>
          {/* Classic German Hawk-Bell (Schelle) */}
          <circle cx="0" cy="0" r="9.5" fill={m.secondary} stroke={strokeInk} strokeWidth="1.4" />
          <path d="M-9.3 0 H9.3" stroke={m.color} strokeWidth="2.4" />
          <path d="M-4 3.5 L0 6.5 L4 3.5" stroke={strokeInk} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <circle cx="0" cy="-10.5" r="2.2" fill={m.color} stroke={strokeInk} strokeWidth="1.1" />
        </g>
      )}
    </g>
  );
}

/** Theme-specific outer shell ornament (Cozy dots, Steampunk rivets, Hextech filigree, Cyberpunk brackets) */
function renderThemeOrnament(shell: CardShellPalette): React.ReactNode {
  if (shell.ornamentStyle === 'steampunk') {
    return (
      <g opacity="0.9">
        <rect
          x="7"
          y="7"
          width="106"
          height="158"
          rx={Math.max(4, shell.radius - 3)}
          fill="none"
          stroke={shell.ornament}
          strokeWidth="1.2"
          strokeDasharray="4 2"
        />
        {/* 4 Brass Corner Rivets */}
        <circle cx="11.5" cy="11.5" r="2.3" fill={shell.border} />
        <circle cx="108.5" cy="11.5" r="2.3" fill={shell.border} />
        <circle cx="11.5" cy="160.5" r="2.3" fill={shell.border} />
        <circle cx="108.5" cy="160.5" r="2.3" fill={shell.border} />
      </g>
    );
  }
  if (shell.ornamentStyle === 'hextech') {
    return (
      <g opacity="0.85">
        <rect
          x="7"
          y="7"
          width="106"
          height="158"
          rx={Math.max(4, shell.radius - 3)}
          fill="none"
          stroke={shell.border}
          strokeWidth="1.1"
        />
        {/* Piltover Gold-Cyan Corner Chevrons */}
        <path
          d="M11 20 V11 H20 M100 11 H109 V20 M11 152 V161 H20 M100 161 H109 V152"
          stroke={shell.ornament}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (shell.ornamentStyle === 'cyberpunk') {
    return (
      <g opacity="0.9">
        {/* Neon HUD Corner Brackets */}
        <path
          d="M7 22 V7 H22 M98 7 H113 V22 M7 150 V165 H22 M98 165 H113 V150"
          stroke={shell.ornament}
          strokeWidth="2.1"
          strokeLinecap="square"
        />
        <line x1="26" y1="7" x2="94" y2="7" stroke={shell.border} strokeWidth="0.8" opacity="0.55" />
        <line x1="26" y1="165" x2="94" y2="165" stroke={shell.border} strokeWidth="0.8" opacity="0.55" />
      </g>
    );
  }
  if (shell.ornamentStyle === 'cozy') {
    return (
      <rect
        x="7.5"
        y="7.5"
        width="105"
        height="157"
        rx={Math.max(5, shell.radius - 4)}
        fill="none"
        stroke={shell.ornament}
        strokeWidth="1.4"
        strokeDasharray="5 3"
        opacity="0.7"
      />
    );
  }
  return null;
}

/** Unique themed card BACK per game deck */
function renderCardBack(
  card: PlayingCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const accent =
    card.deck === 'flip7'
      ? card.variant === 'vengeance'
        ? '#e11d48'
        : card.variant === 'flipmas'
        ? '#16a34a'
        : '#0ea5e9'
      : card.deck === 'dalmuti'
      ? '#eab308'
      : card.deck === 'wizard'
      ? '#6366f1'
      : card.deck === 'german'
      ? '#15803d'
      : '#d97706';

  return (
    <g>
      <rect
        x="2"
        y="2"
        width="116"
        height="168"
        rx={shell.radius}
        fill={shell.backBg}
        stroke={shell.border}
        strokeWidth={shell.borderWidth}
      />
      <rect
        x="9"
        y="9"
        width="102"
        height="154"
        rx={Math.max(4, shell.radius - 4)}
        fill={shell.backAccent}
        stroke={accent}
        strokeWidth="1.6"
        opacity="0.92"
      />
      {renderThemeOrnament(shell)}

      {card.deck === 'flip7' && (
        <g>
          <circle cx="60" cy="86" r="34" fill={accent} opacity="0.22" stroke={accent} strokeWidth="2" />
          <text x="60" y="74" textAnchor="middle" fill={shell.backInk} fontSize="13" fontWeight="900" letterSpacing="1.5">
            {card.variant === 'flipmas' ? 'FLIPMAS' : 'FLIP'}
          </text>
          <text x="60" y="109" textAnchor="middle" fill={accent} fontSize="42" fontWeight="900">
            7
          </text>
        </g>
      )}

      {card.deck === 'dalmuti' && (
        <g>
          <polygon
            points="60,44 90,86 60,128 30,86"
            fill={accent}
            opacity="0.18"
            stroke={accent}
            strokeWidth="2"
          />
          <path
            d="M42 92 L46 74 L55 82 L60 70 L65 82 L74 74 L78 92 Z"
            fill={accent}
            stroke={shell.backBg}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <text x="60" y="114" textAnchor="middle" fill={shell.backInk} fontSize="10.5" fontWeight="800" letterSpacing="1.3">
            DALMUTI
          </text>
        </g>
      )}

      {card.deck === 'wizard' && (
        <g>
          <circle cx="60" cy="86" r="34" fill="none" stroke={accent} strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="60" cy="86" r="24" fill={accent} opacity="0.2" />
          <path
            d="M60 56 L64 78 L84 86 L64 94 L60 116 L56 94 L36 86 L56 78 Z"
            fill={shell.backInk}
            opacity="0.9"
          />
          <text x="60" y="138" textAnchor="middle" fill={shell.backInk} fontSize="11" fontWeight="900" letterSpacing="2">
            WIZARD
          </text>
        </g>
      )}

      {card.deck === 'german' && (
        <g>
          {/* Traditional diamond lattice back for Skat & Doppelkopf */}
          <path
            d="M20 32 L100 140 M100 32 L20 140 M20 86 L60 32 L100 86 L60 140 Z"
            stroke={shell.backInk}
            strokeWidth="1.4"
            opacity="0.32"
            fill="none"
          />
          <circle cx="60" cy="86" r="26" fill={shell.backBg} stroke={accent} strokeWidth="2" />
          {renderGermanPip('eichel', 51, 77, 0.55, shell.backInk)}
          {renderGermanPip('gruen', 69, 77, 0.55, shell.backInk)}
          {renderGermanPip('herz', 51, 96, 0.55, shell.backInk)}
          {renderGermanPip('schellen', 69, 96, 0.55, shell.backInk)}
        </g>
      )}

      {card.deck === 'seven-wonders' && (
        <g>
          <circle cx="60" cy="82" r="34" fill={accent} opacity="0.16" stroke={accent} strokeWidth="2.2" />
          <text x="60" y="96" textAnchor="middle" fill={accent} fontSize="38" fontWeight="900">
            {card.age === 1 ? 'I' : card.age === 2 ? 'II' : 'III'}
          </text>
          <text x="60" y="136" textAnchor="middle" fill={shell.backInk} fontSize="10" fontWeight="800" letterSpacing="1.2">
            {card.age === 2 ? 'WEITER ↺ RECHTS' : 'WEITER ↻ LINKS'}
          </text>
        </g>
      )}
    </g>
  );
}

/** 1. Flip 7 Front Face */
function renderFlip7Front(
  card: Flip7CardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const isVengeance = card.variant === 'vengeance';
  const isFlipmas = card.variant === 'flipmas';

  let accent = isVengeance ? '#e11d48' : isFlipmas ? '#16a34a' : '#0284c7';
  let cornerText = '';
  let centerText = '';
  let subLabel = isFlipmas ? 'FLIPMAS' : isVengeance ? 'ECHT FIES' : 'FLIP 7';

  if (card.kind === 'number') {
    const v = card.value ?? 0;
    cornerText = String(v);
    centerText = String(v);
    if (v === 0) {
      accent = isVengeance ? '#ef4444' : '#0ea5e9';
      subLabel = isFlipmas ? 'TAUSCH' : 'NULL';
    } else if (v === 13) {
      accent = '#f59e0b';
      subLabel = 'LUCKY 13';
    } else if (v >= 10) {
      accent = isVengeance ? '#be123c' : '#dc2626';
    } else if (v >= 6) {
      accent = isFlipmas ? '#15803d' : '#7c3aed';
    }
  } else if (card.kind === 'modifier') {
    if (card.multiplier === 'x2') {
      cornerText = '×2';
      centerText = '×2';
      accent = '#f59e0b';
      subLabel = 'VERDOPPLER';
    } else if (card.multiplier === 'div2') {
      cornerText = '÷2';
      centerText = '÷2';
      accent = '#e11d48';
      subLabel = 'HALBIERER';
    } else {
      const v = card.value ?? 2;
      cornerText = v > 0 ? `+${v}` : String(v);
      centerText = cornerText;
      accent = v > 0 ? '#16a34a' : '#dc2626';
      subLabel = v > 0 ? 'BONUS' : 'STRAFE';
    }
  } else {
    accent = isFlipmas ? '#dc2626' : '#f59e0b';
    switch (card.action) {
      case 'freeze':
        cornerText = '❄';
        centerText = 'FREEZE';
        accent = '#0ea5e9';
        subLabel = 'AKTION';
        break;
      case 'flip3':
        cornerText = '+3';
        centerText = 'FLIP 3';
        accent = '#f97316';
        subLabel = 'AKTION';
        break;
      case 'second_chance':
        cornerText = '♥';
        centerText = '2. CHANCE';
        accent = '#10b981';
        subLabel = 'SCHUTZ';
        break;
      case 'geschenkpapier':
        cornerText = '🎁';
        centerText = 'PAPIER';
        accent = '#dc2626';
        subLabel = 'VERPACKEN';
        break;
      case 'verschenke3':
        cornerText = '3×';
        centerText = 'SCHENK 3';
        accent = '#ca8a04';
        subLabel = 'AKTION';
        break;
      default:
        cornerText = '+10';
        centerText = 'GIFT +10';
        accent = '#0284c7';
        subLabel = 'AUSSTEIGEN';
        break;
    }
  }

  return (
    <g>
      <rect x="10" y="10" width="100" height="152" rx="8" fill={shell.innerBg} stroke={accent} strokeWidth="2.2" />
      {/* Corner Indices */}
      <text x="17" y="29" fill={accent} fontSize="15" fontWeight="900">
        {cornerText}
      </text>
      <text x="103" y="154" textAnchor="end" fill={accent} fontSize="15" fontWeight="900">
        {cornerText}
      </text>
      {/* Center Emblem */}
      <circle cx="60" cy="83" r="33" fill={accent} opacity="0.16" />
      <text
        x="60"
        y={centerText.length > 3 ? '88' : '97'}
        textAnchor="middle"
        fill={accent}
        fontSize={centerText.length > 5 ? '14.5' : centerText.length > 3 ? '18' : '44'}
        fontWeight="900"
      >
        {centerText}
      </text>
      <rect x="20" y="122" width="80" height="17" rx="8.5" fill={accent} opacity="0.2" />
      <text x="60" y="134" textAnchor="middle" fill={shell.ink} fontSize="9.2" fontWeight="800" letterSpacing="0.6">
        {subLabel}
      </text>
      {/* Flipmas Wrapped Ribbon Overlay */}
      {card.wrapped && (
        <g>
          <rect x="55" y="10" width="10" height="152" fill="#dc2626" opacity="0.32" />
          <rect x="10" y="78" width="100" height="10" fill="#dc2626" opacity="0.32" />
        </g>
      )}
    </g>
  );
}

/** 2. Dalmuti Front Face */
function renderDalmutiFront(
  card: DalmutiCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const meta = DALMUTI_RANK_META[card.rank] ?? DALMUTI_RANK_META[12];
  const isNarr = card.rank === 13;

  return (
    <g>
      <rect x="10" y="10" width="100" height="152" rx="8" fill={shell.innerBg} stroke={meta.color} strokeWidth="2" />
      {/* Rank Corner + Card Count Badge */}
      <text x="18" y="30" fill={meta.color} fontSize="17" fontWeight="900">
        {isNarr ? 'N' : card.rank}
      </text>
      <text x="102" y="28" textAnchor="end" fill={shell.mutedInk} fontSize="10" fontWeight="800">
        {meta.count}
      </text>
      {/* Center Crest */}
      <polygon
        points="60,42 88,62 82,102 60,116 38,102 32,62"
        fill={meta.color}
        opacity="0.16"
        stroke={meta.color}
        strokeWidth="1.8"
      />
      {card.rank <= 2 ? (
        <path
          d="M44 65 L48 52 L55 58 L60 49 L65 58 L72 52 L76 65 Z"
          fill={meta.color}
        />
      ) : null}
      <text
        x="60"
        y={card.rank <= 2 ? '97' : '91'}
        textAnchor="middle"
        fill={meta.color}
        fontSize={isNarr ? '28' : '38'}
        fontWeight="900"
      >
        {isNarr ? '★' : card.rank}
      </text>
      {/* Medieval Role Banner */}
      <rect x="14" y="124" width="92" height="20" rx="6" fill={meta.color} opacity="0.2" />
      <text x="60" y="137.5" textAnchor="middle" fill={shell.ink} fontSize="9.2" fontWeight="800">
        {meta.title}
      </text>
    </g>
  );
}

/** 3. Wizard Front Face (4 Suits, Wizards, Jesters & all 9 Anniversary Specials!) */
function renderWizardFront(
  card: WizardCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  if (card.kind === 'wizard' || card.kind === 'jester') {
    const isWiz = card.kind === 'wizard';
    const col = isWiz ? '#6366f1' : '#ec4899';
    const corner = isWiz ? 'W' : 'N';
    return (
      <g>
        <rect x="10" y="10" width="100" height="152" rx="8" fill={shell.innerBg} stroke={col} strokeWidth="2.3" />
        <text x="17" y="30" fill={col} fontSize="18" fontWeight="900">{corner}</text>
        <text x="103" y="154" textAnchor="end" fill={col} fontSize="18" fontWeight="900">{corner}</text>
        <circle cx="60" cy="84" r="34" fill={col} opacity="0.18" stroke={col} strokeWidth="1.6" />
        {isWiz ? (
          <path d="M40 98 L60 48 L80 98 Z" fill={col} opacity="0.9" />
        ) : (
          <path
            d="M39 94 C42 74 52 72 60 80 C68 72 78 74 81 94 Q60 104 39 94 Z"
            fill={col}
            opacity="0.9"
          />
        )}
        <text x="60" y="134" textAnchor="middle" fill={shell.ink} fontSize="11" fontWeight="900" letterSpacing="1.1">
          {isWiz ? 'WIZARD' : 'NARR'}
        </text>
      </g>
    );
  }

  if (card.kind === 'special' && card.specialId) {
    const sm = WIZARD_SPECIAL_META[card.specialId] ?? {
      title: 'Spezial',
      badge: '★',
      color: '#8b5cf6',
    };
    return (
      <g>
        <rect x="10" y="10" width="100" height="152" rx="8" fill={shell.innerBg} stroke={sm.color} strokeWidth="2.4" />
        <text x="17" y="29" fill={sm.color} fontSize="13" fontWeight="900">{sm.badge}</text>
        <text x="103" y="154" textAnchor="end" fill={sm.color} fontSize="13" fontWeight="900">{sm.badge}</text>
        <polygon
          points="60,44 86,84 60,124 34,84"
          fill={sm.color}
          opacity="0.2"
          stroke={sm.color}
          strokeWidth="1.8"
        />
        <text x="60" y="92" textAnchor="middle" fill={sm.color} fontSize="22" fontWeight="900">
          {sm.badge}
        </text>
        <rect x="16" y="128" width="88" height="18" rx="9" fill={sm.color} opacity="0.22" />
        <text x="60" y="140" textAnchor="middle" fill={shell.ink} fontSize="10" fontWeight="900">
          {sm.title.toUpperCase()}
        </text>
      </g>
    );
  }

  // Standard Element Suit 1..13
  const suit = card.suit ?? 'blue';
  const meta = WIZARD_SUIT_META[suit];
  const val = card.value ?? 1;
  return (
    <g>
      <rect x="10" y="10" width="100" height="152" rx="8" fill={shell.innerBg} stroke={meta.soft} strokeWidth="2" />
      <text x="17" y="30" fill={meta.soft} fontSize="17" fontWeight="900">{val}</text>
      <text x="103" y="154" textAnchor="end" fill={meta.soft} fontSize="17" fontWeight="900">{val}</text>
      <circle cx="60" cy="84" r="30" fill={meta.soft} opacity="0.16" />
      <text x="60" y="98" textAnchor="middle" fill={meta.soft} fontSize="42" fontWeight="900">
        {val}
      </text>
      <text x="60" y="133" textAnchor="middle" fill={shell.mutedInk} fontSize="10" fontWeight="800" letterSpacing="1">
        {meta.label.toUpperCase()}
      </text>
    </g>
  );
}

/** 4. Deutsches Blatt Front Face (Skat & Doppelkopf: Eichel, Grün, Herz, Schellen) */
function renderGermanFront(
  card: GermanDeckCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const m = GERMAN_SUIT_META[card.suit];
  const isCourt = card.rank === 'U' || card.rank === 'O' || card.rank === 'K' || card.rank === 'A';
  return (
    <g>
      <rect
        x="10"
        y="10"
        width="100"
        height="152"
        rx="8"
        fill={shell.innerBg}
        stroke={card.isTrump ? '#f59e0b' : m.color}
        strokeWidth={card.isTrump ? '2.6' : '1.8'}
      />
      {/* Top-Left & Bottom-Right Indices + Mini Pip */}
      <text x="17" y="29" fill={m.color} fontSize="17" fontWeight="900">
        {card.rank}
      </text>
      {renderGermanPip(card.suit, 24, 43, 0.56, shell.ink)}
      <text x="103" y="154" textAnchor="end" fill={m.color} fontSize="17" fontWeight="900">
        {card.rank}
      </text>
      {renderGermanPip(card.suit, 96, 130, 0.56, shell.ink)}

      {/* Trump Star Indicator */}
      {card.isTrump && (
        <g>
          <circle cx="96" cy="24" r="8" fill="#f59e0b" />
          <text x="96" y="28" textAnchor="middle" fill="#1e293b" fontSize="11" fontWeight="900">
            ★
          </text>
        </g>
      )}

      {/* Center Medallion & Large German Pip */}
      <circle
        cx="60"
        cy="86"
        r={isCourt ? 31 : 26}
        fill={m.secondary}
        opacity="0.16"
        stroke={m.color}
        strokeWidth={isCourt ? '1.8' : '1.2'}
      />
      {renderGermanPip(card.suit, 60, isCourt ? 80 : 86, isCourt ? 1.55 : 1.75, shell.ink)}
      {isCourt && (
        <text x="60" y="111" textAnchor="middle" fill={shell.ink} fontSize="9.8" fontWeight="900" letterSpacing="0.5">
          {GERMAN_RANK_LONG[card.rank].toUpperCase()}
        </text>
      )}
    </g>
  );
}

/** 5. 7 Wonders Front Face */
function renderSevenWondersFront(
  card: SevenWondersCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const m = SW_COLOR_META[card.color];
  return (
    <g>
      <rect x="8" y="8" width="104" height="156" rx="8" fill={shell.innerBg} stroke={m.light} strokeWidth="2.2" />
      {/* Colored Top Building Banner */}
      <path
        d="M8 16 C8 11 11 8 16 8 H104 C109 8 112 11 112 16 V54 H8 Z"
        fill={m.header}
      />
      {/* Building Name */}
      <text x="60" y="24" textAnchor="middle" fill="#ffffff" fontSize="9.2" fontWeight="900">
        {card.name.slice(0, 15).toUpperCase()}
      </text>
      {/* Main Effect Pill inside Banner */}
      <rect x="24" y="30" width="72" height="18" rx="9" fill="#0f172a" fillOpacity="0.34" />
      <text x="60" y="42.5" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">
        {card.effectLabel}
      </text>

      {/* Costs Column on Left */}
      {card.costLabels && card.costLabels.length > 0 && (
        <g>
          {card.costLabels.slice(0, 3).map((cost, idx) => (
            <g key={`${cost}-${idx}`} transform={`translate(14 ${64 + idx * 20})`}>
              <rect x="0" y="0" width="44" height="16" rx="5" fill={m.light} opacity="0.22" stroke={m.light} strokeWidth="1" />
              <text x="22" y="11" textAnchor="middle" fill={shell.ink} fontSize="8.2" fontWeight="800">
                {cost.slice(0, 8)}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Center Architectural Arch Watermark */}
      <path
        d="M46 132 V98 C46 88 74 88 74 98 V132"
        fill="none"
        stroke={m.light}
        strokeWidth="2.2"
        opacity="0.35"
      />

      {/* Footer: Age & Optional Chain */}
      <text x="16" y="153" fill={shell.mutedInk} fontSize="9" fontWeight="900">
        {card.age === 1 ? 'I' : card.age === 2 ? 'II' : 'III'}
      </text>
      {card.chainLabel && (
        <text x="104" y="153" textAnchor="end" fill={m.light} fontSize="8.5" fontWeight="800">
          ⛓ {card.chainLabel.slice(0, 10)}
        </text>
      )}
    </g>
  );
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  faceDown = false,
  size = 'md',
  selected = false,
  playable = false,
  disabled = false,
  highlighted = false,
  designStyleOverride,
  resolvedThemeOverride,
  onClick,
  className = '',
  ariaLabel,
}) => {
  const ctx = useDesign();
  const designStyle = designStyleOverride ?? ctx.designStyle;
  const resolvedTheme = resolvedThemeOverride ?? ctx.resolvedTheme;
  const shell = getCardShellPalette(designStyle, resolvedTheme);

  const classes = [
    'sb-playing-card',
    `sb-card-${size}`,
    `sb-card-theme-${designStyle}`,
    faceDown ? 'is-facedown' : 'is-faceup',
    selected ? 'is-selected' : '',
    playable ? 'is-playable' : '',
    disabled ? 'is-disabled' : '',
    highlighted ? 'is-highlighted' : '',
    onClick && !disabled ? 'is-interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const svgContent = (
    <svg
      viewBox="0 0 120 172"
      className="sb-playing-card-svg"
      fill="none"
      aria-hidden={Boolean(ariaLabel)}
    >
      {faceDown ? (
        renderCardBack(card, shell)
      ) : (
        <g>
          <rect
            x="2"
            y="2"
            width="116"
            height="168"
            rx={shell.radius}
            fill={shell.paperBg}
            stroke={selected || highlighted ? shell.accent : shell.border}
            strokeWidth={selected || highlighted ? shell.borderWidth + 1 : shell.borderWidth}
          />
          {card.deck === 'flip7' && renderFlip7Front(card, shell)}
          {card.deck === 'dalmuti' && renderDalmutiFront(card, shell)}
          {card.deck === 'wizard' && renderWizardFront(card, shell)}
          {card.deck === 'german' && renderGermanFront(card, shell)}
          {card.deck === 'seven-wonders' && renderSevenWondersFront(card, shell)}
          {renderThemeOrnament(shell)}
        </g>
      )}
    </svg>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        disabled={disabled}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-pressed={selected}
      >
        {svgContent}
      </button>
    );
  }

  return (
    <div className={classes} aria-label={ariaLabel}>
      {svgContent}
    </div>
  );
};
