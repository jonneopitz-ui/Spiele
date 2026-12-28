import React from 'react';
import type { CardShellPalette } from '../themePalette';
import type { DalmutiCardSpec } from '../types';

const DALMUTI_META: Record<
  number,
  { title: string; count: string; color: string }
> = {
  1: { title: 'Große:r Dalmuti', count: '1×', color: '#b45309' },
  2: { title: 'Erzbischof', count: '2×', color: '#7e22ce' },
  3: { title: 'Hofmarschall', count: '3×', color: '#b91c1c' },
  4: { title: 'Baronin', count: '4×', color: '#be185d' },
  5: { title: 'Äbtissin', count: '5×', color: '#0369a1' },
  6: { title: 'Ritter:in', count: '6×', color: '#1d4ed8' },
  7: { title: 'Schneider:in', count: '7×', color: '#0f766e' },
  8: { title: 'Steinmetz', count: '8×', color: '#475569' },
  9: { title: 'Köchin / Koch', count: '9×', color: '#c2410c' },
  10: { title: 'Schäfer:in', count: '10×', color: '#15803d' },
  11: { title: 'Bergmann', count: '11×', color: '#57534e' },
  12: { title: 'Tagelöhner:in', count: '12×', color: '#78350f' },
  13: { title: 'Narr', count: '2×', color: '#db2777' },
};

