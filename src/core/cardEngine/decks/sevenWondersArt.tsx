import React from 'react';
import type { CardShellPalette } from '../themePalette';
import type { SevenWondersCardColor, SevenWondersCardSpec } from '../types';

const SW_COLOR_META: Record<
  SevenWondersCardColor,
  { header: string; light: string; sky: string; arch: string }
> = {
  brown: { header: '#7c4418', light: '#a16207', sky: '#e6d5b8', arch: '#5c3310' },
  grey: { header: '#525b68', light: '#64748b', sky: '#dbe1e8', arch: '#334155' },
  blue: { header: '#1d4ed8', light: '#3b82f6', sky: '#cfe3fa', arch: '#1e3a8a' },
  yellow: { header: '#ca8a04', light: '#eab308', sky: '#faecc8', arch: '#854d0e' },
  red: { header: '#b91c1c', light: '#ef4444', sky: '#f5d0c8', arch: '#7f1d1d' },
  green: { header: '#047857', light: '#10b981', sky: '#cceee0', arch: '#064e3b' },
  purple: { header: '#6d28d9', light: '#8b5cf6', sky: '#dfd2f7', arch: '#4c1d95' },
};

/** Official 7 Wonders 2nd Ed. Colorblind-friendly geometric emblem */
function renderColorblindBadge(color: SevenWondersCardColor): React.ReactNode {
  return (
    <g transform="translate(17 18)">
      <circle cx="0" cy="0" r="6" fill="#fffaf0" opacity="0.92" />
      {color === 'brown' && <rect x="-3" y="-3" width="6" height="6" fill="#7c4418" />}
      {color === 'grey' && <polygon points="0,-3.8 3.8,0 0,3.8 -3.8,0" fill="#475569" />}
      {color === 'blue' && <rect x="-1.6" y="-3.8" width="3.2" height="7.6" fill="#1d4ed8" />}
      {color === 'yellow' && <circle cx="0" cy="0" r="3.2" fill="#ca8a04" />}
      {color === 'red' && (
        <path d="M-2.6 -2.6 L2.6 2.6 M2.6 -2.6 L-2.6 2.6" stroke="#b91c1c" strokeWidth="1.8" strokeLinecap="round" />
      )}
      {color === 'green' && <polygon points="0,-3.6 3.5,3 -3.5,3" fill="#047857" />}
      {color === 'purple' && <polygon points="0,-4 1.3,-1.2 4,-1 1.8,0.8 2.5,3.8 0,2.2 -2.5,3.8 -1.8,0.8 -4,-1 -1.3,-1.2" fill="#6d28d9" />}
    </g>
  );
}

/** Stylized Ancient Architecture Scene per Building Color */
function renderAncientScene(color: SevenWondersCardColor, archCol: string): React.ReactNode {
  switch (color) {
    case 'brown':
      // Pine Forest & Timber Quarry
      return (
        <g fill={archCol} opacity="0.45">
          <polygon points="36,138 48,104 60,138" />
          <polygon points="54,138 68,94 82,138" />
          <polygon points="74,138 88,108 102,138" />
        </g>
      );
    case 'grey':
      // Artisan Workshop & Kiln Dome
      return (
        <g fill={archCol} opacity="0.42">
          <path d="M36 138 V114 C36 96 84 96 84 114 V138 Z" />
          <rect x="52" y="84" width="16" height="20" rx="2" />
        </g>
      );
    case 'blue':
      // Classical Temple Pediment & Ionic Columns
      return (
        <g fill={archCol} opacity="0.42">
          <polygon points="28,102 64,84 100,102" />
          <rect x="34" y="104" width="7" height="32" />
          <rect x="50" y="104" width="7" height="32" />
          <rect x="66" y="104" width="7" height="32" />
          <rect x="82" y="104" width="7" height="32" />
          <rect x="28" y="135" width="72" height="5" />
        </g>
      );
    case 'yellow':
      // Harbor Lighthouse & Merchant Sail
      return (
        <g fill={archCol} opacity="0.45">
          <polygon points="72,138 77,86 87,86 92,138" />
          <circle cx="82" cy="82" r="5" fill="#f59e0b" opacity="0.85" />
          <path d="M34 132 Q46 112 58 132 Z" />
        </g>
      );
    case 'red':
      // Crenellated Fortress Wall & Watchtower
      return (
        <g fill={archCol} opacity="0.44">
          <path d="M30 138 V106 H38 V112 H46 V106 H54 V112 H62 V106 H70 V112 H78 V106 H86 V112 H94 V106 H100 V138 Z" />
          <rect x="55" y="88" width="18" height="24" />
        </g>
      );
    case 'green':
      // Great Library / Academy Dome & Arches
      return (
        <g fill={archCol} opacity="0.42">
          <path d="M40 112 C40 90 88 90 88 112 Z" />
          <rect x="34" y="112" width="60" height="26" />
          <path d="M48 138 V122 C48 116 58 116 58 122 V138 M70 138 V122 C70 116 80 116 80 122 V138" fill="#fffaf0" opacity="0.7" />
        </g>
      );
    default:
      // Purple: Grand Guild Hall & Laurel Pedestal
      return (
        <g fill={archCol} opacity="0.42">
          <polygon points="64,84 92,100 92,138 36,138 36,100" />
          <circle cx="64" cy="112" r="11" fill="#fffaf0" opacity="0.45" />
        </g>
      );
  }
}

