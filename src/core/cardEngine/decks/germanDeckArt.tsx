import React from 'react';
import type { CardShellPalette } from '../themePalette';
import type { GermanDeckCardSpec, GermanSuit } from '../types';

export const GERMAN_SUIT_META: Record<
  GermanSuit,
  { label: string; primary: string; secondary: string; tunic: string; cloak: string }
> = {
  eichel: {
    label: 'Eichel',
    primary: '#7c380c',
    secondary: '#d9902b',
    tunic: '#9a4a17',
    cloak: '#4a250d',
  },
  gruen: {
    label: 'Grün',
    primary: '#157a3a',
    secondary: '#4cc36d',
    tunic: '#1c7c41',
    cloak: '#0f4c28',
  },
  herz: {
    label: 'Herz',
    primary: '#c81e2b',
    secondary: '#ef5350',
    tunic: '#b91c28',
    cloak: '#6b121c',
  },
  schellen: {
    label: 'Schellen',
    primary: '#b57407',
    secondary: '#f2c12e',
    tunic: '#c98810',
    cloak: '#783f04',
  },
};

const RANK_LABELS: Record<GermanDeckCardSpec['rank'], string> = {
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  U: 'Unter',
  O: 'Ober',
  K: 'König',
  A: 'Daus',
};

/** Authentic Altenburger German suit pip centered at (cx, cy) */
export function renderGermanPip(
  suit: GermanSuit,
  cx: number,
  cy: number,
  scale: number,
  ink = '#231811',
  inverted = false
): React.ReactNode {
  const m = GERMAN_SUIT_META[suit];
  const rot = inverted ? ' rotate(180)' : '';
  return (
    <g transform={`translate(${cx} ${cy})${rot} scale(${scale})`}>
      {suit === 'eichel' && (
        <g>
          {/* Stem */}
          <path d="M0 -13.5 C0.8 -11 0 -9.5 0 -9" stroke={ink} strokeWidth="2.1" strokeLinecap="round" />
          {/* Cross-hatched Acorn Cup */}
          <path
            d="M-8.5 -4 C-8.5 -10.5 8.5 -10.5 8.5 -4 C5.5 -2.5 -5.5 -2.5 -8.5 -4 Z"
            fill="#5e3214"
            stroke={ink}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M-4.5 -7.5 L-1 -4 M1 -7.8 L4.5 -4 M-2 -4.2 L2 -7.6" stroke="#d9902b" strokeWidth="0.9" opacity="0.7" />
          {/* Golden-Green Altenburger Acorn Nut */}
          <path
            d="M-6.8 -3.6 H6.8 C6.8 4 3.5 9.8 0 12.2 C-3.5 9.8 -6.8 4 -6.8 -3.6 Z"
            fill={m.secondary}
            stroke={ink}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M-3 -1.2 C-3 3.2 -1.4 6.5 0 8" stroke="#fff7d6" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
        </g>
      )}

      {suit === 'gruen' && (
        <g>
          {/* Classic Altenburger Laub (Serrated Green Leaf) */}
          <path
            d="M0 -13.2 C4.5 -9.5 9.5 -4 8.5 2.5 C7.6 7.5 3.6 9.5 0 9 C-3.6 9.5 -7.6 7.5 -8.5 2.5 C-9.5 -4 -4.5 -9.5 0 -13.2 Z"
            fill={m.primary}
            stroke={ink}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Leaf Stem & Pale Veins */}
          <line x1="0" y1="8.8" x2="0" y2="13" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="0" y1="-9.5" x2="0" y2="8.2" stroke="#dcfce7" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M0 -3.5 L-4.5 0 M0 -3.5 L4.5 0 M0 1.8 L-5 4.5 M0 1.8 L5 4.5" stroke="#dcfce7" strokeWidth="1.05" strokeLinecap="round" />
        </g>
      )}

      {suit === 'herz' && (
        <g>
          <path
            d="M0 11.8 C-9.5 4.5 -11.2 -3.8 -6.2 -8.8 C-3.2 -11.6 0 -8.8 0 -5.4 C0 -8.8 3.2 -11.6 6.2 -8.8 C11.2 -3.8 9.5 4.5 0 11.8 Z"
            fill={m.primary}
            stroke={ink}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M-5.2 -5.5 C-6.5 -3.2 -5.8 0.2 -3.8 2.5" stroke="#fecdd3" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        </g>
      )}

      {suit === 'schellen' && (
        <g>
          {/* Top loop */}
          <circle cx="0" cy="-10.8" r="2.3" fill={m.secondary} stroke={ink} strokeWidth="1.2" />
          {/* Two-tone Altenburger Hawk-Bell (Golden Top, Crimson/Gold Lower Rim) */}
          <circle cx="0" cy="0" r="9.6" fill={m.secondary} stroke={ink} strokeWidth="1.35" />
          <path
            d="M-9.4 0.5 A9.5 9.5 0 0 0 9.4 0.5 Z"
            fill="#d94832"
            opacity="0.72"
          />
          <line x1="-9.4" y1="0.2" x2="9.4" y2="0.2" stroke={ink} strokeWidth="1.6" />
          {/* Sound slit & bell holes */}
          <path d="M-4.6 4.2 Q0 7.2 4.6 4.2" stroke={ink} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <circle cx="-4.6" cy="4.2" r="1.4" fill={ink} />
          <circle cx="4.6" cy="4.2" r="1.4" fill={ink} />
          <path d="M-4.8 -4.8 C-3 -6.8 0.8 -7.2 3.2 -5.6" stroke="#fffbeb" strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />
        </g>
      )}
    </g>
  );
}

