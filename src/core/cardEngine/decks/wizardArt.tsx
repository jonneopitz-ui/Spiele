import React from 'react';
import type { CardShellPalette } from '../themePalette';
import type { WizardCardSpec, WizardCardSuit } from '../types';

const SUIT_META: Record<
  WizardCardSuit,
  {
    folk: string;
    numColor: string;
    borderGlow: string;
    skyTop: string;
    skyMid: string;
    skyGlow: string;
    terrain: string;
    cloak: string;
    tunic: string;
    trim: string;
  }
> = {
  blue: {
    folk: 'Menschen',
    numColor: '#60a5fa',
    borderGlow: '#3b82f6',
    skyTop: '#162b54',
    skyMid: '#24477d',
    skyGlow: '#60a5fa',
    terrain: '#102140',
    cloak: '#1d4ed8',
    tunic: '#3b82f6',
    trim: '#dbeafe',
  },
  red: {
    folk: 'Zwerge',
    numColor: '#f87171',
    borderGlow: '#ef4444',
    skyTop: '#4a1216',
    skyMid: '#7a1f1f',
    skyGlow: '#f97316',
    terrain: '#300b0e',
    cloak: '#991b1b',
    tunic: '#c2410c',
    trim: '#fde68a',
  },
  green: {
    folk: 'Elfen',
    numColor: '#4ade80',
    borderGlow: '#10b981',
    skyTop: '#0d3626',
    skyMid: '#165b41',
    skyGlow: '#6ee7b7',
    terrain: '#08261a',
    cloak: '#047857',
    tunic: '#15803d',
    trim: '#d9f99d',
  },
  yellow: {
    folk: 'Riesen',
    numColor: '#facc15',
    borderGlow: '#eab308',
    skyTop: '#523209',
    skyMid: '#855312',
    skyGlow: '#fde047',
    terrain: '#3b2206',
    cloak: '#a16207',
    tunic: '#ca8a04',
    trim: '#fef9c3',
  },
};

const WIZARD_CHARACTER_NAMES: Record<number, string> = {
  1: 'Bettler',
  2: 'Botin',
  3: 'Fischer',
  4: 'Bauer',
  5: 'Soldatin',
  6: 'Händlerin',
  7: 'Priesterin',
  8: 'Kriegerin',
  9: 'Ritter',
  10: 'Fürstin',
  11: 'Prinz',
  12: 'Königin',
  13: 'König',
};

/** Atmospheric realm backdrop behind each Wizard character portrait */
function renderSuitRealmBackdrop(suit: WizardCardSuit): React.ReactNode {
  const sm = SUIT_META[suit];
  return (
    <g>
      <rect x="13" y="13" width="94" height="146" rx="5" fill={sm.skyTop} />
      <rect x="13" y="48" width="94" height="68" fill={sm.skyMid} opacity="0.78" />
      <circle cx="60" cy="84" r="34" fill={sm.skyGlow} opacity="0.22" />
      <circle cx="60" cy="84" r="20" fill={sm.skyGlow} opacity="0.16" />

      {suit === 'blue' && (
        <g fill={sm.terrain} opacity="0.65">
          <rect x="18" y="96" width="12" height="40" />
          <polygon points="16,96 24,84 32,96" />
          <rect x="88" y="102" width="14" height="34" />
          <path d="M13 128 Q45 116 107 128 V159 H13 Z" />
        </g>
      )}
      {suit === 'red' && (
        <g>
          <polygon points="13,138 34,92 56,138" fill={sm.terrain} opacity="0.72" />
          <polygon points="62,138 88,88 107,138" fill={sm.terrain} opacity="0.72" />
          <circle cx="38" cy="60" r="1.4" fill="#fde047" opacity="0.7" />
          <circle cx="84" cy="54" r="1.2" fill="#fb923c" opacity="0.75" />
          <rect x="13" y="132" width="94" height="27" fill={sm.terrain} opacity="0.75" />
        </g>
      )}
      {suit === 'green' && (
        <g>
          <polygon points="15,138 25,84 35,138" fill={sm.terrain} opacity="0.7" />
          <polygon points="84,138 95,80 106,138" fill={sm.terrain} opacity="0.7" />
          <circle cx="32" cy="58" r="1.5" fill="#d9f99d" opacity="0.85" />
          <circle cx="88" cy="64" r="1.3" fill="#6ee7b7" opacity="0.85" />
          <rect x="13" y="132" width="94" height="27" fill={sm.terrain} opacity="0.75" />
        </g>
      )}
      {suit === 'yellow' && (
        <g>
          <circle cx="60" cy="64" r="18" fill="#fef08a" opacity="0.22" />
          <path d="M13 124 L26 104 H42 L50 124 L74 124 L84 100 H98 L107 124 V159 H13 Z" fill={sm.terrain} opacity="0.68" />
        </g>
      )}
    </g>
  );
}

