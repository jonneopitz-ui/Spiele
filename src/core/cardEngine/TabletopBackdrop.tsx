import React from 'react';
import type { DesignStyle } from '../cozyTheme';
import type { TableThemeId } from './types';

interface TabletopBackdropProps {
  designStyle: DesignStyle;
  resolvedTheme: 'dark' | 'light';
  tableTheme: TableThemeId;
}

function getEmblemColors(
  designStyle: DesignStyle,
  resolvedTheme: 'dark' | 'light',
  tableTheme: TableThemeId
): { primary: string; secondary: string; rail: string; cornerOpacity: number } {
  const isDark = resolvedTheme === 'dark';

  if (designStyle === 'cozy') {
    return {
      primary: isDark ? '#f7da7c' : '#fff4d6',
      secondary: isDark ? '#f39e96' : '#f7da7c',
      rail: isDark ? '#e6c28b' : '#f7e5c3',
      cornerOpacity: isDark ? 0.34 : 0.42,
    };
  }
  if (designStyle === 'steampunk') {
    if (isDark) {
      return {
        primary: '#e6ad4e',
        secondary: '#c87533',
        rail: '#d99b43',
        cornerOpacity: 0.38,
      };
    }
    // Hextech Light
    return {
      primary: '#e6be63',
      secondary: '#38bdf8',
      rail: '#d9b157',
      cornerOpacity: 0.42,
    };
  }
  if (designStyle === 'cyberpunk') {
    return {
      primary: isDark ? '#22d3ee' : '#38bdf8',
      secondary: isDark ? '#ec4899' : '#f472b6',
      rail: isDark ? '#22d3ee' : '#38bdf8',
      cornerOpacity: isDark ? 0.4 : 0.42,
    };
  }

  // Minimalist: adapt subtle metallic trim to the specific game!
  switch (tableTheme) {
    case 'dalmuti':
      return {
        primary: '#f5c542',
        secondary: '#fde68a',
        rail: '#d9a441',
        cornerOpacity: 0.3,
      };
    case 'flip7-flipmas':
      return {
        primary: '#f7df8b',
        secondary: '#f87171',
        rail: '#e5c158',
        cornerOpacity: 0.34,
      };
    case 'flip7-vengeance':
      return {
        primary: '#fda4af',
        secondary: '#f59e0b',
        rail: '#fb7185',
        cornerOpacity: 0.32,
      };
    default:
      return {
        primary: '#fde68a',
        secondary: '#7dd3fc',
        rail: '#cbd5e1',
        cornerOpacity: 0.28,
      };
  }
}

