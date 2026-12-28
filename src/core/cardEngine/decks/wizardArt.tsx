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

/**
 * Character names 1..13 inspired by the classic AMIGO German Wizard edition
 * (matching Fischer, Bauer, Soldatin, Händlerin, Priesterin, Kriegerin, Prinz from the manual).
 */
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

/** Classic Wizard guild / suit glyph shown under corner numbers (like AMIGO deck) */
function renderWizardSuitGlyph(
  suit: WizardCardSuit,
  cx: number,
  cy: number,
  color: string
): React.ReactNode {
  return (
    <g
      transform={`translate(${cx} ${cy})`}
      stroke={color}
      strokeWidth="1.45"
      fill="none"
      strokeLinecap="round"
    >
      {suit === 'blue' && (
        <path
          d="M0 -4.2 L3 1.4 A3 3 0 1 1 -3 1.4 Z"
          fill={color}
          fillOpacity="0.35"
        />
      )}
      {suit === 'red' && (
        <g>
          <circle cx="0" cy="-2" r="2.4" />
          <line x1="0" y1="0.7" x2="0" y2="4.8" />
          <line x1="-2.4" y1="2.8" x2="2.4" y2="2.8" />
        </g>
      )}
      {suit === 'green' && (
        <g>
          <path d="M-2.3 -3.3 C2.3 -4.2 3.3 0 0 4.3" />
          <line x1="-2.3" y1="0" x2="2.3" y2="0" />
        </g>
      )}
      {suit === 'yellow' && (
        <g>
          <circle cx="0" cy="-1.2" r="2.5" />
          <line x1="0" y1="1.5" x2="0" y2="4.8" />
        </g>
      )}
    </g>
  );
}

