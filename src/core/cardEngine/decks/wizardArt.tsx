import React from 'react';
import type { CardShellPalette } from '../themePalette';
import type { WizardCardSpec, WizardCardSuit } from '../types';

const SUIT_META: Record<
  WizardCardSuit,
  { label: string; color: string; bgTop: string; bgBot: string }
> = {
  blue: { label: 'MENSCHEN', color: '#1d4ed8', bgTop: '#3b82f6', bgBot: '#1e3a8a' },
  red: { label: 'ZWERGE', color: '#b91c1c', bgTop: '#ef4444', bgBot: '#7f1d1d' },
  green: { label: 'ELFEN', color: '#047857', bgTop: '#10b981', bgBot: '#064e3b' },
  yellow: { label: 'RIESEN', color: '#b45309', bgTop: '#f59e0b', bgBot: '#78350f' },
};

/** Classic Wizard guild / suit glyph shown under corner numbers (like AMIGO deck) */
function renderWizardSuitGlyph(
  suit: WizardCardSuit,
  cx: number,
  cy: number,
  color: string
): React.ReactNode {
  return (
    <g transform={`translate(${cx} ${cy})`} stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round">
      {suit === 'blue' && (
        /* Water / Spear drop */
        <path d="M0 -4.5 L3.2 1.5 A3.2 3.2 0 1 1 -3.2 1.5 Z" fill={color} fillOpacity="0.3" />
      )}
      {suit === 'red' && (
        /* Flame / Hammer T-Ankh */
        <g>
          <circle cx="0" cy="-2" r="2.6" />
          <line x1="0" y1="0.8" x2="0" y2="5" />
          <line x1="-2.6" y1="3" x2="2.6" y2="3" />
        </g>
      )}
      {suit === 'green' && (
        /* Elven Leaf / Staff */
        <g>
          <path d="M-2.5 -3.5 C2.5 -4.5 3.5 0 0 4.5" />
          <line x1="-2.5" y1="0" x2="2.5" y2="0" />
        </g>
      )}
      {suit === 'yellow' && (
        /* Giant Sun / Orb */
        <g>
          <circle cx="0" cy="-1.2" r="2.7" />
          <line x1="0" y1="1.6" x2="0" y2="5" />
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
            {/* Half Wizard Hat / Half Jester Cap */}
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
            {/* Winged Crimson Dragon Silhouette */}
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
            {/* Glowing Fairy Wings + Sparkles */}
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
            {/* Broomstick + Pointed Witch Hat */}
            <line x1="32" y1="98" x2="86" y2="82" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
            <polygon points="82,83 94,76 92,89" fill="#d97706" />
            <path d="M45 78 L58 52 L69 78 Z" fill="#1e1b4b" stroke="#c4b5fd" strokeWidth="1.2" />
            <ellipse cx="57" cy="78" rx="16" ry="3.5" fill="#1e1b4b" stroke="#c4b5fd" strokeWidth="1.1" />
            <circle cx="68" cy="60" r="3" fill="#4ade80" />
          </g>
        ),
      };
    default:
      // Vampir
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
  shell: CardShellPalette
): React.ReactNode {
  // All Wizard cards have the iconic dark gothic inner trim + 4-corner indices!
  const frameDark = '#151826';

  if (card.kind === 'wizard' || card.kind === 'jester') {
    const isWiz = card.kind === 'wizard';
    const col = isWiz ? '#4f46e5' : '#db2777';
    const corner = isWiz ? 'W' : 'N';
    return (
      <g>
        <rect x="8" y="8" width="104" height="156" rx="8" fill={frameDark} stroke={col} strokeWidth="2.2" />
        {/* Starry Twilight Scene Backdrop */}
        <rect x="13" y="29" width="94" height="112" rx="6" fill={isWiz ? '#1e2952' : '#3a1638'} />
        <circle cx="28" cy="43" r="1.2" fill="#fef08a" opacity="0.8" />
        <circle cx="88" cy="40" r="1.5" fill="#fef08a" opacity="0.8" />
        <circle cx="94" cy="64" r="1" fill="#bae6fd" opacity="0.7" />
        <circle cx="26" cy="74" r="1.1" fill="#bae6fd" opacity="0.6" />

        {/* All 4 Corner Indices (AMIGO style!) */}
        <text x="16" y="24" fill="#f8fafc" fontSize="14.5" fontWeight="900">{corner}</text>
        <text x="104" y="24" textAnchor="end" fill="#f8fafc" fontSize="14.5" fontWeight="900">{corner}</text>
        <text x="16" y="158" fill="#f8fafc" fontSize="14.5" fontWeight="900">{corner}</text>
        <text x="104" y="158" textAnchor="end" fill="#f8fafc" fontSize="14.5" fontWeight="900">{corner}</text>

        {isWiz ? (
          /* Robed Wizard with Glowing Staff */
          <g>
            <circle cx="78" cy="64" r="14" fill="#fde047" opacity="0.22" />
            <line x1="78" y1="64" x2="74" y2="132" stroke="#b45309" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="78" cy="64" r="5.5" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.4" />
            {/* Pointed Wizard Hat + Robe */}
            <path d="M35 134 C37 104 45 90 56 90 C67 90 73 104 75 134 Z" fill="#312e81" stroke="#818cf8" strokeWidth="1.4" />
            <circle cx="56" cy="78" r="9" fill="#fde6c4" />
            <path d="M48 82 C48 93 52 98 56 98 C60 98 64 93 64 82 Z" fill="#e2e8f0" />
            <path d="M42 70 L56 41 L70 70 Z" fill="#4338ca" stroke="#c7d2fe" strokeWidth="1.3" />
            <ellipse cx="56" cy="70" rx="18" ry="3.6" fill="#4338ca" stroke="#fde047" strokeWidth="1.3" />
          </g>
        ) : (
          /* Playful Jester with 3-Pointed Bell Cap */
          <g>
            <path d="M36 134 C38 106 48 94 60 94 C72 94 82 106 84 134 Z" fill="#16a34a" stroke="#86efac" strokeWidth="1.3" />
            <polygon points="60,94 46,112 60,122 74,112" fill="#facc15" opacity="0.85" />
            <circle cx="60" cy="82" r="9.5" fill="#fde6c4" />
            <circle cx="56.5" cy="80.5" r="1.2" fill="#1e293b" />
            <circle cx="63.5" cy="80.5" r="1.2" fill="#1e293b" />
            <path d="M56 86 Q60 89 64 86" stroke="#b91c1c" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            {/* 3-Pointed Jester Hat with Golden Bells */}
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
        {/* 4 Corner Badges */}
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

  // Standard Wizard Element Suit Card (1..13)
  const suit = card.suit ?? 'blue';
  const sm = SUIT_META[suit];
  const val = card.value ?? 1;

  return (
    <g>
      <rect x="8" y="8" width="104" height="156" rx="8" fill={frameDark} stroke={sm.bgTop} strokeWidth="2" />
      {/* Inner Atmospheric Colored Card Field */}
      <rect x="13" y="13" width="94" height="146" rx="5" fill={shell.innerBg} />
      <rect x="15" y="34" width="90" height="104" rx="5" fill={sm.bgTop} opacity="0.16" />

      {/* 4 Corner Numbers + Guild Glyphs */}
      <text x="18" y="29" fill={sm.color} fontSize="14.5" fontWeight="900">{val}</text>
      {renderWizardSuitGlyph(suit, 23, 39, sm.color)}

      <text x="102" y="29" textAnchor="end" fill={sm.color} fontSize="14.5" fontWeight="900">{val}</text>
      {renderWizardSuitGlyph(suit, 97, 39, sm.color)}

      <text x="18" y="153" fill={sm.color} fontSize="14.5" fontWeight="900">{val}</text>
      <text x="102" y="153" textAnchor="end" fill={sm.color} fontSize="14.5" fontWeight="900">{val}</text>

      {/* Stylized Guild Crest & Crisp Center Number */}
      <polygon
        points="60,44 88,68 82,116 60,130 38,116 32,68"
        fill={sm.bgBot}
        opacity="0.13"
        stroke={sm.color}
        strokeWidth="1.5"
      />
      <text
        x="60"
        y="101"
        textAnchor="middle"
        fill={sm.color}
        stroke={shell.innerBg}
        strokeWidth="3"
        paintOrder="stroke"
        fontSize="41"
        fontWeight="900"
      >
        {val}
      </text>
      <text x="60" y="121" textAnchor="middle" fill={sm.bgBot} fontSize="8.2" fontWeight="900" letterSpacing="0.9">
        {sm.label}
      </text>
    </g>
  );
}

export function renderWizardBack(shell: CardShellPalette): React.ReactNode {
  return (
    <g>
      <circle cx="60" cy="86" r="36" fill="none" stroke="#818cf8" strokeWidth="1.6" strokeDasharray="4 3" />
      <circle cx="60" cy="86" r="26" fill="#312e81" opacity="0.55" stroke="#fde047" strokeWidth="1.4" />
      {/* 4 Suit Gems around Arcane Star */}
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