/** Symmetrical Altenburger pip coordinates for 7, 8, 9, 10 */
const PIP_LAYOUTS: Record<'7' | '8' | '9' | '10', { x: number; y: number; inv?: boolean }[]> = {
  '7': [
    { x: 42, y: 42 }, { x: 78, y: 42 },
    { x: 60, y: 62 },
    { x: 42, y: 86 }, { x: 78, y: 86 },
    { x: 42, y: 128, inv: true }, { x: 78, y: 128, inv: true },
  ],
  '8': [
    { x: 42, y: 40 }, { x: 78, y: 40 },
    { x: 60, y: 63 },
    { x: 42, y: 86 }, { x: 78, y: 86 },
    { x: 60, y: 109, inv: true },
    { x: 42, y: 132, inv: true }, { x: 78, y: 132, inv: true },
  ],
  '9': [
    { x: 41, y: 38 }, { x: 79, y: 38 },
    { x: 41, y: 69 }, { x: 79, y: 69 },
    { x: 60, y: 86 },
    { x: 41, y: 103, inv: true }, { x: 79, y: 103, inv: true },
    { x: 41, y: 134, inv: true }, { x: 79, y: 134, inv: true },
  ],
  '10': [
    { x: 41, y: 36 }, { x: 79, y: 36 },
    { x: 60, y: 52 },
    { x: 41, y: 69 }, { x: 79, y: 69 },
    { x: 41, y: 103, inv: true }, { x: 79, y: 103, inv: true },
    { x: 60, y: 120, inv: true },
    { x: 41, y: 136, inv: true }, { x: 79, y: 136, inv: true },
  ],
};