export function renderSevenWondersFront(
  card: SevenWondersCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const m = SW_COLOR_META[card.color];

  return (
    <g>
      {/* Warm Lower Artwork Sky Window */}
      <rect x="8" y="8" width="104" height="156" rx="8" fill={m.sky} stroke={m.header} strokeWidth="2.1" />
      {/* Colored Top Building Banner */}
      <path d="M8 16 C8 11 11 8 16 8 H104 C109 8 112 11 112 16 V60 H8 Z" fill={m.header} />

      {/* Iconic Greek Meander Fretwork Stripe under Banner */}
      <rect x="8" y="57" width="104" height="5" fill="#fef3c7" opacity="0.88" />
      <path
        d="M10 59.5 H18 M22 59.5 H30 M34 59.5 H42 M46 59.5 H54 M58 59.5 H66 M70 59.5 H78 M82 59.5 H90 M94 59.5 H102 M106 59.5 H110"
        stroke={m.header}
        strokeWidth="1.6"
      />

      {/* Colorblind Shape Emblem Top-Left */}
      {renderColorblindBadge(card.color)}

      {/* Scrolling Parchment Building Name Ribbon */}
      <rect x="26" y="11.5" width="78" height="13" rx="3" fill="#fff9eb" stroke="#b48a3e" strokeWidth="0.9" />
      <text x="65" y="21" textAnchor="middle" fill="#1f1710" fontSize="8.3" fontWeight="900">
        {card.name.slice(0, 15).toUpperCase()}
      </text>

      {/* Effect Medallion inside Banner */}
      {card.color === 'blue' ? (
        /* Laurel Wreath Medallion for Civilian SP */
        <g>
          <circle cx="60" cy="41" r="13.5" fill="#fffaf0" stroke="#4a8c3f" strokeWidth="2.4" strokeDasharray="3 1.5" />
          <text x="60" y="45.5" textAnchor="middle" fill="#1e293b" fontSize="11.5" fontWeight="900">
            {card.effectLabel}
          </text>
        </g>
      ) : (
        <g>
          <rect x="24" y="30" width="72" height="21" rx="10.5" fill="#0f172a" fillOpacity="0.32" stroke="#fef3c7" strokeWidth="0.9" />
          <text x="60" y="44" textAnchor="middle" fill="#ffffff" fontSize="10.8" fontWeight="900">
            {card.effectLabel}
          </text>
        </g>
      )}

      {/* Ancient Architecture Silhouette in Lower Window */}
      {renderAncientScene(card.color, m.arch)}

      {/* Left Vertical Cost Strip (when card has costs) */}
      {card.costLabels && card.costLabels.length > 0 && (
        <g>
          {card.costLabels.slice(0, 3).map((cost, idx) => (
            <g key={`${cost}-${idx}`} transform={`translate(12 ${68 + idx * 19})`}>
              <rect
                x="0"
                y="0"
                width="44"
                height="15.5"
                rx="4.5"
                fill="#fffaf0"
                fillOpacity="0.92"
                stroke={m.header}
                strokeWidth="1.1"
              />
              <text x="22" y="10.8" textAnchor="middle" fill="#1f1710" fontSize="7.9" fontWeight="900">
                {cost.slice(0, 8)}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Bottom Bar: Age Numeral & Optional Chain Symbol */}
      <rect x="8" y="142" width="104" height="22" rx="0" fill={shell.paperBg} fillOpacity="0.84" />
      <circle cx="21" cy="153" r="8" fill={m.header} />
      <text x="21" y="156.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="900">
        {card.age === 1 ? 'I' : card.age === 2 ? 'II' : 'III'}
      </text>
      {card.chainLabel && (
        <text x="106" y="156" textAnchor="end" fill={m.header} fontSize="8.4" fontWeight="900">
          ⛓ {card.chainLabel.slice(0, 11)}
        </text>
      )}
    </g>
  );
}

export function renderSevenWondersBack(
  card: SevenWondersCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const ageCol = card.age === 1 ? '#d97706' : card.age === 2 ? '#94a3b8' : '#a855f7';
  return (
    <g>
      {/* Greek Laurel Ring */}
      <circle cx="60" cy="80" r="35" fill="none" stroke={ageCol} strokeWidth="2.4" strokeDasharray="5 2.5" />
      <circle cx="60" cy="80" r="28" fill={ageCol} opacity="0.16" stroke={ageCol} strokeWidth="1.2" />
      <text x="60" y="94" textAnchor="middle" fill={ageCol} fontSize="38" fontWeight="900">
        {card.age === 1 ? 'I' : card.age === 2 ? 'II' : 'III'}
      </text>
      {/* Passing Direction Medallion at Bottom */}
      <circle cx="60" cy="136" r="11" fill={shell.backBg} stroke={ageCol} strokeWidth="1.6" />
      <text x="60" y="140.5" textAnchor="middle" fill={shell.backInk} fontSize="13" fontWeight="900">
        {card.age === 2 ? '↺' : '↻'}
      </text>
    </g>
  );
}