/** Shared Wizard card frame with top/bottom dark vignette & crisp 4-corner indices (NO suit glyph under numbers!) */
function renderWizardCardOverlayChrome(params: {
  cornerText: string;
  cornerColor: string;
  topTitle: string;
  bottomSubtitle: string;
  bottomColor: string;
  borderGlow: string;
  cornerSize?: number;
}): React.ReactNode {
  const {
    cornerText,
    cornerColor,
    topTitle,
    bottomSubtitle,
    bottomColor,
    borderGlow,
    cornerSize = 15,
  } = params;
  return (
    <g>
      <rect x="13" y="13" width="94" height="20" rx="4" fill="#0d101c" fillOpacity="0.66" />
      <rect x="13" y="140" width="94" height="19" rx="4" fill="#0d101c" fillOpacity="0.68" />

      <rect
        x="13"
        y="13"
        width="94"
        height="146"
        rx="5"
        fill="none"
        stroke={borderGlow}
        strokeWidth="0.9"
        opacity="0.5"
      />

      <text
        x="60"
        y="25.5"
        textAnchor="middle"
        fill="#fef9c3"
        fontSize="8.5"
        fontWeight="900"
        letterSpacing="0.6"
      >
        {topTitle}
      </text>

      <text
        x="60"
        y="153"
        textAnchor="middle"
        fill={bottomColor}
        fontSize="7.4"
        fontWeight="800"
        opacity="0.92"
        letterSpacing="0.8"
      >
        {bottomSubtitle}
      </text>

      <text
        x="16.5"
        y="28.5"
        fill={cornerColor}
        stroke="#090c14"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize={cornerSize}
        fontWeight="900"
      >
        {cornerText}
      </text>
      <text
        x="103.5"
        y="28.5"
        textAnchor="end"
        fill={cornerColor}
        stroke="#090c14"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize={cornerSize}
        fontWeight="900"
      >
        {cornerText}
      </text>
      <text
        x="16.5"
        y="155"
        fill={cornerColor}
        stroke="#090c14"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize={cornerSize}
        fontWeight="900"
      >
        {cornerText}
      </text>
      <text
        x="103.5"
        y="155"
        textAnchor="end"
        fill={cornerColor}
        stroke="#090c14"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize={cornerSize}
        fontWeight="900"
      >
        {cornerText}
      </text>
    </g>
  );
}