/** Non-intrusive App-Theme corner emblems tucked cleanly into all 4 tabletop corners */
function renderAppThemeCornerEmblems(
  designStyle: DesignStyle,
  resolvedTheme: 'dark' | 'light',
  primary: string,
  secondary: string,
  opacity: number
): React.ReactNode {
  const isDark = resolvedTheme === 'dark';

  if (designStyle === 'cozy') {
    // Cozy: delicate botanical leaf sprigs, tiny twinkling stars & stitched cottage corners
    return (
      <g opacity={opacity} fill="none" stroke={primary} strokeLinecap="round" strokeLinejoin="round">
        {/* Top-Left Botanical Sprig + Little Mushroom Silhouette */}
        <g transform="translate(26 26)">
          <path d="M0 32 C6 18 18 6 34 0" strokeWidth="1.6" />
          <path d="M8 22 C4 14 10 9 16 14" strokeWidth="1.4" fill={primary} fillOpacity="0.16" />
          <path d="M18 12 C18 4 26 4 24 10" strokeWidth="1.4" fill={secondary} fillOpacity="0.2" />
          <circle cx="38" cy="10" r="1.8" fill={primary} stroke="none" />
          <path d="M10 38 L11.5 41.5 L15 43 L11.5 44.5 L10 48 L8.5 44.5 L5 43 L8.5 41.5 Z" fill={secondary} stroke="none" />
        </g>

        {/* Top-Right Botanical Sprig + Warm Tea Cup Emblem */}
        <g transform="translate(974 26) scale(-1 1)">
          <path d="M0 32 C6 18 18 6 34 0" strokeWidth="1.6" />
          <path d="M8 22 C4 14 10 9 16 14" strokeWidth="1.4" fill={primary} fillOpacity="0.16" />
          <path d="M18 12 C18 4 26 4 24 10" strokeWidth="1.4" fill={secondary} fillOpacity="0.2" />
          <path d="M12 40 H24 C24 47 21 50 18 50 C15 50 12 47 12 40 Z" strokeWidth="1.4" fill={primary} fillOpacity="0.14" />
          <path d="M24 42 C28 42 28 47 23.5 47" strokeWidth="1.3" />
        </g>

        {/* Bottom-Left Leaf Flourish + Little Firefly / Star */}
        <g transform="translate(26 574) scale(1 -1)">
          <path d="M0 32 C6 18 18 6 34 0" strokeWidth="1.6" />
          <path d="M8 22 C4 14 10 9 16 14" strokeWidth="1.4" fill={primary} fillOpacity="0.16" />
          <path d="M18 12 C18 4 26 4 24 10" strokeWidth="1.4" fill={secondary} fillOpacity="0.2" />
          <circle cx="42" cy="14" r="2.2" fill={secondary} stroke="none" opacity={isDark ? 0.9 : 0.6} />
        </g>

        {/* Bottom-Right Leaf Flourish + Cozy Acorn/Sparkle */}
        <g transform="translate(974 574) scale(-1 -1)">
          <path d="M0 32 C6 18 18 6 34 0" strokeWidth="1.6" />
          <path d="M8 22 C4 14 10 9 16 14" strokeWidth="1.4" fill={primary} fillOpacity="0.16" />
          <path d="M18 12 C18 4 26 4 24 10" strokeWidth="1.4" fill={secondary} fillOpacity="0.2" />
          <path d="M10 38 L11.5 41.5 L15 43 L11.5 44.5 L10 48 L8.5 44.5 L5 43 L8.5 41.5 Z" fill={primary} stroke="none" />
        </g>
      </g>
    );
  }

  if (designStyle === 'steampunk' && isDark) {
    // Steampunk Werkstatt: riveted brass corner plates + subtle inlaid gears
    const gearCorner = (tx: number, ty: number, sx: number, sy: number) => (
      <g transform={`translate(${tx} ${ty}) scale(${sx} ${sy})`}>
        <path d="M0 44 V0 H44" stroke={primary} strokeWidth="3.2" fill="none" />
        <path d="M8 38 V8 H38" stroke={secondary} strokeWidth="1.4" fill="none" />
        <circle cx="14" cy="14" r="3" fill={primary} />
        <circle cx="34" cy="10" r="2" fill={secondary} />
        <circle cx="10" cy="34" r="2" fill={secondary} />
        {/* Subtle inlaid clockwork gear */}
        <g transform="translate(34 34)" stroke={primary} strokeWidth="1.4" fill="none" opacity="0.72">
          <circle cx="0" cy="0" r="11" strokeDasharray="4 3" />
          <circle cx="0" cy="0" r="6" />
          <line x1="-6" y1="0" x2="6" y2="0" />
          <line x1="0" y1="-6" x2="0" y2="6" />
        </g>
      </g>
    );
    return (
      <g opacity={opacity}>
        {gearCorner(20, 20, 1, 1)}
        {gearCorner(980, 20, -1, 1)}
        {gearCorner(20, 580, 1, -1)}
        {gearCorner(980, 580, -1, -1)}
      </g>
    );
  }

  if (designStyle === 'steampunk' && !isDark) {
    // Hextech Light: Piltover Art-Déco gold chevrons + arcane cyan crystal nodes
    const hexCorner = (tx: number, ty: number, sx: number, sy: number) => (
      <g transform={`translate(${tx} ${ty}) scale(${sx} ${sy})`}>
        <path d="M0 48 V12 L12 0 H48" stroke={primary} strokeWidth="2.8" fill="none" />
        <path d="M8 42 V16 L16 8 H42" stroke={secondary} strokeWidth="1.5" fill="none" />
        <polygon points="22,12 28,22 22,32 16,22" fill={secondary} fillOpacity="0.35" stroke={secondary} strokeWidth="1.3" />
        <circle cx="22" cy="22" r="2.2" fill="#e0f2fe" />
      </g>
    );
    return (
      <g opacity={opacity}>
        {hexCorner(20, 20, 1, 1)}
        {hexCorner(980, 20, -1, 1)}
        {hexCorner(20, 580, 1, -1)}
        {hexCorner(980, 580, -1, -1)}
      </g>
    );
  }

  if (designStyle === 'cyberpunk') {
    // Cyberpunk: crisp Neon HUD brackets, circuit traces & telemetry corner ticks
    const hudCorner = (tx: number, ty: number, sx: number, sy: number) => (
      <g transform={`translate(${tx} ${ty}) scale(${sx} ${sy})`}>
        <path d="M0 44 V8 L8 0 H52" stroke={primary} strokeWidth="2.6" fill="none" />
        <path d="M10 34 V14 L14 10 H38" stroke={secondary} strokeWidth="1.5" fill="none" />
        <line x1="16" y1="20" x2="32" y2="20" stroke={primary} strokeWidth="1.2" />
        <circle cx="35" cy="20" r="2.2" fill={secondary} />
        <rect x="16" y="26" width="10" height="3" fill={primary} opacity="0.6" />
      </g>
    );
    return (
      <g opacity={opacity}>
        {hudCorner(18, 18, 1, 1)}
        {hudCorner(982, 18, -1, 1)}
        {hudCorner(18, 582, 1, -1)}
        {hudCorner(982, 582, -1, -1)}
      </g>
    );
  }

  // Minimalist: refined double salon corner flourishes
  const salonCorner = (tx: number, ty: number, sx: number, sy: number) => (
    <g transform={`translate(${tx} ${ty}) scale(${sx} ${sy})`} stroke={primary} fill="none">
      <path d="M0 34 V8 Q0 0 8 0 H34" strokeWidth="2" />
      <path d="M8 28 V12 Q8 8 12 8 H28" strokeWidth="1.1" opacity="0.7" />
      <polygon points="15,15 19,11 23,15 19,19" fill={primary} fillOpacity="0.35" stroke="none" />
    </g>
  );
  return (
    <g opacity={opacity}>
      {salonCorner(22, 22, 1, 1)}
      {salonCorner(978, 22, -1, 1)}
      {salonCorner(22, 578, 1, -1)}
      {salonCorner(978, 578, -1, -1)}
    </g>
  );
}