/** Atmospheric realm backdrop behind each Wizard character portrait */
function renderSuitRealmBackdrop(suit: WizardCardSuit): React.ReactNode {
  const sm = SUIT_META[suit];
  return (
    <g>
      {/* Layered Twilight Sky */}
      <rect x="13" y="13" width="94" height="146" rx="5" fill={sm.skyTop} />
      <rect x="13" y="48" width="94" height="68" fill={sm.skyMid} opacity="0.78" />
      {/* Soft Magical Horizon Halo behind Character */}
      <circle cx="60" cy="84" r="34" fill={sm.skyGlow} opacity="0.22" />
      <circle cx="60" cy="84" r="20" fill={sm.skyGlow} opacity="0.16" />

      {/* Realm-Specific Background Silhouette */}
      {suit === 'blue' && (
        /* Menschen: Distant Castle Towers & Rolling Coast */
        <g fill={sm.terrain} opacity="0.65">
          <rect x="18" y="96" width="12" height="40" />
          <polygon points="16,96 24,84 32,96" />
          <rect x="88" y="102" width="14" height="34" />
          <path d="M13 128 Q45 116 107 128 V159 H13 Z" />
        </g>
      )}
      {suit === 'red' && (
        /* Zwerge: Volcanic Mountain Peaks & Forge Ember Glow */
        <g>
          <polygon points="13,138 34,92 56,138" fill={sm.terrain} opacity="0.72" />
          <polygon points="62,138 88,88 107,138" fill={sm.terrain} opacity="0.72" />
          <circle cx="38" cy="60" r="1.4" fill="#fde047" opacity="0.7" />
          <circle cx="84" cy="54" r="1.2" fill="#fb923c" opacity="0.75" />
          <rect x="13" y="132" width="94" height="27" fill={sm.terrain} opacity="0.75" />
        </g>
      )}
      {suit === 'green' && (
        /* Elfen: Enchanted Tall Woodland Pines & Fireflies */
        <g>
          <polygon points="15,138 25,84 35,138" fill={sm.terrain} opacity="0.7" />
          <polygon points="84,138 95,80 106,138" fill={sm.terrain} opacity="0.7" />
          <circle cx="32" cy="58" r="1.5" fill="#d9f99d" opacity="0.85" />
          <circle cx="88" cy="64" r="1.3" fill="#6ee7b7" opacity="0.85" />
          <rect x="13" y="132" width="94" height="27" fill={sm.terrain} opacity="0.75" />
        </g>
      )}
      {suit === 'yellow' && (
        /* Riesen: Sunlit Highland Mesas & Sun Disk */
        <g>
          <circle cx="60" cy="64" r="18" fill="#fef08a" opacity="0.22" />
          <path d="M13 124 L26 104 H42 L50 124 L74 124 L84 100 H98 L107 124 V159 H13 Z" fill={sm.terrain} opacity="0.68" />
        </g>
      )}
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
      {/* Back-Layer Props (Staves, Weapons, Cloaks) */}
      {value === 3 && (
        /* Fischer: Fishing Rod arcing over shoulder */
        <path
          d="M36 138 L86 48 Q94 56 91 74"
          stroke="#d6b48a"
          strokeWidth="2.1"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {value === 4 && (
        /* Bauer: Pitchfork / Wheat Staff */
        <g stroke="#d6b48a" strokeWidth="2.2" strokeLinecap="round" fill="none">
          <line x1="84" y1="138" x2="80" y2="56" />
          <path d="M75 46 V57 H85 V46 M80 45 V57" />
        </g>
      )}
      {value === 5 && (
        /* Soldatin: Broadsword held across body */
        <g>
          <line x1="34" y1="126" x2="86" y2="52" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="40" y1="106" x2="54" y2="116" stroke={gold} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {value === 8 && (
        /* Kriegerin: Battle Shield & Spear */
        <g>
          <line x1="85" y1="138" x2="83" y2="44" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="83,38 87,49 79,49" fill="#f8fafc" stroke={ink} strokeWidth="1" />
        </g>
      )}
      {value === 9 && (
        /* Ritter: Upright Lance with Pennant */
        <g>
          <line x1="86" y1="138" x2="86" y2="42" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="86,44 100,50 86,56" fill={sm.borderGlow} />
        </g>
      )}

      {/* Character Cloak & Torso */}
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
      {/* Rank Collar / Trim */}
      {value >= 10 && (
        <path
          d="M42 100 Q60 112 78 100 L75 110 Q60 120 45 110 Z"
          fill={value >= 12 ? '#fffbeb' : gold}
          stroke={ink}
          strokeWidth="1.1"
        />
      )}
      {value === 6 && (
        /* Händlerin: Merchant shawl + coin pouch */
        <g>
          <path d="M44 102 Q60 116 76 102" stroke={gold} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <circle cx="72" cy="124" r="6.5" fill={gold} stroke={ink} strokeWidth="1.2" />
        </g>
      )}
      {value === 8 && (
        /* Kriegerin: Round Metal Shield on left */
        <g>
          <circle cx="38" cy="120" r="12" fill={sm.tunic} stroke={gold} strokeWidth="2.2" />
          <circle cx="38" cy="120" r="4" fill={gold} />
        </g>
      )}

      {/* Long Hair Behind Face (Female Characters & Elves) */}
      {(isFemale || isElf) && value !== 7 && value !== 9 && (
        <path
          d="M45 76 C43 92 45 104 51 106 H69 C75 104 77 92 75 76 C75 60 45 60 45 76 Z"
          fill={hair}
          stroke={ink}
          strokeWidth="1.2"
        />
      )}

      {/* Pointed Elf Ears (Grün) */}
      {isElf && value !== 9 && (
        <g fill={skin} stroke={ink} strokeWidth="1.1">
          <polygon points="48,74 40,70 47,80" />
          <polygon points="72,74 80,70 73,80" />
        </g>
      )}

      {/* Head / Face (or Knight's Visor Helm for Rank 9) */}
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
          {/* Eyes */}
          <circle cx="55.8" cy="75" r="1.25" fill={ink} />
          <circle cx="64.2" cy="75" r="1.25" fill={ink} />
          {/* Subtle Mouth */}
          <path d="M57 82.5 Q60 84.2 63 82.5" stroke={ink} strokeWidth="1.1" fill="none" strokeLinecap="round" />

          {/* Dwarven / King Beard (for male dwarfs, King, or Fischer) */}
          {!isFemale && (isDwarf || value === 13 || value === 3) && (
            <path
              d="M49 81 C49 92 54 98 60 99 C66 98 71 92 71 81 Q65 86 60 84 Q55 86 49 81 Z"
              fill={value === 13 || value === 3 ? '#d6d3d1' : hair}
              stroke={ink}
              strokeWidth="1.1"
            />
          )}

          {/* Hair Fringe / Headwear per Rank */}
          {value === 1 && (
            /* Bettler: Worn Hood */
            <path d="M44 82 C44 58 76 58 76 82 C72 67 48 67 44 82 Z" fill="#57534e" stroke={ink} strokeWidth="1.3" />
          )}
          {value === 2 && (
            /* Botin: Hooded Cloak + Winged Cap */
            <path d="M46 69 C48 58 72 58 74 69 Q60 65 46 69 Z" fill={sm.trim} stroke={ink} strokeWidth="1.2" />
          )}
          {value === 6 && (
            /* Händlerin: Merchant Headscarf */
            <path d="M45 78 C44 58 76 58 75 78 C71 65 49 65 45 78 Z" fill={sm.trim} stroke={ink} strokeWidth="1.2" />
          )}
          {value === 7 && (
            /* Priesterin: White Temple Veil & Golden Halo (matches PDF Blue 7!) */
            <g>
              <circle cx="60" cy="72" r="18" fill="none" stroke={gold} strokeWidth="1.8" opacity="0.82" />
              <path d="M43 96 L46 66 C48 56 72 56 74 66 L77 96 L69 96 L68 72 C64 65 56 65 52 72 L51 96 Z" fill="#f8fafc" stroke={ink} strokeWidth="1.2" />
            </g>
          )}
          {value === 8 && (
            /* Kriegerin: Combat Headband / Helmet */
            <path d="M47 68 C49 58 71 58 73 68 Z" fill="#94a3b8" stroke={ink} strokeWidth="1.2" />
          )}
          {value === 10 && (
            /* Fürstin: Noble Circlet with Gem */
            <g>
              <path d="M48 66 Q60 60 72 66" stroke={gold} strokeWidth="2.8" fill="none" strokeLinecap="round" />
              <circle cx="60" cy="63" r="2.6" fill={sm.borderGlow} stroke={gold} strokeWidth="1" />
            </g>
          )}
          {value === 11 && (
            /* Prinz: Golden Coronet */
            <path d="M48 66 L51 56 L56 62 L60 54 L64 62 L69 56 L72 66 Z" fill={gold} stroke={ink} strokeWidth="1.1" />
          )}
          {value === 12 && (
            /* Königin: Elegant Pointed Tiara */
            <g>
              <path d="M46 66 L49 53 L55 60 L60 49 L65 60 L71 53 L74 66 Z" fill={gold} stroke={ink} strokeWidth="1.2" />
              <circle cx="60" cy="50" r="2.2" fill={sm.borderGlow} />
            </g>
          )}
          {value === 13 && (
            /* König: Grand Royal Crown + Scepter */
            <g>
              <path d="M44 65 L47 48 L54 57 L60 44 L66 57 L73 48 L76 65 Z" fill={gold} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
              <circle cx="60" cy="44" r="2.5" fill="#dc2626" />
              <line x1="84" y1="142" x2="82" y2="76" stroke={gold} strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="82" cy="73" r="4.5" fill={gold} stroke={ink} strokeWidth="1.1" />
            </g>
          )}
          {(value === 3 || value === 4 || value === 5) && (
            /* Natural Hair Crown */
            <path d="M48 70 C49 58 71 58 72 70 Q60 64 48 70 Z" fill={hair} />
          )}
        </g>
      )}

      {/* Foreground Prop for Rank 1 (Bowl) & Rank 2 (Sealed Scroll) */}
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

/** Atmospheric minimal scene illustration for each of the 9 Anniversary special cards */
function renderWizardSpecialArt(specialId: string): {
  badge: string;
  title: string;
  color: string;
  scene: React.ReactNode;
} {
  switch (specialId) {
    case 'gestaltenwandler':
      return {
        badge: 'W/N',
        title: 'WANDLER',
        color: '#7c3aed',
        scene: (
          <g>
            <path d="M60 46 L42 94 H60 Z" fill="#4f46e5" stroke="#fef3c7" strokeWidth="1.3" />
            <path d="M60 46 C72 56 80 72 78 94 H60 Z" fill="#ec4899" stroke="#fef3c7" strokeWidth="1.3" />
            <circle cx="77" cy="94" r="3" fill="#fde047" />
            <circle cx="60" cy="76" r="10" fill="#1e1b4b" stroke="#fde047" strokeWidth="1.3" />
          </g>
        ),
      };
    case 'drache':
      return {
        badge: '↑',
        title: 'DRACHE',
        color: '#dc2626',
        scene: (
          <g>
            <path
              d="M28 74 C36 52 50 56 58 68 C66 54 82 50 92 72 C78 72 72 80 68 90 L76 106 L60 98 L46 108 L52 90 C44 82 36 74 28 74 Z"
              fill="#dc2626"
              stroke="#fef08a"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <circle cx="57" cy="72" r="1.8" fill="#fef08a" />
            <circle cx="64" cy="72" r="1.8" fill="#fef08a" />
          </g>
        ),
      };
    case 'fee':
      return {
        badge: '✦',
        title: 'FEE',
        color: '#ec4899',
        scene: (
          <g>
            <ellipse cx="47" cy="74" rx="14" ry="9" transform="rotate(-24 47 74)" fill="#f9a8d4" opacity="0.72" stroke="#ffffff" strokeWidth="1.2" />
            <ellipse cx="73" cy="74" rx="14" ry="9" transform="rotate(24 73 74)" fill="#f9a8d4" opacity="0.72" stroke="#ffffff" strokeWidth="1.2" />
            <ellipse cx="50" cy="91" rx="10" ry="6" transform="rotate(20 50 91)" fill="#c4b5fd" opacity="0.7" />
            <ellipse cx="70" cy="91" rx="10" ry="6" transform="rotate(-20 70 91)" fill="#c4b5fd" opacity="0.7" />
            <circle cx="60" cy="72" r="4.5" fill="#fef08a" />
            <polygon points="60,77 54,99 66,99" fill="#ec4899" />
          </g>
        ),
      };
    case 'bombe':
      return {
        badge: '✕',
        title: 'BOMBE',
        color: '#475569',
        scene: (
          <g>
            <circle cx="58" cy="88" r="21" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.8" />
            <rect x="52" y="62" width="12" height="7" rx="2" fill="#475569" stroke="#cbd5e1" strokeWidth="1.2" />
            <path d="M58 62 C60 52 70 50 76 54" stroke="#f59e0b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M77 48 L79 54 L85 55 L79 57 L77 63 L75 57 L69 55 L75 54 Z" fill="#fde047" />
            <path d="M48 82 C48 76 52 74 55 74" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        ),
      };
    case 'werwolf':
      return {
        badge: '☽',
        title: 'WERWOLF',
        color: '#b45309',
        scene: (
          <g>
            <circle cx="60" cy="74" r="22" fill="#fef08a" opacity="0.82" />
            <path
              d="M42 106 L48 82 L46 66 L55 74 L63 72 L70 64 L71 80 L79 88 L70 92 L74 106 Z"
              fill="#292524"
              stroke="#f59e0b"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <circle cx="57" cy="81" r="1.6" fill="#facc15" />
            <circle cx="65" cy="81" r="1.6" fill="#facc15" />
          </g>
        ),
      };
    case 'jongleur':
      return {
        badge: '7½',
        title: 'JONGLEUR',
        color: '#0284c7',
        scene: (
          <g>
            <path d="M40 84 C42 54 78 54 80 84" stroke="#bae6fd" strokeWidth="1.4" strokeDasharray="3 3" fill="none" />
            <circle cx="44" cy="70" r="6.5" fill="#ef4444" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx="60" cy="56" r="6.5" fill="#eab308" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx="76" cy="70" r="6.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.2" />
            <circle cx="60" cy="85" r="7" fill="#fde6c4" />
            <path d="M46 106 C46 95 74 95 74 106 Z" fill="#0284c7" />
          </g>
        ),
      };
    case 'wolke':
      return {
        badge: '9¾',
        title: 'WOLKE',
        color: '#0ea5e9',
        scene: (
          <g>
            <circle cx="72" cy="68" r="13" fill="#facc15" opacity="0.9" />
            <path
              d="M34 94 C28 94 26 84 34 82 C35 71 48 67 56 74 C63 68 78 72 78 83 C86 84 86 94 78 94 Z"
              fill="#e0f2fe"
              stroke="#0284c7"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <text x="58" y="89" textAnchor="middle" fill="#0369a1" fontSize="11.5" fontWeight="900">
              ±1
            </text>
          </g>
        ),
      };
    case 'hexe':
      return {
        badge: '⇄',
        title: 'HEXE',
        color: '#7c3aed',
        scene: (
          <g>
            <line x1="32" y1="98" x2="86" y2="82" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
            <polygon points="82,83 94,76 92,89" fill="#d97706" />
            <path d="M45 78 L58 52 L69 78 Z" fill="#1e1b4b" stroke="#c4b5fd" strokeWidth="1.2" />
            <ellipse cx="57" cy="78" rx="16" ry="3.5" fill="#1e1b4b" stroke="#c4b5fd" strokeWidth="1.1" />
            <circle cx="68" cy="60" r="3" fill="#4ade80" />
          </g>
        ),
      };
    default:
      return {
        badge: '◈',
        title: 'VAMPIR',
        color: '#991b1b',
        scene: (
          <g>
            <circle cx="60" cy="70" r="18" fill="#dc2626" opacity="0.45" />
            <path d="M36 106 L44 66 L60 76 L76 66 L84 106 Z" fill="#18181b" stroke="#ef4444" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="60" cy="74" r="9" fill="#f1f5f9" />
            <circle cx="56.5" cy="73" r="1.4" fill="#dc2626" />
            <circle cx="63.5" cy="73" r="1.4" fill="#dc2626" />
            <polygon points="57,78 58.2,82 59.4,78" fill="#ffffff" />
            <polygon points="60.6,78 61.8,82 63,78" fill="#ffffff" />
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
    const isWiz = card.kind === 'wizard';
    const col = isWiz ? '#4f46e5' : '#db2777';
    const corner = isWiz ? 'W' : 'N';
    return (
      <g>
        <rect x="8" y="8" width="104" height="156" rx="8" fill={frameDark} stroke={col} strokeWidth="2.2" />
        <rect x="13" y="29" width="94" height="112" rx="6" fill={isWiz ? '#1e2952' : '#3a1638'} />
        <circle cx="28" cy="43" r="1.2" fill="#fef08a" opacity="0.8" />
        <circle cx="88" cy="40" r="1.5" fill="#fef08a" opacity="0.8" />
        <circle cx="94" cy="64" r="1" fill="#bae6fd" opacity="0.7" />
        <circle cx="26" cy="74" r="1.1" fill="#bae6fd" opacity="0.6" />

        <text x="16" y="24" fill="#f8fafc" fontSize="14.5" fontWeight="900">{corner}</text>
        <text x="104" y="24" textAnchor="end" fill="#f8fafc" fontSize="14.5" fontWeight="900">{corner}</text>
        <text x="16" y="158" fill="#f8fafc" fontSize="14.5" fontWeight="900">{corner}</text>
        <text x="104" y="158" textAnchor="end" fill="#f8fafc" fontSize="14.5" fontWeight="900">{corner}</text>

        {isWiz ? (
          <g>
            <circle cx="78" cy="64" r="14" fill="#fde047" opacity="0.22" />
            <line x1="78" y1="64" x2="74" y2="132" stroke="#b45309" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="78" cy="64" r="5.5" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.4" />
            <path d="M35 134 C37 104 45 90 56 90 C67 90 73 104 75 134 Z" fill="#312e81" stroke="#818cf8" strokeWidth="1.4" />
            <circle cx="56" cy="78" r="9" fill="#fde6c4" />
            <path d="M48 82 C48 93 52 98 56 98 C60 98 64 93 64 82 Z" fill="#e2e8f0" />
            <path d="M42 70 L56 41 L70 70 Z" fill="#4338ca" stroke="#c7d2fe" strokeWidth="1.3" />
            <ellipse cx="56" cy="70" rx="18" ry="3.6" fill="#4338ca" stroke="#fde047" strokeWidth="1.3" />
          </g>
        ) : (
          <g>
            <path d="M36 134 C38 106 48 94 60 94 C72 94 82 106 84 134 Z" fill="#16a34a" stroke="#86efac" strokeWidth="1.3" />
            <polygon points="60,94 46,112 60,122 74,112" fill="#facc15" opacity="0.85" />
            <circle cx="60" cy="82" r="9.5" fill="#fde6c4" />
            <circle cx="56.5" cy="80.5" r="1.2" fill="#1e293b" />
            <circle cx="63.5" cy="80.5" r="1.2" fill="#1e293b" />
            <path d="M56 86 Q60 89 64 86" stroke="#b91c1c" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            <path d="M51 74 C42 62 34 62 34 72" stroke="#ec4899" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M69 74 C78 62 86 62 86 72" stroke="#3b82f6" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M54 73 C56 54 64 54 66 73" fill="#eab308" />
            <circle cx="34" cy="73" r="3" fill="#fde047" />
            <circle cx="86" cy="73" r="3" fill="#fde047" />
            <circle cx="60" cy="54" r="3" fill="#fde047" />
          </g>
        )}

        <text x="60" y="157" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="900" letterSpacing="1.2">
          {isWiz ? 'WIZARD' : 'NARR'}
        </text>
      </g>
    );
  }

  if (card.kind === 'special' && card.specialId) {
    const sp = renderWizardSpecialArt(card.specialId);
    return (
      <g>
        <rect x="8" y="8" width="104" height="156" rx="8" fill={frameDark} stroke={sp.color} strokeWidth="2.3" />
        <rect x="13" y="29" width="94" height="112" rx="6" fill="#1d2238" stroke={sp.color} strokeWidth="1" opacity="0.95" />
        <text x="15" y="24" fill="#fde68a" fontSize="11.5" fontWeight="900">{sp.badge}</text>
        <text x="105" y="24" textAnchor="end" fill="#fde68a" fontSize="11.5" fontWeight="900">{sp.badge}</text>
        <text x="15" y="158" fill="#fde68a" fontSize="11.5" fontWeight="900">{sp.badge}</text>
        <text x="105" y="158" textAnchor="end" fill="#fde68a" fontSize="11.5" fontWeight="900">{sp.badge}</text>
        {sp.scene}
        <text x="60" y="157" textAnchor="middle" fill="#f8fafc" fontSize="9.4" fontWeight="900" letterSpacing="0.9">
          {sp.title}
        </text>
      </g>
    );
  }

  // ---- ORIGINAL-INSPIRED WIZARD CHARACTER NUMBER CARD (1..13) ----
  const suit = card.suit ?? 'blue';
  const sm = SUIT_META[suit];
  const val = Math.max(1, Math.min(13, card.value ?? 1));
  const charName = WIZARD_CHARACTER_NAMES[val] ?? sm.folk;

  return (
    <g>
      {/* Signature Black Gothic Wizard Frame */}
      <rect x="8" y="8" width="104" height="156" rx="8" fill={frameDark} stroke={sm.borderGlow} strokeWidth="2" />

      {/* Atmospheric Suit Realm Landscape & Character Portrait */}
      {renderSuitRealmBackdrop(suit)}
      {renderWizardCharacterPortrait(val, suit)}

      {/* Subtle Dark Vignette Bars Top & Bottom so Name + 4 Corners Pop Clearly */}
      <rect x="13" y="13" width="94" height="20" rx="4" fill="#0d101c" fillOpacity="0.62" />
      <rect x="13" y="140" width="94" height="19" rx="4" fill="#0d101c" fillOpacity="0.64" />

      {/* Top Center Character Name (like AMIGO "BAUER", "HÄNDLERIN", "PRINZ") */}
      <text
        x="60"
        y="25.5"
        textAnchor="middle"
        fill="#fef9c3"
        fontSize="8.6"
        fontWeight="900"
        letterSpacing="0.6"
      >
        {charName.toUpperCase()}
      </text>

      {/* Bottom Folk Label */}
      <text
        x="60"
        y="153"
        textAnchor="middle"
        fill={sm.trim}
        fontSize="7.6"
        fontWeight="800"
        opacity="0.88"
        letterSpacing="0.9"
      >
        {sm.folk.toUpperCase()}
      </text>

      {/* Luminous 4-Corner Numbers + Authentic Suit Glyphs (crisp in hand fan!) */}
      <text
        x="16"
        y="28.5"
        fill={sm.numColor}
        stroke="#090c14"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize={val >= 10 ? '14.5' : '16'}
        fontWeight="900"
      >
        {val}
      </text>
      {renderWizardSuitGlyph(suit, 21.5, 39.5, sm.numColor)}

      <text
        x="104"
        y="28.5"
        textAnchor="end"
        fill={sm.numColor}
        stroke="#090c14"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize={val >= 10 ? '14.5' : '16'}
        fontWeight="900"
      >
        {val}
      </text>
      {renderWizardSuitGlyph(suit, 98.5, 39.5, sm.numColor)}

      <text
        x="16"
        y="155"
        fill={sm.numColor}
        stroke="#090c14"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize={val >= 10 ? '14.5' : '16'}
        fontWeight="900"
      >
        {val}
      </text>
      <text
        x="104"
        y="155"
        textAnchor="end"
        fill={sm.numColor}
        stroke="#090c14"
        strokeWidth="2.6"
        paintOrder="stroke"
        fontSize={val >= 10 ? '14.5' : '16'}
        fontWeight="900"
      >
        {val}
      </text>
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