/** Stylized Fantasy Character Portrait & Prop for Ranks 1..13 */
function renderWizardCharacterPortrait(
  value: number,
  suit: WizardCardSuit
): React.ReactNode {
  const sm = SUIT_META[suit];
  const ink = '#14131c';
  const skin =
    suit === 'green'
      ? '#f7e5cf'
      : suit === 'yellow'
      ? '#e8c298'
      : suit === 'red'
      ? '#f0c8a4'
      : '#f4d3b4';
  const hair =
    suit === 'green'
      ? '#eab308'
      : suit === 'red'
      ? '#b45309'
      : suit === 'yellow'
      ? '#5c3a21'
      : '#3b281c';
  const gold = '#f5c542';
  const isElf = suit === 'green';
  const isDwarf = suit === 'red';
  const isGiant = suit === 'yellow';
  const shoulderHalf = isGiant ? 30 : 25;

  const isFemale =
    value === 2 ||
    value === 5 ||
    value === 6 ||
    value === 7 ||
    value === 8 ||
    value === 10 ||
    value === 12;

  return (
    <g>
      {value === 3 && (
        <path
          d="M36 138 L86 48 Q94 56 91 74"
          stroke="#d6b48a"
          strokeWidth="2.1"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {value === 4 && (
        <g stroke="#d6b48a" strokeWidth="2.2" strokeLinecap="round" fill="none">
          <line x1="84" y1="138" x2="80" y2="56" />
          <path d="M75 46 V57 H85 V46 M80 45 V57" />
        </g>
      )}
      {value === 5 && (
        <g>
          <line x1="34" y1="126" x2="86" y2="52" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="40" y1="106" x2="54" y2="116" stroke={gold} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {value === 8 && (
        <g>
          <line x1="85" y1="138" x2="83" y2="44" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="83,38 87,49 79,49" fill="#f8fafc" stroke={ink} strokeWidth="1" />
        </g>
      )}
      {value === 9 && (
        <g>
          <line x1="86" y1="138" x2="86" y2="42" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="86,44 100,50 86,56" fill={sm.borderGlow} />
        </g>
      )}

      <path
        d={`M${60 - shoulderHalf} 144 C${60 - shoulderHalf} 106 44 96 60 96 C76 96 ${60 + shoulderHalf} 106 ${60 + shoulderHalf} 144 Z`}
        fill={value === 1 ? '#57534e' : value === 7 ? '#2e2b3b' : sm.cloak}
        stroke={ink}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M44 144 L49 98 H71 L76 144 Z"
        fill={value === 1 ? '#78716c' : value === 7 ? '#475569' : sm.tunic}
        stroke={ink}
        strokeWidth="1.2"
      />
      {value >= 10 && (
        <path
          d="M42 100 Q60 112 78 100 L75 110 Q60 120 45 110 Z"
          fill={value >= 12 ? '#fffbeb' : gold}
          stroke={ink}
          strokeWidth="1.1"
        />
      )}
      {value === 6 && (
        <g>
          <path d="M44 102 Q60 116 76 102" stroke={gold} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <circle cx="72" cy="124" r="6.5" fill={gold} stroke={ink} strokeWidth="1.2" />
        </g>
      )}
      {value === 8 && (
        <g>
          <circle cx="38" cy="120" r="12" fill={sm.tunic} stroke={gold} strokeWidth="2.2" />
          <circle cx="38" cy="120" r="4" fill={gold} />
        </g>
      )}

      {(isFemale || isElf) && value !== 7 && value !== 9 && (
        <path
          d="M45 76 C43 92 45 104 51 106 H69 C75 104 77 92 75 76 C75 60 45 60 45 76 Z"
          fill={hair}
          stroke={ink}
          strokeWidth="1.2"
        />
      )}

      {isElf && value !== 9 && (
        <g fill={skin} stroke={ink} strokeWidth="1.1">
          <polygon points="48,74 40,70 47,80" />
          <polygon points="72,74 80,70 73,80" />
        </g>
      )}

      {value === 9 ? (
        <g>
          <path
            d="M47 86 V70 C47 59 73 59 73 70 V86 L60 94 Z"
            fill="#cbd5e1"
            stroke={ink}
            strokeWidth="1.5"
          />
          <line x1="51" y1="74" x2="69" y2="74" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M60 60 C62 46 74 44 77 54" stroke={sm.borderGlow} strokeWidth="4.2" strokeLinecap="round" fill="none" />
        </g>
      ) : (
        <g>
          <ellipse cx="60" cy="76" rx="12" ry="13.5" fill={skin} stroke={ink} strokeWidth="1.4" />
          <circle cx="55.8" cy="75" r="1.25" fill={ink} />
          <circle cx="64.2" cy="75" r="1.25" fill={ink} />
          <path d="M57 82.5 Q60 84.2 63 82.5" stroke={ink} strokeWidth="1.1" fill="none" strokeLinecap="round" />

          {!isFemale && (isDwarf || value === 13 || value === 3) && (
            <path
              d="M49 81 C49 92 54 98 60 99 C66 98 71 92 71 81 Q65 86 60 84 Q55 86 49 81 Z"
              fill={value === 13 || value === 3 ? '#d6d3d1' : hair}
              stroke={ink}
              strokeWidth="1.1"
            />
          )}

          {value === 1 && (
            <path d="M44 82 C44 58 76 58 76 82 C72 67 48 67 44 82 Z" fill="#57534e" stroke={ink} strokeWidth="1.3" />
          )}
          {value === 2 && (
            <path d="M46 69 C48 58 72 58 74 69 Q60 65 46 69 Z" fill={sm.trim} stroke={ink} strokeWidth="1.2" />
          )}
          {value === 6 && (
            <path d="M45 78 C44 58 76 58 75 78 C71 65 49 65 45 78 Z" fill={sm.trim} stroke={ink} strokeWidth="1.2" />
          )}
          {value === 7 && (
            <g>
              <circle cx="60" cy="72" r="18" fill="none" stroke={gold} strokeWidth="1.8" opacity="0.82" />
              <path d="M43 96 L46 66 C48 56 72 56 74 66 L77 96 L69 96 L68 72 C64 65 56 65 52 72 L51 96 Z" fill="#f8fafc" stroke={ink} strokeWidth="1.2" />
            </g>
          )}
          {value === 8 && (
            <path d="M47 68 C49 58 71 58 73 68 Z" fill="#94a3b8" stroke={ink} strokeWidth="1.2" />
          )}
          {value === 10 && (
            <g>
              <path d="M48 66 Q60 60 72 66" stroke={gold} strokeWidth="2.8" fill="none" strokeLinecap="round" />
              <circle cx="60" cy="63" r="2.6" fill={sm.borderGlow} stroke={gold} strokeWidth="1" />
            </g>
          )}
          {value === 11 && (
            <path d="M48 66 L51 56 L56 62 L60 54 L64 62 L69 56 L72 66 Z" fill={gold} stroke={ink} strokeWidth="1.1" />
          )}
          {value === 12 && (
            <g>
              <path d="M46 66 L49 53 L55 60 L60 49 L65 60 L71 53 L74 66 Z" fill={gold} stroke={ink} strokeWidth="1.2" />
              <circle cx="60" cy="50" r="2.2" fill={sm.borderGlow} />
            </g>
          )}
          {value === 13 && (
            <g>
              <path d="M44 65 L47 48 L54 57 L60 44 L66 57 L73 48 L76 65 Z" fill={gold} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
              <circle cx="60" cy="44" r="2.5" fill="#dc2626" />
              <line x1="84" y1="142" x2="82" y2="76" stroke={gold} strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="82" cy="73" r="4.5" fill={gold} stroke={ink} strokeWidth="1.1" />
            </g>
          )}
          {(value === 3 || value === 4 || value === 5) && (
            <path d="M48 70 C49 58 71 58 72 70 Q60 64 48 70 Z" fill={hair} />
          )}
        </g>
      )}

      {value === 1 && (
        <path d="M48 124 H72 C71 131 66 134 60 134 C54 134 49 131 48 124 Z" fill="#a8a29e" stroke={ink} strokeWidth="1.3" />
      )}
      {value === 2 && (
        <g transform="rotate(-12 60 124)">
          <rect x="47" y="118" width="26" height="10" rx="3" fill="#fef3c7" stroke={ink} strokeWidth="1.2" />
          <circle cx="60" cy="123" r="2.6" fill="#dc2626" />
        </g>
      )}
    </g>
  );
}

/** Detailed Atmospheric Illustrated Portrait for Wizard, Narr & All 9 Anniversary Specials */
function renderDetailedSpecialScene(specialId: string): {
  badge: string;
  title: string;
  subtitle: string;
  borderGlow: string;
  cornerColor: string;
  cornerSize?: number;
  art: React.ReactNode;
} {
  const ink = '#14131c';
  const skin = '#f4d3b4';
  const gold = '#f5c542';

  switch (specialId) {
    case 'wizard':
      return {
        badge: 'W',
        title: 'WIZARD',
        subtitle: 'ZAUBERER',
        borderGlow: '#6366f1',
        cornerColor: '#e0e7ff',
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#0f1738" />
            <rect x="13" y="48" width="94" height="72" fill="#1e2d6b" opacity="0.82" />
            <circle cx="78" cy="64" r="24" fill="#fde047" opacity="0.18" />
            <circle cx="78" cy="64" r="14" fill="#fef08a" opacity="0.28" />
            <polygon points="13,136 32,96 52,136" fill="#0b1129" opacity="0.72" />
            <polygon points="68,136 92,92 107,136" fill="#0b1129" opacity="0.72" />
            <circle cx="26" cy="46" r="1.4" fill="#fef08a" opacity="0.9" />
            <circle cx="38" cy="56" r="1.1" fill="#bae6fd" opacity="0.8" />
            <circle cx="94" cy="44" r="1.5" fill="#fef08a" opacity="0.9" />

            <line x1="80" y1="64" x2="75" y2="144" stroke="#8b522a" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M75 68 Q80 56 85 68" stroke={gold} strokeWidth="2.2" fill="none" />
            <circle cx="80" cy="62" r="6" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.4" />
            <circle cx="80" cy="62" r="2.6" fill="#ffffff" />

            <path d="M30 144 C31 104 43 93 56 93 C69 93 78 104 80 144 Z" fill="#1e1b4b" stroke={ink} strokeWidth="1.5" />
            <path d="M43 144 L48 96 H64 L69 144 Z" fill="#3730a3" stroke={ink} strokeWidth="1.2" />
            <path d="M48 98 L56 140 L64 98" stroke={gold} strokeWidth="1.8" fill="none" opacity="0.9" />
            <ellipse cx="56" cy="77" rx="11.5" ry="13" fill={skin} stroke={ink} strokeWidth="1.4" />
            <circle cx="52.2" cy="75.5" r="1.25" fill={ink} />
            <circle cx="59.8" cy="75.5" r="1.25" fill={ink} />
            <path d="M49.5 72.5 Q52.5 71 54.5 73 M57.5 73 Q59.5 71 62.5 72.5" stroke="#e2e8f0" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M45 80 C44 96 50 112 56 116 C62 112 68 96 67 80 Q61 85 56 83 Q51 85 45 80 Z" fill="#e2e8f0" stroke={ink} strokeWidth="1.2" />
            <path d="M40 69 L56 38 L71 69 Z" fill="#312e81" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M42.5 64 Q56 60 68.5 64 L69.5 68 Q56 65 41.5 68 Z" fill={gold} />
            <ellipse cx="56" cy="69" rx="19" ry="4" fill="#312e81" stroke={gold} strokeWidth="1.3" />
            <circle cx="56" cy="53" r="2.2" fill="#fef08a" />
          </g>
        ),
      };

    case 'jester':
      return {
        badge: 'N',
        title: 'NARR',
        subtitle: 'KEIN STICH',
        borderGlow: '#ec4899',
        cornerColor: '#fbcfe8',
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#2d1033" />
            <rect x="13" y="44" width="94" height="78" fill="#521d59" opacity="0.72" />
            <circle cx="60" cy="84" r="32" fill="#fde047" opacity="0.2" />
            <path d="M13 32 Q28 70 18 138 H13 Z" fill="#7f1d1d" opacity="0.75" />
            <path d="M107 32 Q92 70 102 138 H107 Z" fill="#7f1d1d" opacity="0.75" />

            <path d="M33 144 C35 106 47 95 60 95 C73 95 85 106 87 144 Z" fill="#15803d" stroke={ink} strokeWidth="1.5" />
            <path d="M60 95 C73 95 85 106 87 144 H60 Z" fill="#b91c1c" stroke={ink} strokeWidth="1.2" />
            <path d="M40 100 L48 114 L54 103 L60 116 L66 103 L72 114 L80 100 Z" fill={gold} stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="48" cy="115" r="2" fill="#fef08a" />
            <circle cx="60" cy="117" r="2" fill="#fef08a" />
            <circle cx="72" cy="115" r="2" fill="#fef08a" />

            <ellipse cx="60" cy="79" rx="11.5" ry="12.5" fill={skin} stroke={ink} strokeWidth="1.4" />
            <circle cx="56" cy="77.5" r="1.3" fill={ink} />
            <circle cx="64" cy="77.5" r="1.3" fill={ink} />
            <circle cx="52.5" cy="81.5" r="1.8" fill="#f472b6" opacity="0.65" />
            <circle cx="67.5" cy="81.5" r="1.8" fill="#f472b6" opacity="0.65" />
            <path d="M54.5 83.5 Q60 88.5 65.5 83.5" stroke="#b91c1c" strokeWidth="1.6" fill="none" strokeLinecap="round" />

            <path d="M51 71 C40 58 29 58 30 71 C36 67 43 70 48 74 Z" fill="#ec4899" stroke={ink} strokeWidth="1.3" />
            <path d="M69 71 C80 58 91 58 90 71 C84 67 77 70 72 74 Z" fill="#2563eb" stroke={ink} strokeWidth="1.3" />
            <path d="M53 70 C55 48 65 48 67 70 Z" fill={gold} stroke={ink} strokeWidth="1.3" />
            <circle cx="30" cy="72" r="3.4" fill="#fde047" stroke={ink} strokeWidth="1.1" />
            <circle cx="90" cy="72" r="3.4" fill="#fde047" stroke={ink} strokeWidth="1.1" />
            <circle cx="60" cy="49" r="3.4" fill="#fde047" stroke={ink} strokeWidth="1.1" />
          </g>
        ),
      };

    case 'drache':
      return {
        badge: '↑',
        title: 'DRACHE',
        subtitle: 'HÖCHSTE KARTE',
        borderGlow: '#ef4444',
        cornerColor: '#fca5a5',
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#2e0a0b" />
            <rect x="13" y="48" width="94" height="72" fill="#6b1512" opacity="0.82" />
            <circle cx="60" cy="78" r="34" fill="#f97316" opacity="0.28" />
            <polygon points="13,142 36,102 60,142" fill="#1c0606" opacity="0.78" />
            <polygon points="62,142 90,96 107,142" fill="#1c0606" opacity="0.78" />

            <path d="M60 88 L20 56 C24 74 28 84 22 96 L44 96 Z" fill="#991b1b" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M60 88 L100 56 C96 74 92 84 98 96 L76 96 Z" fill="#991b1b" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M26 64 L54 88 M94 64 L66 88" stroke="#fca5a5" strokeWidth="1" opacity="0.5" />

            <path d="M44 142 C44 106 50 92 60 92 C70 92 76 106 76 142 Z" fill="#dc2626" stroke={ink} strokeWidth="1.5" />
            <path d="M52 142 L55 98 H65 L68 142 Z" fill="#f59e0b" opacity="0.82" />
            <path d="M54 108 H66 M53 118 H67 M52 128 H68" stroke="#92400e" strokeWidth="1.2" />

            <path d="M50 64 L40 44 L55 58 Z" fill="#fde68a" stroke={ink} strokeWidth="1.2" />
            <path d="M70 64 L80 44 L65 58 Z" fill="#fde68a" stroke={ink} strokeWidth="1.2" />

            <path d="M46 72 C46 58 74 58 74 72 L70 92 L60 97 L50 92 Z" fill="#dc2626" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="51,73 57,76 52,78" fill="#fef08a" />
            <polygon points="69,73 63,76 68,78" fill="#fef08a" />
            <path d="M54 96 Q60 112 66 96 Q60 104 54 96 Z" fill="#fde047" />
          </g>
        ),
      };

    case 'fee':
      return {
        badge: '✦',
        title: 'FEE',
        subtitle: 'BESIEGT DRACHE',
        borderGlow: '#ec4899',
        cornerColor: '#fbcfe8',
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#1b123b" />
            <rect x="13" y="48" width="94" height="74" fill="#3b1d66" opacity="0.78" />
            <circle cx="60" cy="76" r="32" fill="#f9a8d4" opacity="0.25" />
            <circle cx="28" cy="54" r="1.6" fill="#fef08a" />
            <circle cx="92" cy="52" r="1.4" fill="#fef08a" />
            <circle cx="86" cy="112" r="1.5" fill="#a5f3fc" />
            <circle cx="30" cy="108" r="1.3" fill="#fbcfe8" />

            <path d="M58 84 C34 52 18 66 28 86 C34 94 46 92 58 88 Z" fill="#f9a8d4" opacity="0.72" stroke="#ffffff" strokeWidth="1.2" />
            <path d="M62 84 C86 52 102 66 92 86 C86 94 74 92 62 88 Z" fill="#f9a8d4" opacity="0.72" stroke="#ffffff" strokeWidth="1.2" />
            <path d="M58 92 C38 94 30 114 44 118 C52 120 56 108 58 98 Z" fill="#c4b5fd" opacity="0.72" stroke="#ffffff" strokeWidth="1" />
            <path d="M62 92 C82 94 90 114 76 118 C68 120 64 108 62 98 Z" fill="#c4b5fd" opacity="0.72" stroke="#ffffff" strokeWidth="1" />

            <path d="M46 142 L53 92 H67 L74 142 Z" fill="#ec4899" stroke={ink} strokeWidth="1.3" />
            <path d="M52 104 Q60 112 68 104" stroke="#fef08a" strokeWidth="1.8" fill="none" />
            <path d="M47 72 C45 86 48 96 54 98 H66 C72 96 75 86 73 72 C73 56 47 56 47 72 Z" fill="#fde047" stroke={ink} strokeWidth="1.1" />
            <ellipse cx="60" cy="74" rx="10" ry="11.5" fill="#fff1df" stroke={ink} strokeWidth="1.3" />
            <circle cx="56.5" cy="73" r="1.2" fill={ink} />
            <circle cx="63.5" cy="73" r="1.2" fill={ink} />
            <path d="M57 79 Q60 81.5 63 79" stroke="#be185d" strokeWidth="1.2" fill="none" />
            <line x1="72" y1="112" x2="88" y2="72" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M88 64 L90 70 L96 72 L90 74 L88 80 L86 74 L80 72 L86 70 Z" fill="#fef08a" />
          </g>
        ),
      };

    case 'bombe':
      return {
        badge: '✕',
        title: 'BOMBE',
        subtitle: 'STICH VERNICHTET',
        borderGlow: '#94a3b8',
        cornerColor: '#e2e8f0',
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#181c26" />
            <rect x="13" y="48" width="94" height="74" fill="#2c3342" opacity="0.72" />
            <circle cx="76" cy="56" r="24" fill="#f59e0b" opacity="0.28" />
            <circle cx="60" cy="94" r="30" fill="#ef4444" opacity="0.14" />

            <circle cx="57" cy="96" r="27" fill="#1e293b" stroke="#64748b" strokeWidth="2.2" />
            <circle cx="57" cy="96" r="22" fill="#0f172a" opacity="0.65" />
            <path d="M41 88 C41 78 48 74 53 74" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.75" />
            <rect x="49" y="62" width="16" height="9" rx="2.5" fill="#475569" stroke="#cbd5e1" strokeWidth="1.3" />

            <path d="M57 62 C59 49 71 46 79 54" stroke="#d97706" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <path d="M80 42 L83 51 L92 53 L83 56 L80 65 L77 56 L68 53 L77 51 Z" fill="#fef08a" stroke="#f97316" strokeWidth="1.1" />
            <circle cx="80" cy="53" r="3.5" fill="#ffffff" />
            <path d="M50 89 L64 103 M64 89 L50 103" stroke="#ef4444" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
          </g>
        ),
      };

    case 'werwolf':
      return {
        badge: '☽',
        title: 'WERWOLF',
        subtitle: 'TRUMPF-TAUSCH',
        borderGlow: '#f59e0b',
        cornerColor: '#fde68a',
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#131629" />
            <rect x="13" y="48" width="94" height="72" fill="#23294d" opacity="0.78" />
            <circle cx="60" cy="68" r="28" fill="#fef08a" opacity="0.22" />
            <circle cx="60" cy="68" r="20" fill="#fef3c7" opacity="0.88" />
            <polygon points="13,142 25,94 37,142" fill="#0d111f" />
            <polygon points="83,142 95,90 107,142" fill="#0d111f" />

            <path d="M32 144 C34 108 46 96 60 96 C74 96 86 108 88 144 Z" fill="#332924" stroke={ink} strokeWidth="1.5" />
            <path d="M44 100 L52 114 L60 102 L68 114 L76 100" stroke="#78716c" strokeWidth="2.4" fill="none" strokeLinejoin="round" />
            <polygon points="44,72 41,46 54,64" fill="#443831" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="76,72 79,46 66,64" fill="#443831" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M44 74 C44 60 76 60 76 74 L71 96 L60 103 L49 96 Z" fill="#57473e" stroke={ink} strokeWidth="1.5" />
            <polygon points="51,76 57,79 52,81" fill="#facc15" />
            <polygon points="69,76 63,79 68,81" fill="#facc15" />
            <ellipse cx="60" cy="91" rx="4.5" ry="3" fill="#18181b" />
            <path d="M53 96 L56 100 L59 96 M61 96 L64 100 L67 96" fill="#ffffff" />
          </g>
        ),
      };

    case 'jongleur':
      return {
        badge: '7½',
        title: 'JONGLEUR',
        subtitle: 'KARTE WEITER',
        borderGlow: '#0ea5e9',
        cornerColor: '#bae6fd',
        cornerSize: 13.5,
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#0f294a" />
            <rect x="13" y="48" width="94" height="72" fill="#164e63" opacity="0.78" />
            <circle cx="60" cy="72" r="30" fill="#38bdf8" opacity="0.2" />

            <path d="M30 88 C32 42 88 42 90 88" stroke="#e0f2fe" strokeWidth="1.3" strokeDasharray="3 3" fill="none" opacity="0.7" />
            <circle cx="34" cy="70" r="6.5" fill="#ef4444" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx="51" cy="52" r="6.5" fill="#eab308" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx="69" cy="52" r="6.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx="86" cy="70" r="6.5" fill="#3b82f6" stroke="#ffffff" strokeWidth="1.2" />

            <path d="M36 144 C38 112 48 102 60 102 C72 102 82 112 84 144 Z" fill="#0284c7" stroke={ink} strokeWidth="1.4" />
            <path d="M46 104 L60 120 L74 104" fill={gold} stroke={ink} strokeWidth="1.1" />
            <ellipse cx="60" cy="88" rx="10.5" ry="11.5" fill={skin} stroke={ink} strokeWidth="1.4" />
            <circle cx="56.5" cy="87" r="1.2" fill={ink} />
            <circle cx="63.5" cy="87" r="1.2" fill={ink} />
            <path d="M56 93 Q60 96 64 93" stroke={ink} strokeWidth="1.3" fill="none" />
            <path d="M48 80 C50 70 70 70 72 80 Z" fill="#ea580c" stroke={ink} strokeWidth="1.2" />
          </g>
        ),
      };

    case 'wolke':
      return {
        badge: '9¾',
        title: 'WOLKE',
        subtitle: 'TIPP ±1',
        borderGlow: '#38bdf8',
        cornerColor: '#e0f2fe',
        cornerSize: 13.5,
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#1a345c" />
            <rect x="13" y="54" width="94" height="68" fill="#d97706" opacity="0.48" />
            <circle cx="72" cy="72" r="24" fill="#fde047" opacity="0.34" />
            <circle cx="72" cy="72" r="15" fill="#fef08a" opacity="0.9" />

            <path
              d="M28 114 C19 114 17 98 28 96 C29 80 46 74 58 84 C68 74 88 80 88 96 C98 98 98 114 88 114 Z"
              fill="#e0f2fe"
              stroke="#0369a1"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M34 109 C28 109 28 100 36 99 C38 90 50 88 57 93 C66 87 80 91 80 100 C87 101 87 109 80 109 Z"
              fill="#ffffff"
              opacity="0.75"
            />
            <text x="58" y="106" textAnchor="middle" fill="#0369a1" fontSize="14.5" fontWeight="900">
              ±1
            </text>
          </g>
        ),
      };

    case 'hexe':
      return {
        badge: '⇄',
        title: 'HEXE',
        subtitle: 'STICH-TAUSCH',
        borderGlow: '#8b5cf6',
        cornerColor: '#ddd6fe',
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#191036" />
            <rect x="13" y="48" width="94" height="72" fill="#311c63" opacity="0.78" />
            <circle cx="84" cy="54" r="14" fill="#fef08a" opacity="0.88" />
            <circle cx="89" cy="51" r="12" fill="#1f1342" />
            <circle cx="28" cy="50" r="1.4" fill="#4ade80" />
            <circle cx="38" cy="64" r="1.2" fill="#c4b5fd" />

            <line x1="22" y1="126" x2="96" y2="92" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
            <polygon points="86,97 102,84 100,103" fill="#d97706" stroke={ink} strokeWidth="1.2" />

            <path d="M36 144 C38 108 48 96 60 96 C72 96 82 108 84 144 Z" fill="#1e1b4b" stroke={ink} strokeWidth="1.5" />
            <path d="M46 74 C44 90 47 102 53 104 H67 C73 102 76 90 74 74 C74 58 46 58 46 74 Z" fill="#b45309" stroke={ink} strokeWidth="1.2" />
            <ellipse cx="60" cy="78" rx="10.5" ry="11.5" fill={skin} stroke={ink} strokeWidth="1.4" />
            <circle cx="56.5" cy="77" r="1.25" fill="#15803d" />
            <circle cx="63.5" cy="77" r="1.25" fill="#15803d" />
            <path d="M56 83 Q60 85.5 64 83" stroke={ink} strokeWidth="1.2" fill="none" />
            <path d="M45 69 L58 38 L73 69 Z" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="1.3" strokeLinejoin="round" />
            <ellipse cx="59" cy="69" rx="19" ry="4" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="1.3" />
            <circle cx="38" cy="108" r="6" fill="#4ade80" opacity="0.88" stroke="#bbf7d0" strokeWidth="1.2" />
          </g>
        ),
      };

    case 'vampir':
      return {
        badge: '◈',
        title: 'VAMPIR',
        subtitle: 'TRUMPF-KOPIE',
        borderGlow: '#dc2626',
        cornerColor: '#fecaca',
        art: (
          <g>
            <rect x="13" y="13" width="94" height="146" rx="5" fill="#1f090e" />
            <rect x="13" y="48" width="94" height="72" fill="#4f111c" opacity="0.78" />
            <circle cx="60" cy="66" r="24" fill="#dc2626" opacity="0.52" />
            <polygon points="15,138 22,94 29,138" fill="#120508" />
            <polygon points="91,138 98,94 105,138" fill="#120508" />

            <path d="M30 144 L40 66 L60 82 L80 66 L90 144 Z" fill="#18181b" stroke="#dc2626" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M46 144 L51 96 H69 L74 144 Z" fill="#7f1d1d" stroke={ink} strokeWidth="1.2" />
            <polygon points="60,96 54,114 60,122 66,114" fill="#f8fafc" />
            <circle cx="60" cy="104" r="3" fill="#dc2626" />

            <ellipse cx="60" cy="76" rx="11" ry="12.5" fill="#f1f5f9" stroke={ink} strokeWidth="1.4" />
            <path d="M49 71 C49 58 71 58 71 71 L60 66 Z" fill="#18181b" />
            <circle cx="56" cy="75" r="1.5" fill="#dc2626" />
            <circle cx="64" cy="75" r="1.5" fill="#dc2626" />
            <path d="M55 82 H65" stroke={ink} strokeWidth="1.3" />
            <polygon points="56.5,82 57.8,86 59.1,82" fill="#ffffff" />
            <polygon points="60.9,82 62.2,86 63.5,82" fill="#ffffff" />
          </g>
        ),
      };

    default:
      return {
        badge: 'W/N',
        title: 'WANDLER',
        subtitle: 'WIZARD / NARR',
        borderGlow: '#8b5cf6',
        cornerColor: '#e9d5ff',
        cornerSize: 12.5,
        art: (
          <g>
            <rect x="13" y="13" width="47" height="146" fill="#16214d" />
            <rect x="60" y="13" width="47" height="146" fill="#4a154b" />
            <line x1="60" y1="13" x2="60" y2="159" stroke="#fde047" strokeWidth="1.6" strokeDasharray="4 3" />
            <circle cx="60" cy="84" r="30" fill="#a855f7" opacity="0.24" />

            <path d="M32 144 C34 106 46 95 60 95 V144 Z" fill="#312e81" stroke={ink} strokeWidth="1.4" />
            <path d="M60 95 C74 95 86 106 88 144 H60 Z" fill="#be185d" stroke={ink} strokeWidth="1.4" />
            <ellipse cx="60" cy="78" rx="11.5" ry="12.5" fill={skin} stroke={ink} strokeWidth="1.4" />
            <circle cx="56" cy="77" r="1.3" fill="#4f46e5" />
            <circle cx="64" cy="77" r="1.3" fill="#ec4899" />
            <path d="M56 84 Q60 87 64 84" stroke={ink} strokeWidth="1.2" fill="none" />
            <path d="M41 70 L60 40 V70 Z" fill="#4338ca" stroke={gold} strokeWidth="1.3" />
            <path d="M60 70 C74 56 88 58 88 71 C80 68 70 70 60 70 Z" fill="#ec4899" stroke={gold} strokeWidth="1.3" />
            <circle cx="88" cy="72" r="3.2" fill="#fde047" stroke={ink} strokeWidth="1" />
          </g>
        ),
      };
  }
}

