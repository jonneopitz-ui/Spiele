import React from 'react';
import type { CardShellPalette } from '../themePalette';
import type { DalmutiCardSpec } from '../types';

const DALMUTI_META: Record<
  number,
  {
    title: string;
    color: string;
    bgTop: string;
    bgBot: string;
    robe: string;
    tunic: string;
    accent: string;
  }
> = {
  1: { title: 'Große:r Dalmuti', color: '#a16207', bgTop: '#4c1622', bgBot: '#7f1d1d', robe: '#991b1b', tunic: '#d97706', accent: '#fde047' },
  2: { title: 'Erzbischof', color: '#6b21a8', bgTop: '#2e1065', bgBot: '#581c87', robe: '#6b21a8', tunic: '#9333ea', accent: '#fde047' },
  3: { title: 'Hofmarschall', color: '#b91c1c', bgTop: '#451214', bgBot: '#7f1d1d', robe: '#7f1d1d', tunic: '#b91c1c', accent: '#f59e0b' },
  4: { title: 'Baronin', color: '#be185d', bgTop: '#4c1030', bgBot: '#831843', robe: '#9d174d', tunic: '#db2777', accent: '#fbcfe8' },
  5: { title: 'Äbtissin', color: '#0369a1', bgTop: '#162844', bgBot: '#1e3a5f', robe: '#1e3a8a', tunic: '#334155', accent: '#fef3c7' },
  6: { title: 'Ritter:in', color: '#1d4ed8', bgTop: '#1a2b4c', bgBot: '#29487a', robe: '#1d4ed8', tunic: '#64748b', accent: '#fde047' },
  7: { title: 'Schneider:in', color: '#0f766e', bgTop: '#133b38', bgBot: '#1f5e58', robe: '#0f766e', tunic: '#14b8a6', accent: '#fef3c7' },
  8: { title: 'Steinmetz', color: '#475569', bgTop: '#27303d', bgBot: '#475569', robe: '#475569', tunic: '#64748b', accent: '#e2e8f0' },
  9: { title: 'Köchin / Koch', color: '#c2410c', bgTop: '#4a2312', bgBot: '#7c3416', robe: '#c2410c', tunic: '#fffbeb', accent: '#fbbf24' },
  10: { title: 'Schäfer:in', color: '#15803d', bgTop: '#173d24', bgBot: '#256138', robe: '#15803d', tunic: '#4d7c0f', accent: '#fef9c3' },
  11: { title: 'Bergmann', color: '#57534e', bgTop: '#1f1c1a', bgBot: '#3f3a36', robe: '#44403c', tunic: '#57534e', accent: '#fbbf24' },
  12: { title: 'Tagelöhner:in', color: '#78350f', bgTop: '#3d2814', bgBot: '#664321', robe: '#78350f', tunic: '#92400e', accent: '#fde68a' },
  13: { title: 'Narr', color: '#db2777', bgTop: '#3b1140', bgBot: '#6b1d6e', robe: '#16a34a', tunic: '#dc2626', accent: '#facc15' },
};