/** Stylized Altenburger / Saxon Court Bust (Unter, Ober, König) */
function renderAltenburgerCourt(
  suit: GermanSuit,
  rank: 'U' | 'O' | 'K',
  ink: string
): React.ReactNode {
  const m = GERMAN_SUIT_META[suit];
  const skin = '#f6d7b8';
  const gold = '#e5ae32';

  return (
    <g>
      {/* Inner framed court portrait window */}
      <rect
        x="24"
        y="30"
        width="72"
        height="112"
        rx="6"
        fill="#f3e6cb"
        fillOpacity="0.45"
        stroke={m.primary}
        strokeWidth="1.4"
      />
      {/* Soft radial heraldic halo behind figure */}
      <circle cx="60" cy="76" r="26" fill={m.secondary} opacity="0.16" />

      {/* Court Role Specific Weapon / Attribute */}
      {rank === 'U' && (
        /* Unter: diagonal Saxon halberd pole & blade on left */
        <g>
          <line x1="35" y1="134" x2="43" y2="44" stroke="#5c3a21" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M43 44 L48 53 L41 56 L36 49 Z" fill="#94a3b8" stroke={ink} strokeWidth="1.1" />
        </g>
      )}
      {rank === 'O' && (
        /* Ober: upright noble sword / banner lance on right */
        <g>
          <line x1="82" y1="132" x2="82" y2="45" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="76" y1="104" x2="88" y2="104" stroke={gold} strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="82,40 85,49 79,49" fill="#cbd5e1" stroke={ink} strokeWidth="1" />
        </g>
      )}
      {rank === 'K' && (
        /* König: Royal Golden Scepter & Crossed Mantle Trim */
        <g>
          <line x1="83" y1="132" x2="80" y2="54" stroke={gold} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="80" cy="51" r="4.5" fill={gold} stroke={ink} strokeWidth="1.2" />
          <path d="M80 44 V50 M77 47 H83" stroke={ink} strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )}

      {/* Shoulders, Cloak & Tunic */}
      <path
        d="M32 138 C32 104 44 93 60 93 C76 93 88 104 88 138 Z"
        fill={m.cloak}
        stroke={ink}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M44 138 L49 95 H71 L76 138 Z"
        fill={m.tunic}
        stroke={ink}
        strokeWidth="1.3"
      />
      {/* Gold Sash / Ermine Collar */}
      {rank === 'K' ? (
        <path
          d="M42 97 Q60 109 78 97 L75 108 Q60 118 45 108 Z"
          fill="#fffbeb"
          stroke={ink}
          strokeWidth="1.2"
        />
      ) : (
        <path
          d="M45 96 L72 134"
          stroke={gold}
          strokeWidth="4.2"
          strokeLinecap="round"
          opacity="0.92"
        />
      )}

      {/* Noble Face & Beard */}
      <ellipse cx="60" cy="76" rx="12.5" ry="14" fill={skin} stroke={ink} strokeWidth="1.4" />
      {/* Eyes */}
      <circle cx="55.5" cy="74.5" r="1.3" fill={ink} />
      <circle cx="64.5" cy="74.5" r="1.3" fill={ink} />
      {/* Classic Saxon Mustache / Royal Beard */}
      {rank === 'K' ? (
        <path
          d="M49 80 C49 91 54 96 60 96 C66 96 71 91 71 80 Q65 85 60 83 Q55 85 49 80 Z"
          fill="#6b4423"
          stroke={ink}
          strokeWidth="1.1"
        />
      ) : (
        <path
          d="M54 82 Q60 79.5 66 82 Q60 85 54 82 Z"
          fill="#5c3a21"
        />
      )}

      {/* Period Headwear: König = Crown, Ober = Plumed Noble Hat, Unter = Saxon Beret */}
      {rank === 'K' && (
        <g>
          <path
            d="M45 64 L48 48 L55 56 L60 44 L65 56 L72 48 L75 64 Z"
            fill={gold}
            stroke={ink}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="44" r="2.2" fill="#dc2626" />
          <rect x="46" y="61.5" width="28" height="4.5" rx="2" fill={m.primary} stroke={ink} strokeWidth="1.1" />
        </g>
      )}
      {rank === 'O' && (
        <g>
          {/* Flowing noble feather plume */}
          <path d="M68 56 C78 44 86 48 82 58" stroke="#fffbeb" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M43 65 C43 52 77 52 77 65 Z" fill={m.primary} stroke={ink} strokeWidth="1.4" />
          <ellipse cx="60" cy="65" rx="19" ry="3.6" fill={gold} stroke={ink} strokeWidth="1.2" />
        </g>
      )}
      {rank === 'U' && (
        <g>
          {/* Tilted Saxon Landsknecht beret with small plume */}
          <path d="M47 58 C40 48 44 43 51 49" stroke={gold} strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M45 64 C47 54 74 55 75 65 Z" fill={m.tunic} stroke={ink} strokeWidth="1.4" />
          <line x1="45" y1="64.5" x2="75" y2="65" stroke={gold} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {/* Altenburger Positional Suit Emblem (Ober = upper-left, Unter = lower-left, König = center crest) */}
      {rank === 'O' && renderGermanPip(suit, 37, 46, 0.85, ink)}
      {rank === 'U' && renderGermanPip(suit, 37, 118, 0.85, ink)}
      {rank === 'K' && renderGermanPip(suit, 60, 121, 0.9, ink)}
    </g>
  );
}

/** Ornate Altenburger Daus / Ass (twin large suit emblems + festive wreath) */
function renderAltenburgerDaus(suit: GermanSuit, ink: string): React.ReactNode {
  const m = GERMAN_SUIT_META[suit];
  return (
    <g>
      {/* Decorative double wreath framing the twin Daus pips */}
      <path
        d="M36 126 C20 106 20 66 36 46"
        stroke="#4a8c3f"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity="0.72"
      />
      <path
        d="M84 126 C100 106 100 66 84 46"
        stroke="#4a8c3f"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity="0.72"
      />
      <ellipse cx="60" cy="86" rx="28" ry="48" fill={m.secondary} opacity="0.1" stroke={m.primary} strokeWidth="1.2" strokeDasharray="3 2" />
      {/* Traditional German Daus has TWO large pips (top & bottom) */}
      {renderGermanPip(suit, 60, 56, 1.42, ink)}
      {renderGermanPip(suit, 60, 116, 1.42, ink, true)}
      {/* Center Ribbon Scroll */}
      <rect x="33" y="77" width="54" height="18" rx="9" fill="#fffaf0" stroke={m.primary} strokeWidth="1.5" />
      <text x="60" y="89.5" textAnchor="middle" fill={m.primary} fontSize="10.2" fontWeight="900" letterSpacing="0.8">
        DAUS
      </text>
    </g>
  );
}

export function renderGermanDeckFront(
  card: GermanDeckCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const m = GERMAN_SUIT_META[card.suit];
  const isNumber = card.rank === '7' || card.rank === '8' || card.rank === '9' || card.rank === '10';

  return (
    <g>
      {/* Subtle inner Altenburger border line */}
      <rect
        x="8"
        y="8"
        width="104"
        height="156"
        rx={Math.max(4, shell.radius - 4)}
        fill="none"
        stroke={card.isTrump ? '#d97706' : m.primary}
        strokeWidth={card.isTrump ? '2.2' : '1.3'}
        opacity={card.isTrump ? 0.95 : 0.55}
      />

      {/* Top-Left & Bottom-Right Crisp Corner Indices for Fan Readability */}
      <text x="15" y="25" fill={m.primary} fontSize={card.rank === '10' ? '13.5' : '15.5'} fontWeight="900">
        {card.rank}
      </text>
      {renderGermanPip(card.suit, 20, 36.5, 0.46, shell.ink)}

      <text x="105" y="157" textAnchor="end" fill={m.primary} fontSize={card.rank === '10' ? '13.5' : '15.5'} fontWeight="900">
        {card.rank}
      </text>
      {renderGermanPip(card.suit, 100, 136, 0.46, shell.ink, true)}

      {/* Subtle Trump Star Medallion (Skat / Doppelkopf) */}
      {card.isTrump && (
        <g>
          <circle cx="99" cy="21" r="8.5" fill="#f59e0b" stroke={shell.ink} strokeWidth="1.2" />
          <text x="99" y="25" textAnchor="middle" fill="#1e1b18" fontSize="11.5" fontWeight="900">
            ★
          </text>
        </g>
      )}

      {/* Main Card Artwork */}
      {isNumber &&
        PIP_LAYOUTS[card.rank as '7' | '8' | '9' | '10'].map((pt, idx) => (
          <React.Fragment key={idx}>
            {renderGermanPip(card.suit, pt.x, pt.y, 0.84, shell.ink, Boolean(pt.inv))}
          </React.Fragment>
        ))}

      {card.rank === 'A' && renderAltenburgerDaus(card.suit, shell.ink)}

      {(card.rank === 'U' || card.rank === 'O' || card.rank === 'K') &&
        renderAltenburgerCourt(card.suit, card.rank, shell.ink)}

      {/* Subtle Bottom Court Title */}
      {!isNumber && card.rank !== 'A' && (
        <text
          x="60"
          y="154"
          textAnchor="middle"
          fill={m.primary}
          fontSize="9.2"
          fontWeight="900"
          letterSpacing="0.8"
        >
          {RANK_LABELS[card.rank].toUpperCase()}
        </text>
      )}
    </g>
  );
}

export function renderGermanDeckBack(shell: CardShellPalette): React.ReactNode {
  return (
    <g>
      {/* Classic Altenburger Cross-Lattice Back Pattern */}
      <g stroke={shell.backInk} strokeWidth="1.1" opacity="0.26">
        <line x1="16" y1="26" x2="104" y2="114" />
        <line x1="16" y1="58" x2="104" y2="146" />
        <line x1="36" y1="16" x2="104" y2="84" />
        <line x1="16" y1="90" x2="84" y2="156" />
        <line x1="104" y1="26" x2="16" y2="114" />
        <line x1="104" y1="58" x2="16" y2="146" />
        <line x1="84" y1="16" x2="16" y2="84" />
        <line x1="104" y1="90" x2="36" y2="156" />
      </g>
      {/* Ornate Central Medallion with all 4 German Suits */}
      <polygon
        points="60,46 92,86 60,126 28,86"
        fill={shell.backBg}
        stroke={shell.backInk}
        strokeWidth="1.8"
      />
      <circle cx="60" cy="86" r="22" fill={shell.backAccent} stroke="#d9902b" strokeWidth="1.5" />
      {renderGermanPip('eichel', 52, 78, 0.5, '#1e1610')}
      {renderGermanPip('gruen', 68, 78, 0.5, '#1e1610')}
      {renderGermanPip('herz', 52, 95, 0.5, '#1e1610')}
      {renderGermanPip('schellen', 68, 95, 0.5, '#1e1610')}
    </g>
  );
}