/** Subtle game-specific inlaid medallion watermark right in the heart of the table */
function renderGameCenterMedallion(
  tableTheme: TableThemeId,
  primary: string,
  secondary: string
): React.ReactNode {
  switch (tableTheme) {
    case 'dalmuti':
      // Ornate Medieval Royal Crown & Tapestry Crest
      return (
        <g transform="translate(500 300)" opacity="0.16" fill="none" stroke={primary}>
          <circle cx="0" cy="0" r="142" strokeWidth="2" strokeDasharray="6 5" />
          <circle cx="0" cy="0" r="126" strokeWidth="1.4" />
          <polygon points="0,-116 96,0 0,116 -96,0" strokeWidth="1.6" stroke={secondary} />
          {/* Grand Royal Crown */}
          <path
            d="M-54 32 L-42 -36 L-16 -6 L0 -48 L16 -6 L42 -36 L54 32 Z"
            fill={primary}
            fillOpacity="0.22"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x="-54" y="32" width="108" height="16" rx="5" fill={primary} fillOpacity="0.28" strokeWidth="2.4" />
          <circle cx="0" cy="-54" r="6" fill={secondary} stroke="none" />
          <circle cx="-44" cy="-42" r="4.5" fill={secondary} stroke="none" />
          <circle cx="44" cy="-42" r="4.5" fill={secondary} stroke="none" />
        </g>
      );

    case 'flip7-flipmas':
      // Festive 12 Days of Flipmas Art-Déco Fans, Snowflakes & Star
      return (
        <g transform="translate(500 300)" opacity="0.17" fill="none" stroke={primary}>
          <circle cx="0" cy="0" r="140" strokeWidth="2" />
          <circle cx="0" cy="0" r="124" strokeWidth="1.2" strokeDasharray="5 4" />
          {/* Art-Déco Side Scallop Fans */}
          <path d="M-142 -38 A42 42 0 0 1 -142 38 Z" fill={secondary} fillOpacity="0.22" strokeWidth="1.8" />
          <path d="M142 -38 A42 42 0 0 0 142 38 Z" fill={secondary} fillOpacity="0.22" strokeWidth="1.8" />
          {/* Central 8-Pointed Christmas Star / Snowflake */}
          <g strokeWidth="2.6" strokeLinecap="round">
            <line x1="0" y1="-82" x2="0" y2="82" />
            <line x1="-82" y1="0" x2="82" y2="0" />
            <line x1="-58" y1="-58" x2="58" y2="58" />
            <line x1="58" y1="-58" x2="-58" y2="58" />
          </g>
          <circle cx="0" cy="0" r="24" fill={primary} fillOpacity="0.22" strokeWidth="2.2" />
          {/* Delicate flanking snowflakes */}
          <text x="-210" y="-95" fill={primary} stroke="none" fontSize="26" opacity="0.65">❄</text>
          <text x="188" y="112" fill={primary} stroke="none" fontSize="26" opacity="0.65">❄</text>
          <text x="196" y="-92" fill={secondary} stroke="none" fontSize="22" opacity="0.6">✦</text>
          <text x="-214" y="110" fill={secondary} stroke="none" fontSize="22" opacity="0.6">✦</text>
        </g>
      );

    case 'flip7-vengeance':
      // Dramatic Echt-Fies Jagged Starburst & Lucky-13 / Crossed Swords
      return (
        <g transform="translate(500 300)" opacity="0.16" fill="none" stroke={primary}>
          <circle cx="0" cy="0" r="138" strokeWidth="2.2" strokeDasharray="10 5" />
          <polygon
            points="0,-118 28,-42 108,-68 52,-4 116,44 36,36 42,114 0,54 -42,114 -36,36 -116,44 -52,-4 -108,-68 -28,-42"
            fill={primary}
            fillOpacity="0.15"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="-68" y1="-68" x2="68" y2="68" stroke={secondary} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="68" y1="-68" x2="-68" y2="68" stroke={secondary} strokeWidth="3.2" strokeLinecap="round" />
        </g>
      );

    case 'wizard':
      // Arcane Astrolabe & 8-Pointed Star
      return (
        <g transform="translate(500 300)" opacity="0.16" fill="none" stroke={primary}>
          <circle cx="0" cy="0" r="144" strokeWidth="2" strokeDasharray="7 5" />
          <circle cx="0" cy="0" r="108" strokeWidth="1.4" />
          <path d="M0 -92 L18 -18 L92 0 L18 18 L0 92 L-18 18 L-92 0 L-18 -18 Z" fill={primary} fillOpacity="0.2" strokeWidth="2" />
        </g>
      );

    case 'german':
      // Wirtshaus Skat/Doko Oak-Leaf Ring & Diamond
      return (
        <g transform="translate(500 300)" opacity="0.15" fill="none" stroke={primary}>
          <circle cx="0" cy="0" r="140" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="122" strokeWidth="1.2" strokeDasharray="4 4" />
          <polygon points="0,-96 96,0 0,96 -96,0" strokeWidth="1.8" />
        </g>
      );

    case 'seven-wonders':
      // Antique Laurel Wreath & Architectural Ring
      return (
        <g transform="translate(500 300)" opacity="0.16" fill="none" stroke={primary}>
          <circle cx="0" cy="0" r="142" strokeWidth="3" strokeDasharray="10 4" />
          <circle cx="0" cy="0" r="118" strokeWidth="1.4" />
          <text x="0" y="34" textAnchor="middle" fill={primary} stroke="none" fontSize="96" fontWeight="900">
            7
          </text>
        </g>
      );

    default:
      // Flip 7 Classic: Casino Royal Starburst & Giant Inlaid 7
      return (
        <g transform="translate(500 300)" opacity="0.16" fill="none" stroke={primary}>
          <circle cx="0" cy="0" r="142" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="126" strokeWidth="1.2" strokeDasharray="6 4" />
          <polygon points="0,-110 110,0 0,110 -110,0" stroke={secondary} strokeWidth="1.6" />
          <text
            x="0"
            y="42"
            textAnchor="middle"
            fill={primary}
            fillOpacity="0.24"
            stroke={primary}
            strokeWidth="2.4"
            fontSize="118"
            fontWeight="900"
          >
            7
          </text>
        </g>
      );
  }
}