/** Full Medieval Figure Portrait for each Dalmuti Rank (1..12 + 13=Narr) */
function renderDalmutiCharacter(rank: number, ink: string): React.ReactNode {
  const m = DALMUTI_META[rank] ?? DALMUTI_META[12];
  const skin = '#f5d5b6';
  const gold = '#eab308';
  const isFemale = rank === 4 || rank === 5 || rank === 7 || rank === 9;

  return (
    <g>
      <path
        d="M22 121 V62 C22 36 98 36 98 62 V121 Z"
        fill={m.bgTop}
        stroke={m.color}
        strokeWidth="1.6"
      />
      <path
        d="M23 120 V86 C40 78 80 78 97 86 V120 Z"
        fill={m.bgBot}
        opacity="0.72"
      />
      <circle cx="60" cy="76" r="24" fill={m.accent} opacity="0.18" />

      {rank === 1 && (
        <g>
          <rect x="33" y="52" width="54" height="68" rx="4" fill="#7f1d1d" opacity="0.55" stroke={gold} strokeWidth="1.2" />
          <line x1="84" y1="120" x2="82" y2="54" stroke={gold} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="82" cy="51" r="4.5" fill={gold} stroke={ink} strokeWidth="1.2" />
        </g>
      )}
      {rank === 2 && (
        <g stroke={gold} strokeWidth="2.6" fill="none" strokeLinecap="round">
          <line x1="84" y1="120" x2="84" y2="54" />
          <path d="M84 54 C84 44 72 44 73 53 C74 58 80 57 80 52" />
        </g>
      )}
      {rank === 3 && (
        <g>
          <line x1="34" y1="120" x2="42" y2="44" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="42,44 50,55 37,58 34,49" fill="#cbd5e1" stroke={ink} strokeWidth="1.1" />
        </g>
      )}
      {rank === 6 && (
        <g>
          <line x1="84" y1="120" x2="84" y2="45" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
          <line x1="77" y1="98" x2="91" y2="98" stroke={gold} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {rank === 10 && (
        <path d="M36 120 V56 C36 46 47 46 47 56" stroke="#a16207" strokeWidth="2.8" strokeLinecap="round" fill="none" />
      )}
      {rank === 11 && (
        <g>
          <line x1="36" y1="120" x2="46" y2="56" stroke="#78350f" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M34 56 Q46 50 56 60" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" fill="none" />
        </g>
      )}
      {rank === 12 && (
        <g stroke="#a16207" strokeWidth="2.2" strokeLinecap="round" fill="none">
          <line x1="84" y1="120" x2="82" y2="58" />
          <path d="M77 48 V59 H87 V48 M82 47 V59" />
        </g>
      )}

      <path
        d="M32 121 C34 94 45 87 60 87 C75 87 86 94 88 121 Z"
        fill={m.robe}
        stroke={ink}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M45 121 L49 89 H71 L75 121 Z"
        fill={m.tunic}
        stroke={ink}
        strokeWidth="1.2"
      />

      {rank === 1 && (
        <path d="M40 90 Q60 104 80 90 L77 101 Q60 112 43 101 Z" fill="#fffbeb" stroke={ink} strokeWidth="1.1" />
      )}
      {rank === 2 && (
        <path d="M60 90 V119 M52 102 H68" stroke={gold} strokeWidth="3.2" strokeLinecap="round" />
      )}
      {rank === 3 && (
        <path d="M44 90 L74 120" stroke={gold} strokeWidth="4" strokeLinecap="round" />
      )}
      {rank === 4 && (
        <g>
          <path d="M51 92 Q60 99 69 92" stroke="#fffbeb" strokeWidth="2.2" strokeDasharray="1.8 2.4" fill="none" strokeLinecap="round" />
          <circle cx="76" cy="108" r="5" fill="#e11d48" stroke={ink} strokeWidth="1.1" />
        </g>
      )}
      {rank === 5 && (
        <g>
          <circle cx="60" cy="99" r="3" fill={gold} stroke={ink} strokeWidth="0.9" />
          <rect x="68" y="103" width="14" height="16" rx="2" fill="#fef3c7" stroke="#92400e" strokeWidth="1.3" />
        </g>
      )}
      {rank === 6 && (
        <g>
          <path d="M32 95 H52 V110 C52 117 42 121 42 121 C42 121 32 117 32 110 Z" fill="#1d4ed8" stroke={gold} strokeWidth="1.5" />
          <path d="M42 96 V119 M34 106 H50" stroke={gold} strokeWidth="2.2" />
        </g>
      )}
      {rank === 7 && (
        <g>
          <line x1="70" y1="117" x2="84" y2="97" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="84" y1="117" x2="70" y2="97" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="70" cy="117" r="3.5" fill="none" stroke={gold} strokeWidth="1.6" />
          <circle cx="84" cy="117" r="3.5" fill="none" stroke={gold} strokeWidth="1.6" />
        </g>
      )}
      {rank === 8 && (
        <g>
          <line x1="70" y1="118" x2="82" y2="100" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="76" y="94" width="12" height="7" rx="1.5" transform="rotate(35 82 97)" fill="#94a3b8" stroke={ink} strokeWidth="1.1" />
        </g>
      )}
      {rank === 9 && (
        <g>
          <line x1="78" y1="95" x2="72" y2="114" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M46 108 H74 C75 117 70 121 60 121 C50 121 45 117 46 108 Z" fill="#334155" stroke={ink} strokeWidth="1.2" />
        </g>
      )}
      {rank === 10 && (
        <g>
          <circle cx="81" cy="112" r="8" fill="#fffdf8" stroke={ink} strokeWidth="1.2" />
          <circle cx="75" cy="111" r="4" fill="#1e293b" />
        </g>
      )}
      {rank === 12 && (
        <g>
          <path d="M38 119 L42 96 M44 119 V94 M48 119 L46 96" stroke="#eab308" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="37" y="109" width="13" height="3.5" rx="1.5" fill="#b91c1c" />
        </g>
      )}
      {rank === 13 && (
        <g>
          <path d="M40 90 L48 103 L54 94 L60 105 L66 94 L72 103 L80 90 Z" fill={gold} stroke={ink} strokeWidth="1.1" />
          <line x1="82" y1="120" x2="86" y2="94" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="86" cy="91" r="4" fill="#ec4899" stroke={gold} strokeWidth="1.1" />
        </g>
      )}

      {isFemale && rank !== 5 && (
        <path
          d="M47 71 C45 84 48 92 53 94 H67 C72 92 75 84 73 71 C73 58 47 58 47 71 Z"
          fill="#6b4423"
          stroke={ink}
          strokeWidth="1.1"
        />
      )}

      {rank === 6 ? (
        <g>
          <path d="M48 83 V68 C48 58 72 58 72 68 V83 L60 90 Z" fill="#cbd5e1" stroke={ink} strokeWidth="1.4" />
          <line x1="52" y1="72" x2="68" y2="72" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M60 58 C62 46 74 44 76 53" stroke="#ef4444" strokeWidth="3.8" strokeLinecap="round" fill="none" />
        </g>
      ) : (
        <g>
          <ellipse cx="60" cy="73" rx="11" ry="12.2" fill={skin} stroke={ink} strokeWidth="1.35" />
          <circle cx="56" cy="72" r="1.2" fill={ink} />
          <circle cx="64" cy="72" r="1.2" fill={ink} />
          <path d="M56.5 78.5 Q60 81 63.5 78.5" stroke={ink} strokeWidth="1.15" fill="none" strokeLinecap="round" />

          {(rank === 1 || rank === 3 || rank === 8 || rank === 11) && (
            <path
              d="M50 77 C50 86 54 91 60 92 C66 91 70 86 70 77 Q65 82 60 80 Q55 82 50 77 Z"
              fill={rank === 1 ? '#e2e8f0' : '#5c3a21'}
              stroke={ink}
              strokeWidth="1"
            />
          )}

          {rank === 1 && (
            <g>
              <path d="M45 62 L48 47 L54 55 L60 44 L66 55 L72 47 L75 62 Z" fill={gold} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
              <circle cx="60" cy="44" r="2.2" fill="#dc2626" />
            </g>
          )}
          {rank === 2 && (
            <g>
              <path d="M47 63 C46 50 53 42 60 39 C67 42 74 50 73 63 Z" fill="#7e22ce" stroke={gold} strokeWidth="1.4" />
              <path d="M60 44 V60 M54 52 H66" stroke={gold} strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}
          {rank === 3 && (
            <g>
              <path d="M67 54 C77 44 83 48 80 57" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M44 63 C45 53 75 53 76 63 Z" fill="#991b1b" stroke={ink} strokeWidth="1.2" />
              <ellipse cx="60" cy="63" rx="18" ry="3" fill={gold} stroke={ink} strokeWidth="1.1" />
            </g>
          )}
          {rank === 4 && (
            <g>
              <path d="M51 62 L60 42 L69 62 Z" fill="#be185d" stroke={gold} strokeWidth="1.2" />
              <path d="M60 43 C72 48 78 62 76 74" stroke="#fbcfe8" strokeWidth="2.4" fill="none" opacity="0.85" />
            </g>
          )}
          {rank === 5 && (
            <path d="M45 88 L47 64 C49 54 71 54 73 64 L75 88 L68 88 L67 69 C64 63 56 63 53 69 L52 88 Z" fill="#f8fafc" stroke={ink} strokeWidth="1.2" />
          )}
          {rank === 7 && (
            <path d="M47 64 C47 54 73 54 73 64 Q60 61 47 64 Z" fill="#14b8a6" stroke={ink} strokeWidth="1.2" />
          )}
          {rank === 8 && (
            <path d="M47 65 C48 55 72 55 73 65 Z" fill="#64748b" stroke={ink} strokeWidth="1.2" />
          )}
          {rank === 9 && (
            <path d="M47 63 C41 56 46 47 55 49 C58 44 66 46 68 51 C75 51 77 58 72 63 Z" fill="#fffdf8" stroke={ink} strokeWidth="1.3" />
          )}
          {rank === 10 && (
            <g>
              <path d="M48 62 C50 53 70 53 72 62 Z" fill="#4d7c0f" stroke={ink} strokeWidth="1.2" />
              <ellipse cx="60" cy="62" rx="18" ry="3.2" fill="#65a30d" stroke={ink} strokeWidth="1.2" />
            </g>
          )}
          {rank === 11 && (
            <g>
              <path d="M47 64 C48 53 72 53 73 64 Z" fill="#44403c" stroke={ink} strokeWidth="1.3" />
              <circle cx="60" cy="57" r="3.4" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.1" />
            </g>
          )}
          {rank === 12 && (
            <g>
              <path d="M48 62 C50 54 70 54 72 62 Z" fill="#d97706" stroke={ink} strokeWidth="1.2" />
              <ellipse cx="60" cy="62" rx="19" ry="3.3" fill="#eab308" stroke={ink} strokeWidth="1.2" />
            </g>
          )}
          {rank === 13 && (
            <g>
              <path d="M51 64 C42 53 33 54 34 64 C40 61 45 63 49 66 Z" fill="#ec4899" stroke={ink} strokeWidth="1.2" />
              <path d="M69 64 C78 53 87 54 86 64 C80 61 75 63 71 66 Z" fill="#3b82f6" stroke={ink} strokeWidth="1.2" />
              <path d="M54 63 C56 47 64 47 66 63 Z" fill={gold} stroke={ink} strokeWidth="1.2" />
              <circle cx="34" cy="65" r="2.8" fill="#fde047" stroke={ink} strokeWidth="1" />
              <circle cx="86" cy="65" r="2.8" fill="#fde047" stroke={ink} strokeWidth="1" />
              <circle cx="60" cy="48" r="2.8" fill="#fde047" stroke={ink} strokeWidth="1" />
            </g>
          )}
        </g>
      )}
    </g>
  );
}

export function renderDalmutiFront(
  card: DalmutiCardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const m = DALMUTI_META[card.rank] ?? DALMUTI_META[12];
  const isNarr = card.rank === 13;
  const rankText = isNarr ? 'N' : String(card.rank);

  return (
    <g>
      <rect x="8" y="8" width="104" height="156" rx="8" fill={shell.innerBg} stroke={m.color} strokeWidth="2.1" />
      <rect x="12" y="12" width="96" height="148" rx="5" fill="none" stroke={m.color} strokeWidth="0.9" opacity="0.48" />

      <text x="17" y="29" fill={m.color} fontSize="16.5" fontWeight="900">
        {rankText}
      </text>
      <text x="103" y="29" textAnchor="end" fill={m.color} fontSize="16.5" fontWeight="900">
        {rankText}
      </text>

      {renderDalmutiCharacter(card.rank, shell.ink)}

      <rect x="14" y="124" width="92" height="20" rx="4" fill={shell.paperBg} stroke={m.color} strokeWidth="1.5" />
      <text x="60" y="137.5" textAnchor="middle" fill={shell.ink} fontSize="9.1" fontWeight="900">
        {m.title}
      </text>

      <text x="17" y="156.5" fill={m.color} fontSize="12.5" fontWeight="900">
        {rankText}
      </text>
      <text x="103" y="156.5" textAnchor="end" fill={m.color} fontSize="12.5" fontWeight="900">
        {rankText}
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