/** 13 Bespoke Medieval Role / Guild Emblems for Dalmuti */
function renderDalmutiGuildEmblem(rank: number, color: string, ink: string): React.ReactNode {
  switch (rank) {
    case 1:
      // Golden Crown & Royal Scepter
      return (
        <g>
          <path d="M36 96 L41 64 L52 76 L60 56 L68 76 L79 64 L84 96 Z" fill="#eab308" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="37" y="93" width="46" height="8" rx="3" fill="#b91c1c" stroke={ink} strokeWidth="1.3" />
          <circle cx="60" cy="55" r="3" fill="#dc2626" />
          <circle cx="48" cy="97" r="2" fill="#fde047" />
          <circle cx="60" cy="97" r="2" fill="#fde047" />
          <circle cx="72" cy="97" r="2" fill="#fde047" />
        </g>
      );
    case 2:
      // Bishop's Mitre
      return (
        <g>
          <path d="M42 98 C40 76 50 60 60 54 C70 60 80 76 78 98 Z" fill={color} stroke={ink} strokeWidth="1.5" />
          <path d="M60 62 V94 M50 78 H70" stroke="#fde047" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="41" y="94" width="38" height="7" rx="2.5" fill="#eab308" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case 3:
      // Crossed Marshal Halberds
      return (
        <g>
          <line x1="38" y1="102" x2="80" y2="58" stroke="#5c3a21" strokeWidth="3" strokeLinecap="round" />
          <line x1="82" y1="102" x2="40" y2="58" stroke="#5c3a21" strokeWidth="3" strokeLinecap="round" />
          <polygon points="80,58 88,68 74,70" fill="#94a3b8" stroke={ink} strokeWidth="1.2" />
          <polygon points="40,58 32,68 46,70" fill="#94a3b8" stroke={ink} strokeWidth="1.2" />
          <circle cx="60" cy="80" r="8" fill={color} stroke="#fde047" strokeWidth="1.5" />
        </g>
      );
    case 4:
      // Noble Coronet & Rose
      return (
        <g>
          <path d="M40 74 L46 60 L54 68 L60 58 L66 68 L74 60 L80 74 Z" fill="#f59e0b" stroke={ink} strokeWidth="1.3" />
          <circle cx="60" cy="88" r="11" fill={color} stroke={ink} strokeWidth="1.4" />
          <circle cx="60" cy="88" r="5" fill="#fbcfe8" />
        </g>
      );
    case 5:
      // Abbey Bell
      return (
        <g>
          <path d="M42 96 C46 72 48 60 60 60 C72 60 74 72 78 96 Z" fill="#d97706" stroke={ink} strokeWidth="1.5" />
          <circle cx="60" cy="99" r="4.5" fill={ink} />
          <path d="M60 54 V60" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 6:
      // Knight's Shield & Sword
      return (
        <g>
          <path d="M42 60 H78 V84 C78 96 60 106 60 106 C60 106 42 96 42 84 Z" fill={color} stroke={ink} strokeWidth="1.6" />
          <path d="M60 62 V103 M44 80 H76" stroke="#fef08a" strokeWidth="3.2" />
        </g>
      );
    case 7:
      // Tailor's Shears
      return (
        <g stroke={ink} strokeWidth="1.6" fill="none">
          <line x1="46" y1="94" x2="74" y2="58" stroke="#64748b" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="74" y1="94" x2="46" y2="58" stroke="#64748b" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="44" cy="96" r="6.5" stroke={color} strokeWidth="2.6" />
          <circle cx="76" cy="96" r="6.5" stroke={color} strokeWidth="2.6" />
        </g>
      );
    case 8:
      // Mason's Hammer & Stone Arch
      return (
        <g>
          <rect x="40" y="88" width="40" height="14" rx="2" fill="#94a3b8" stroke={ink} strokeWidth="1.4" />
          <line x1="60" y1="88" x2="60" y2="102" stroke={ink} strokeWidth="1.2" />
          <line x1="46" y1="84" x2="68" y2="62" stroke="#5c3a21" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="61" y="55" width="16" height="9" rx="2" transform="rotate(42 69 59)" fill="#475569" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case 9:
      // Cook's Toque & Cauldron
      return (
        <g>
          <path d="M44 74 C38 66 44 56 54 58 C58 52 68 54 70 60 C78 60 80 68 74 74 Z" fill="#fffdf8" stroke={ink} strokeWidth="1.4" />
          <path d="M44 82 H76 C78 96 72 103 60 103 C48 103 42 96 44 82 Z" fill={color} stroke={ink} strokeWidth="1.4" />
        </g>
      );
    case 10:
      // Shepherd's Crook & Little Sheep Cloud
      return (
        <g>
          <path d="M44 104 V66 C44 56 56 56 56 66" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <circle cx="70" cy="86" r="10" fill="#fffdf8" stroke={ink} strokeWidth="1.4" />
          <circle cx="62" cy="84" r="5" fill="#1e293b" />
        </g>
      );
    case 11:
      // Miner's Pickaxe
      return (
        <g>
          <line x1="44" y1="102" x2="72" y2="64" stroke="#78350f" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M54 58 Q74 60 82 78" stroke="#475569" strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      );
    case 12:
      // Peasant's Golden Wheat Sheaf
      return (
        <g>
          <path d="M52 104 L56 60 M60 104 V56 M68 104 L64 60" stroke="#ca8a04" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="55" cy="64" rx="4" ry="7" fill="#eab308" stroke={ink} strokeWidth="1" />
          <ellipse cx="60" cy="59" rx="4" ry="7" fill="#eab308" stroke={ink} strokeWidth="1" />
          <ellipse cx="65" cy="64" rx="4" ry="7" fill="#eab308" stroke={ink} strokeWidth="1" />
          <rect x="49" y="84" width="22" height="5" rx="2" fill="#b91c1c" />
        </g>
      );
    default:
      // 13: Narr — Jester Bell Cap
      return (
        <g>
          <path d="M44 92 C38 72 44 58 60 72 C76 58 82 72 76 92 Z" fill={color} stroke={ink} strokeWidth="1.5" />
          <circle cx="38" cy="68" r="4" fill="#facc15" stroke={ink} strokeWidth="1.1" />
          <circle cx="82" cy="68" r="4" fill="#facc15" stroke={ink} strokeWidth="1.1" />
          <circle cx="60" cy="61" r="4" fill="#38bdf8" stroke={ink} strokeWidth="1.1" />
        </g>
      );
  }
}

export function renderDalmutiFront(
  card: DalmutiCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const m = DALMUTI_META[card.rank] ?? DALMUTI_META[12];
  const isNarr = card.rank === 13;

  return (
    <g>
      {/* Medieval Parchment Double Frame */}
      <rect x="8" y="8" width="104" height="156" rx="8" fill={shell.innerBg} stroke={m.color} strokeWidth="2" />
      <rect x="12.5" y="12.5" width="95" height="147" rx="5" fill="none" stroke={m.color} strokeWidth="0.9" opacity="0.45" />

      {/* Top-Left Rank & Top-Right Deck Count */}
      <text x="17" y="30" fill={m.color} fontSize="18" fontWeight="900">
        {isNarr ? 'N' : card.rank}
      </text>
      <rect x="81" y="16" width="24" height="14" rx="7" fill={m.color} opacity="0.16" />
      <text x="93" y="26.2" textAnchor="middle" fill={m.color} fontSize="9.2" fontWeight="900">
        {m.count}
      </text>

      {/* Ornate Medieval Arch & Guild Illustration */}
      <path
        d="M28 112 V64 C28 42 92 42 92 64 V112 Z"
        fill={m.color}
        opacity="0.11"
        stroke={m.color}
        strokeWidth="1.3"
      />
      {renderDalmutiGuildEmblem(card.rank, m.color, shell.ink)}

      {/* Bottom Woodcut Title Scroll */}
      <rect x="14" y="122" width="92" height="22" rx="4" fill={shell.paperBg} stroke={m.color} strokeWidth="1.5" />
      <text x="60" y="136.5" textAnchor="middle" fill={shell.ink} fontSize="9.2" fontWeight="900">
        {m.title}
      </text>
      <text x="103" y="156" textAnchor="end" fill={m.color} fontSize="12" fontWeight="900">
        {isNarr ? 'N' : card.rank}
      </text>
    </g>
  );
}

export function renderDalmutiBack(shell: CardShellPalette): React.ReactNode {
  return (
    <g>
      <polygon
        points="60,36 94,86 60,136 26,86"
        fill="#eab308"
        opacity="0.14"
        stroke="#eab308"
        strokeWidth="1.8"
      />
      <path
        d="M40 94 L45 72 L54 81 L60 66 L66 81 L75 72 L80 94 Z"
        fill="#eab308"
        stroke={shell.backBg}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <text x="60" y="118" textAnchor="middle" fill={shell.backInk} fontSize="10.5" fontWeight="900" letterSpacing="1.6">
        DALMUTI
      </text>
    </g>
  );
}