export function renderWizardFront(
  card: WizardCardSpec,
  _shell: CardShellPalette
): React.ReactNode {
  const frameDark = '#141724';

  if (card.kind === 'wizard' || card.kind === 'jester') {
    const sp = renderDetailedSpecialScene(card.kind);
    return (
      <g>
        <rect x="8" y="8" width="104" height="156" rx="8" fill={frameDark} stroke={sp.borderGlow} strokeWidth="2.2" />
        {sp.art}
        {renderWizardCardOverlayChrome({
          cornerText: sp.badge,
          cornerColor: sp.cornerColor,
          topTitle: sp.title,
          bottomSubtitle: sp.subtitle,
          bottomColor: sp.cornerColor,
          borderGlow: sp.borderGlow,
          cornerSize: sp.cornerSize ?? 15.5,
        })}
      </g>
    );
  }

  if (card.kind === 'special' && card.specialId) {
    const sp = renderDetailedSpecialScene(card.specialId);
    return (
      <g>
        <rect x="8" y="8" width="104" height="156" rx="8" fill={frameDark} stroke={sp.borderGlow} strokeWidth="2.2" />
        {sp.art}
        {renderWizardCardOverlayChrome({
          cornerText: sp.badge,
          cornerColor: sp.cornerColor,
          topTitle: sp.title,
          bottomSubtitle: sp.subtitle,
          bottomColor: sp.cornerColor,
          borderGlow: sp.borderGlow,
          cornerSize: sp.cornerSize ?? 14.5,
        })}
      </g>
    );
  }

  const suit = card.suit ?? 'blue';
  const sm = SUIT_META[suit];
  const val = Math.max(1, Math.min(13, card.value ?? 1));
  const charName = WIZARD_CHARACTER_NAMES[val] ?? sm.folk;

  return (
    <g>
      <rect x="8" y="8" width="104" height="156" rx="8" fill={frameDark} stroke={sm.borderGlow} strokeWidth="2" />
      {renderSuitRealmBackdrop(suit)}
      {renderWizardCharacterPortrait(val, suit)}
      {renderWizardCardOverlayChrome({
        cornerText: String(val),
        cornerColor: sm.numColor,
        topTitle: charName.toUpperCase(),
        bottomSubtitle: sm.folk.toUpperCase(),
        bottomColor: sm.trim,
        borderGlow: sm.borderGlow,
        cornerSize: val >= 10 ? 14.5 : 16,
      })}
    </g>
  );
}

export function renderWizardBack(shell: CardShellPalette): React.ReactNode {
  return (
    <g>
      <circle cx="60" cy="86" r="36" fill="none" stroke="#818cf8" strokeWidth="1.6" strokeDasharray="4 3" />
      <circle cx="60" cy="86" r="26" fill="#312e81" opacity="0.55" stroke="#fde047" strokeWidth="1.4" />
      <circle cx="60" cy="44" r="3.2" fill="#3b82f6" />
      <circle cx="96" cy="86" r="3.2" fill="#ef4444" />
      <circle cx="60" cy="128" r="3.2" fill="#10b981" />
      <circle cx="24" cy="86" r="3.2" fill="#eab308" />
      <path
        d="M60 63 L64 81 L81 86 L64 91 L60 109 L56 91 L39 86 L56 81 Z"
        fill="#fde047"
      />
      <text x="60" y="146" textAnchor="middle" fill={shell.backInk} fontSize="10.5" fontWeight="900" letterSpacing="2">
        WIZARD
      </text>
    </g>
  );
}
