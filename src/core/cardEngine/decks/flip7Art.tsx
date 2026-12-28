import React from 'react';
import type { CardShellPalette } from '../themePalette';
import type { Flip7CardSpec } from '../types';

const FLIP7_NUMBER_COLORS: Record<number, string> = {
  0: '#0ea5e9',
  1: '#14b8a6',
  2: '#16a34a',
  3: '#84cc16',
  4: '#ca8a04',
  5: '#ea580c',
  6: '#d97706',
  7: '#e11d48',
  8: '#db2777',
  9: '#9333ea',
  10: '#4f46e5',
  11: '#2563eb',
  12: '#b91c1c',
  13: '#d97706',
};

const FLIPMAS_WORD_LABELS: Record<number, string> = {
  0: 'NULL',
  1: 'EINS',
  2: 'ZWEI',
  3: 'DREI',
  4: 'VIER',
  5: 'FÜNF',
  6: 'SECHS',
  7: 'SIEBEN',
  8: 'ACHT',
  9: 'NEUN',
  10: 'ZEHN',
  11: 'ELF',
  12: 'ZWÖLF',
};

/** Minimalist folkloric illustration per 12 Days of Flipmas number (0..12) */
function renderFlipmasFolkMotif(value: number, accent: string, ink: string): React.ReactNode {
  switch (value) {
    case 0:
      // Geschenke-Tausch: two festive gift boxes + swap arrows
      return (
        <g>
          <rect x="34" y="64" width="20" height="19" rx="2" fill="#dc2626" stroke={ink} strokeWidth="1.4" />
          <line x1="44" y1="64" x2="44" y2="83" stroke="#fde047" strokeWidth="2.8" />
          <line x1="34" y1="73" x2="54" y2="73" stroke="#fde047" strokeWidth="2.8" />
          <rect x="66" y="80" width="20" height="19" rx="2" fill="#0ea5e9" stroke={ink} strokeWidth="1.4" />
          <line x1="76" y1="80" x2="76" y2="99" stroke="#fef08a" strokeWidth="2.8" />
          <line x1="66" y1="89" x2="86" y2="89" stroke="#fef08a" strokeWidth="2.8" />
          <path d="M58 67 Q72 64 75 75" stroke={ink} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M62 96 Q48 99 45 88" stroke={ink} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </g>
      );
    case 1:
      // Rebhuhn im Birnbaum
      return (
        <g>
          <circle cx="48" cy="70" r="8" fill="#a3e635" stroke={ink} strokeWidth="1.3" />
          <ellipse cx="63" cy="84" rx="14" ry="10" fill="#d9b482" stroke={ink} strokeWidth="1.4" />
          <circle cx="52" cy="79" r="6" fill="#d9b482" stroke={ink} strokeWidth="1.4" />
          <polygon points="46,79 42,81 46,83" fill="#f59e0b" />
          <circle cx="51" cy="78" r="1.1" fill={ink} />
        </g>
      );
    case 2:
      // Zwei Turteltauben
      return (
        <g>
          <ellipse cx="47" cy="82" rx="11" ry="8" fill="#bef264" stroke={ink} strokeWidth="1.4" />
          <circle cx="55" cy="74" r="5" fill="#bef264" stroke={ink} strokeWidth="1.3" />
          <ellipse cx="73" cy="86" rx="11" ry="8" fill="#fde047" stroke={ink} strokeWidth="1.4" />
          <circle cx="66" cy="78" r="5" fill="#fde047" stroke={ink} strokeWidth="1.3" />
          <circle cx="56.5" cy="73" r="1" fill={ink} />
          <circle cx="64.5" cy="77" r="1" fill={ink} />
        </g>
      );
    case 3:
    case 4:
      // Henne / Singvogel mit Noten
      return (
        <g>
          <ellipse cx="60" cy="86" rx="16" ry="12" fill={accent} stroke={ink} strokeWidth="1.5" />
          <circle cx="48" cy="73" r="7.5" fill={accent} stroke={ink} strokeWidth="1.4" />
          <path d="M46 65 C48 60 53 61 52 66" fill="#dc2626" stroke={ink} strokeWidth="1.1" />
          <polygon points="41,72 36,75 41,77" fill="#f59e0b" />
          <circle cx="46.5" cy="72" r="1.2" fill="#ffffff" />
          <path d="M74 64 V74 M74 64 L82 62 V72" stroke={ink} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );
    case 5:
      // Fünf goldene Ringe
      return (
        <g fill="none" stroke="#d97706" strokeWidth="3.2">
          <circle cx="46" cy="74" r="10" />
          <circle cx="74" cy="74" r="10" />
          <circle cx="60" cy="84" r="10" stroke="#f59e0b" />
          <circle cx="49" cy="92" r="9" />
          <circle cx="71" cy="92" r="9" />
        </g>
      );
    case 6:
    case 7:
      // Legegans im Nest / Schwan
      return (
        <g>
          <path d="M36 96 Q60 107 84 96 Q78 88 60 90 Q42 88 36 96 Z" fill="#b45309" stroke={ink} strokeWidth="1.3" />
          <ellipse cx="62" cy="85" rx="14" ry="9" fill="#f8fafc" stroke={ink} strokeWidth="1.4" />
          <path d="M51 82 C46 70 52 62 58 66" stroke="#f8fafc" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M51 82 C46 70 52 62 58 66" stroke={ink} strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <polygon points="58,64 64,66 58,68" fill="#f97316" />
        </g>
      );
    case 8:
    case 9:
      // Festliche Tänzerin / Figur im Kleid
      return (
        <g>
          <circle cx="60" cy="63" r="6.5" fill="#fde6c4" stroke={ink} strokeWidth="1.3" />
          <polygon points="60,71 42,102 78,102" fill={accent} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M51 77 L40 69 M69 77 L80 69" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="50" y1="88" x2="70" y2="88" stroke="#fde047" strokeWidth="2" />
        </g>
      );
    case 10:
      // Nussknacker / Wilder Tänzer
      return (
        <g>
          <rect x="52" y="54" width="16" height="8" rx="1.5" fill="#f59e0b" stroke={ink} strokeWidth="1.2" />
          <circle cx="60" cy="68" r="6.5" fill="#fde6c4" stroke={ink} strokeWidth="1.3" />
          <rect x="51" y="75" width="18" height="17" rx="3" fill="#dc2626" stroke={ink} strokeWidth="1.4" />
          <line x1="51" y1="83" x2="69" y2="83" stroke="#fde047" strokeWidth="2.4" />
          <path d="M51 78 L39 72 M69 78 L81 72 M55 92 L48 103 M65 92 L74 101" stroke={ink} strokeWidth="2.3" strokeLinecap="round" />
        </g>
      );
    case 11:
      // Festliche Trompete / Horn
      return (
        <g>
          <path d="M36 88 L72 72 L78 62 L85 84 L74 82 L38 93 Z" fill="#f59e0b" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="57" cy="86" r="6" fill="none" stroke={ink} strokeWidth="1.5" />
          <path d="M79 56 L85 54 M84 62 L90 61" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    default:
      // 12: Festliche Weihnachtstrommel + Stechpalme
      return (
        <g>
          <ellipse cx="60" cy="76" rx="20" ry="6.5" fill="#fef3c7" stroke={ink} strokeWidth="1.4" />
          <path d="M40 76 V95 C40 100 80 100 80 95 V76" fill="#ca8a04" stroke={ink} strokeWidth="1.4" />
          <path d="M42 79 L52 96 L60 80 L68 96 L78 79" stroke="#dc2626" strokeWidth="2" fill="none" />
          <line x1="46" y1="62" x2="62" y2="75" stroke="#5c3a21" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="74" y1="62" x2="58" y2="75" stroke="#5c3a21" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
  }
}

function renderFlipmasFront(
  card: Flip7CardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const ink = '#243525';
  const festGold = '#c89b32';

  // Flipmas Green Bonus Cards (+2..+10, x2)
  if (card.kind === 'modifier') {
    const label = card.multiplier === 'x2' ? '×2' : `+${card.value ?? 2}`;
    return (
      <g>
        <rect x="8" y="8" width="104" height="156" rx="9" fill="#77b75d" stroke="#2d5a27" strokeWidth="2.2" />
        <rect x="13" y="13" width="94" height="146" rx="6" fill="none" stroke="#f7df8b" strokeWidth="1.6" />
        {/* Small festive snowflakes */}
        <text x="24" y="34" fill="#fef9c3" fontSize="11" opacity="0.85">❄</text>
        <text x="90" y="34" fill="#fef9c3" fontSize="11" opacity="0.85">❄</text>
        <text x="24" y="148" fill="#fef9c3" fontSize="11" opacity="0.85">❄</text>
        <text x="90" y="148" fill="#fef9c3" fontSize="11" opacity="0.85">❄</text>
        {/* Top & bottom Art-déco fans */}
        <path d="M46 24 A14 14 0 0 1 74 24 Z" fill="#f7df8b" stroke="#2d5a27" strokeWidth="1.1" />
        <path d="M46 148 A14 14 0 0 0 74 148 Z" fill="#f7df8b" stroke="#2d5a27" strokeWidth="1.1" />
        {/* Outlined festive crimson-gold center number */}
        <text
          x="60"
          y="102"
          textAnchor="middle"
          fill="#d94538"
          stroke="#fef9c3"
          strokeWidth="3.2"
          paintOrder="stroke"
          fontSize="44"
          fontWeight="900"
        >
          {label}
        </text>
        <text x="60" y="132" textAnchor="middle" fill="#183815" fontSize="8.8" fontWeight="900" letterSpacing="1">
          {card.multiplier === 'x2' ? 'VERDOPPLER' : 'BONUS'}
        </text>
      </g>
    );
  }

  // Flipmas Action Cards (Geschenkpapier, Verschenke Drei, Geschenkkarte +10)
  if (card.kind === 'action') {
    const isPapier = card.action === 'geschenkpapier';
    const isSchenk3 = card.action === 'verschenke3';
    const bg = isPapier ? '#d6453d' : isSchenk3 ? '#f4d03f' : '#6cc2dc';
    const titleTop = isPapier ? 'GESCHENK-' : isSchenk3 ? 'VERSCHENKE' : 'GESCHENK-';
    const titleBot = isPapier ? 'PAPIER' : isSchenk3 ? 'DREI' : 'KARTE +10';

    return (
      <g>
        <rect x="8" y="8" width="104" height="156" rx="9" fill={bg} stroke={ink} strokeWidth="2.2" />
        <rect x="13" y="13" width="94" height="146" rx="6" fill="none" stroke="#fff8dc" strokeWidth="1.5" strokeDasharray="5 3" />
        {/* Corner Action Bolts */}
        <text x="20" y="31" fill="#fff8dc" fontSize="13" fontWeight="900">⚡</text>
        <text x="98" y="150" textAnchor="end" fill="#fff8dc" fontSize="13" fontWeight="900">⚡</text>
        {/* Top icon */}
        {isPapier && (
          <g>
            <rect x="44" y="27" width="32" height="14" rx="4" fill="#fff8dc" stroke={ink} strokeWidth="1.4" />
            <path d="M52 27 L58 41 M64 27 L70 41" stroke="#d6453d" strokeWidth="2.4" />
          </g>
        )}
        {isSchenk3 && (
          <g>
            <rect x="35" y="26" width="14" height="14" rx="2" fill="#16a34a" stroke={ink} strokeWidth="1.2" />
            <rect x="53" y="23" width="14" height="17" rx="2" fill="#dc2626" stroke={ink} strokeWidth="1.2" />
            <rect x="71" y="26" width="14" height="14" rx="2" fill="#2563eb" stroke={ink} strokeWidth="1.2" />
          </g>
        )}
        {!isPapier && !isSchenk3 && (
          <g>
            <rect x="40" y="24" width="40" height="20" rx="5" fill="#fde047" stroke={ink} strokeWidth="1.4" />
            <text x="60" y="38.5" textAnchor="middle" fill={ink} fontSize="13" fontWeight="900">
              +10
            </text>
          </g>
        )}

        {/* Tilted Vintage Ribbon Banners (signature Flipmas look!) */}
        <g transform="rotate(-8 60 86)">
          <rect x="14" y="64" width="92" height="21" rx="3" fill="#fffdf2" stroke={ink} strokeWidth="1.6" />
          <text x="60" y="79" textAnchor="middle" fill={ink} fontSize="11.2" fontWeight="900" letterSpacing="0.5">
            {titleTop}
          </text>
          <rect x="18" y="89" width="84" height="21" rx="3" fill="#fffdf2" stroke={ink} strokeWidth="1.6" />
          <text x="60" y="104" textAnchor="middle" fill={ink} fontSize="12.5" fontWeight="900" letterSpacing="0.6">
            {titleBot}
          </text>
        </g>

        <text x="60" y="144" textAnchor="middle" fill={ink} fontSize="8.8" fontWeight="900" letterSpacing="0.7">
          SOFORT-AKTION
        </text>
      </g>
    );
  }

  // Flipmas Number Card 0..12
  const v = card.value ?? 0;
  const accent = FLIP7_NUMBER_COLORS[v] ?? '#16a34a';
  const wordLabel = FLIPMAS_WORD_LABELS[v] ?? String(v);

  return (
    <g>
      {/* Cream Art-Déco Frame */}
      <rect x="8" y="8" width="104" height="156" rx="8" fill={shell.innerBg} stroke={festGold} strokeWidth="2.1" />
      <rect x="13" y="13" width="94" height="146" rx="5" fill="none" stroke={accent} strokeWidth="1.1" opacity="0.55" />

      {/* Signature Flipmas Art-Déco Side Scallop Fans */}
      <path d="M9 66 A15 18 0 0 1 9 104 Z" fill={accent} opacity="0.78" stroke={ink} strokeWidth="1.1" />
      <path d="M111 66 A15 18 0 0 0 111 104 Z" fill={accent} opacity="0.78" stroke={ink} strokeWidth="1.1" />

      {/* Subtle Snowflakes */}
      <text x="94" y="34" fill={accent} fontSize="10" opacity="0.55">❄</text>
      <text x="26" y="47" fill={festGold} fontSize="8.5" opacity="0.65">✦</text>

      {/* Top-Left Crisp Number Index */}
      <text
        x="18"
        y="31"
        fill={accent}
        stroke={shell.paperBg}
        strokeWidth="2.5"
        paintOrder="stroke"
        fontSize="19"
        fontWeight="900"
      >
        {v}
      </text>

      {/* Folkloric Center Illustration */}
      {renderFlipmasFolkMotif(v, accent, ink)}

      {/* Bottom Spelled-Out Banner ("SECHS", "ZWÖLF", "NULL"...) */}
      <rect x="16" y="118" width="88" height="22" rx="4" fill="#fffdf5" stroke={accent} strokeWidth="1.6" />
      <text x="60" y="133.5" textAnchor="middle" fill={accent} fontSize="12.5" fontWeight="900" letterSpacing="1">
        {wordLabel}
      </text>
      {v === 0 && (
        <text x="60" y="151" textAnchor="middle" fill={ink} fontSize="7.8" fontWeight="800">
          GESCHENKE-TAUSCH
        </text>
      )}

      {/* Red Gift-Wrap Ribbon Overlay when card is wrapped with Geschenkpapier! */}
      {card.wrapped && (
        <g>
          <rect x="55" y="8" width="10" height="156" fill="#dc2626" opacity="0.34" />
          <rect x="8" y="78" width="104" height="10" fill="#dc2626" opacity="0.34" />
          <circle cx="60" cy="83" r="8" fill="#dc2626" stroke="#fef08a" strokeWidth="1.6" />
          <text x="60" y="86.5" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="900">
            🎁
          </text>
        </g>
      )}
    </g>
  );
}

export function renderFlip7Front(
  card: Flip7CardSpec,
  shell: CardShellPalette
): React.ReactNode {
  if (card.variant === 'flipmas') {
    return renderFlipmasFront(card, shell);
  }

  const isVengeance = card.variant === 'vengeance';
  let accent = isVengeance ? '#be123c' : '#0284c7';
  let corner = '';
  let center = '';
  let subLabel = isVengeance ? 'ECHT FIES' : 'FLIP 7';

  if (card.kind === 'number') {
    const v = card.value ?? 0;
    corner = String(v);
    center = String(v);
    accent = isVengeance
      ? v === 13
        ? '#d97706'
        : v === 0
        ? '#1e293b'
        : '#be123c'
      : FLIP7_NUMBER_COLORS[v] ?? '#0284c7';
    if (v === 13) subLabel = 'LUCKY 13';
    else if (v === 0) subLabel = isVengeance ? 'NULL-FALLE' : 'NULL';
  } else if (card.kind === 'modifier') {
    if (card.multiplier === 'x2') {
      corner = '×2';
      center = '×2';
      accent = '#d97706';
      subLabel = 'VERDOPPLER';
    } else if (card.multiplier === 'div2') {
      corner = '÷2';
      center = '÷2';
      accent = '#b91c1c';
      subLabel = 'HALBIERER';
    } else {
      const v = card.value ?? 2;
      corner = v > 0 ? `+${v}` : String(v);
      center = corner;
      accent = v > 0 ? '#15803d' : '#b91c1c';
      subLabel = v > 0 ? 'BONUS' : 'STRAFE';
    }
  } else {
    switch (card.action) {
      case 'freeze':
        corner = '❄';
        center = 'FREEZE';
        accent = '#0284c7';
        subLabel = 'EINGEFROREN';
        break;
      case 'flip3':
        corner = '+3';
        center = 'FLIP 3';
        accent = '#ea580c';
        subLabel = '3 ZIEHEN';
        break;
      default:
        corner = '♥';
        center = '2. CHANCE';
        accent = '#059669';
        subLabel = 'RETTUNG';
        break;
    }
  }

  return (
    <g>
      {/* Classic Flip 7 Bold Retro Diagonal Band & Frame */}
      <rect x="8" y="8" width="104" height="156" rx="8" fill={shell.innerBg} stroke={accent} strokeWidth="2.4" />
      {/* Top & Bottom Colored Retro Header Stripes */}
      <path d="M9 15 C9 11 11 9 15 9 H105 C109 9 111 11 111 15 V30 H9 Z" fill={accent} />
      <path d="M9 142 H111 V157 C111 161 109 163 105 163 H15 C11 163 9 161 9 157 Z" fill={accent} />

      {/* Subtle Diagonal Retro Stripe Watermark */}
      <polygon points="14,126 106,44 106,66 14,140" fill={accent} opacity="0.1" />

      {/* Corner Indices on Colored Bands */}
      <text x="17" y="24" fill="#ffffff" fontSize="14.5" fontWeight="900">
        {corner}
      </text>
      <text x="103" y="157" textAnchor="end" fill="#ffffff" fontSize="14.5" fontWeight="900">
        {corner}
      </text>
      <text x="103" y="23" textAnchor="end" fill="#ffffff" fontSize="8" fontWeight="800" opacity="0.88" letterSpacing="0.6">
        {subLabel}
      </text>

      {/* Center Feature Artwork */}
      {card.kind === 'action' ? (
        <g>
          {card.action === 'freeze' && (
            <g stroke={accent} strokeWidth="3" strokeLinecap="round">
              <line x1="60" y1="45" x2="60" y2="95" />
              <line x1="38" y1="58" x2="82" y2="82" />
              <line x1="82" y1="58" x2="38" y2="82" />
              <circle cx="60" cy="70" r="8" fill={shell.paperBg} stroke={accent} strokeWidth="2.2" />
            </g>
          )}
          {card.action === 'flip3' && (
            <g>
              <rect x="34" y="54" width="24" height="34" rx="4" fill={shell.paperBg} stroke={accent} strokeWidth="2" transform="rotate(-14 46 71)" />
              <rect x="48" y="48" width="24" height="34" rx="4" fill={shell.paperBg} stroke={accent} strokeWidth="2" />
              <rect x="62" y="54" width="24" height="34" rx="4" fill={accent} stroke={shell.paperBg} strokeWidth="1.6" transform="rotate(14 74 71)" />
              <text x="74" y="76" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="900">3</text>
            </g>
          )}
          {card.action === 'second_chance' && (
            <path
              d="M60 95 C41 82 37 64 47 54 C53 48 60 54 60 60 C60 54 67 48 73 54 C83 64 79 82 60 95 Z"
              fill={accent}
              stroke={shell.ink}
              strokeWidth="1.8"
            />
          )}
          <rect x="18" y="106" width="84" height="22" rx="11" fill={accent} />
          <text x="60" y="121" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" letterSpacing="0.5">
            {center}
          </text>
        </g>
      ) : (
        <g>
          {/* Decorative Center Medallion (Starburst for x2/Lucky 13, Hazard Ring for Vengeance Penalties) */}
          <circle
            cx="60"
            cy="86"
            r="35"
            fill={accent}
            opacity={isVengeance ? 0.16 : 0.13}
            stroke={accent}
            strokeWidth={card.value === 13 || card.multiplier ? '2.2' : '1.4'}
            strokeDasharray={isVengeance && card.kind === 'modifier' ? '5 3' : undefined}
          />
          {card.value === 13 && (
            <text x="60" y="54" textAnchor="middle" fill="#d97706" fontSize="12" fontWeight="900">
              ★ LUCKY ★
            </text>
          )}
          {/* Retro Outlined Drop-Shadow Number */}
          <text
            x="62"
            y="102"
            textAnchor="middle"
            fill={shell.ink}
            opacity="0.2"
            fontSize={center.length > 2 ? '36' : '48'}
            fontWeight="900"
          >
            {center}
          </text>
          <text
            x="60"
            y="100"
            textAnchor="middle"
            fill={accent}
            stroke={shell.paperBg}
            strokeWidth="3.5"
            paintOrder="stroke"
            fontSize={center.length > 2 ? '36' : '48'}
            fontWeight="900"
          >
            {center}
          </text>
        </g>
      )}
    </g>
  );
}

export function renderFlip7Back(
  card: Flip7CardSpec,
  shell: CardShellPalette
): React.ReactNode {
  const accent =
    card.variant === 'vengeance'
      ? '#e11d48'
      : card.variant === 'flipmas'
      ? '#22c55e'
      : '#38bdf8';

  return (
    <g>
      {/* Retro starburst rays */}
      <g stroke={accent} strokeWidth="1.2" opacity="0.24">
        <line x1="60" y1="22" x2="60" y2="150" />
        <line x1="18" y1="86" x2="102" y2="86" />
        <line x1="28" y1="42" x2="92" y2="130" />
        <line x1="92" y1="42" x2="28" y2="130" />
      </g>
      <circle cx="60" cy="86" r="34" fill={shell.backBg} stroke={accent} strokeWidth="2.4" />
      <text x="60" y="69" textAnchor="middle" fill={shell.backInk} fontSize="11" fontWeight="900" letterSpacing="1.6">
        {card.variant === 'flipmas' ? 'FLIPMAS' : card.variant === 'vengeance' ? 'ECHT FIES' : 'FLIP'}
      </text>
      <text x="60" y="109" textAnchor="middle" fill={accent} fontSize="44" fontWeight="900">
        7
      </text>
    </g>
  );
}