export const TabletopBackdrop: React.FC<TabletopBackdropProps> = ({
  designStyle,
  resolvedTheme,
  tableTheme,
}) => {
  const palette = getEmblemColors(designStyle, resolvedTheme, tableTheme);

  return (
    <svg
      className="sb-table-ornament-svg"
      viewBox="0 0 1000 600"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {/* Ornate Double Inlaid Tabletop Rail */}
      <rect
        x="14"
        y="14"
        width="972"
        height="572"
        rx={designStyle === 'cyberpunk' ? 14 : designStyle === 'cozy' ? 32 : 24}
        fill="none"
        stroke={palette.rail}
        strokeWidth="2.2"
        opacity="0.34"
      />
      <rect
        x="24"
        y="24"
        width="952"
        height="552"
        rx={designStyle === 'cyberpunk' ? 10 : designStyle === 'cozy' ? 26 : 18}
        fill="none"
        stroke={palette.primary}
        strokeWidth="1.1"
        strokeDasharray={designStyle === 'cozy' ? '7 5' : undefined}
        opacity="0.24"
      />

      {/* Game-Specific Center Felt Medallion */}
      {renderGameCenterMedallion(tableTheme, palette.primary, palette.secondary)}

      {/* App-Theme Signature 4-Corner Emblems */}
      {renderAppThemeCornerEmblems(
        designStyle,
        resolvedTheme,
        palette.primary,
        palette.secondary,
        palette.cornerOpacity
      )}
    </svg>
  );
};
