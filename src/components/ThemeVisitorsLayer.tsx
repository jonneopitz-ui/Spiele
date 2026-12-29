import React, { useEffect, useRef, useState } from 'react';
import type { DesignStyle } from '../core/cozyTheme';

export const TOFU_PLANE_INTERVAL_MS = 5 * 60 * 1000;
const TOFU_PLANE_DURATION_MS = 14500;
const VISITOR_COMMAND_EVENT = 'spieleblock:visitor-command';

export type CozyPilotAnimal =
  | 'otter'
  | 'fuchs'
  | 'frosch'
  | 'katze'
  | 'ente'
  | 'axolotl';

export const COZY_PILOT_ANIMALS: readonly {
  id: CozyPilotAnimal;
  label: string;
}[] = [
  { id: 'otter', label: 'Otter' },
  { id: 'fuchs', label: 'Fuchs' },
  { id: 'frosch', label: 'Frosch' },
  { id: 'katze', label: 'Katze' },
  { id: 'ente', label: 'Ente' },
  { id: 'axolotl', label: 'Axolotl' },
];

export type VisitorKind =
  // Steampunk Dark (Werkstatt)
  | 'sp_zeppelin'
  | 'sp_bot'
  | 'sp_owl'
  | 'sp_tofu_balloon'
  // Steampunk Light (Hextech / Piltover)
  | 'hx_airship'
  | 'hx_beetle'
  | 'hx_owl'
  | 'hx_tofu_crystal'
  // Cyberpunk Dark (Night-City)
  | 'cp_spinner'
  | 'cp_drone'
  | 'cp_cat'
  | 'cp_dragon'
  | 'cp_tofu_drone'
  // Cyberpunk Light (Daylight-HUD)
  | 'cpl_maglev'
  | 'cpl_drone'
  | 'cpl_cat'
  | 'cpl_dragon'
  | 'cpl_tofu_drone';

export interface VisitorSpec {
  kind: VisitorKind;
  label: string;
  groupLabel: string;
  style: 'steampunk' | 'cyberpunk';
  theme: 'dark' | 'light';
  weight: number;
  durationMs: number;
  lane: 'top' | 'mid' | 'nav';
}

export const VISITOR_CATALOG: readonly VisitorSpec[] = [
  // Steampunk Dark (Werkstatt)
  { kind: 'sp_zeppelin', label: 'Mini-Zeppelin', groupLabel: 'Steampunk · Werkstatt', style: 'steampunk', theme: 'dark', weight: 45, durationMs: 14000, lane: 'top' },
  { kind: 'sp_bot', label: 'Aufzieh-Dampfbot', groupLabel: 'Steampunk · Werkstatt', style: 'steampunk', theme: 'dark', weight: 30, durationMs: 12500, lane: 'nav' },
  { kind: 'sp_owl', label: 'Uhrwerk-Eule', groupLabel: 'Steampunk · Werkstatt', style: 'steampunk', theme: 'dark', weight: 18, durationMs: 9800, lane: 'mid' },
  { kind: 'sp_tofu_balloon', label: 'Tofu-Heißluftballon', groupLabel: 'Steampunk · Werkstatt', style: 'steampunk', theme: 'dark', weight: 7, durationMs: 16000, lane: 'top' },

  // Steampunk Light (Hextech / Piltover)
  { kind: 'hx_airship', label: 'Piltover-Luftschiff', groupLabel: 'Steampunk · Hextech', style: 'steampunk', theme: 'light', weight: 45, durationMs: 13500, lane: 'top' },
  { kind: 'hx_beetle', label: 'Hextech-Käfer', groupLabel: 'Steampunk · Hextech', style: 'steampunk', theme: 'light', weight: 30, durationMs: 11500, lane: 'nav' },
  { kind: 'hx_owl', label: 'Hextech-Eule', groupLabel: 'Steampunk · Hextech', style: 'steampunk', theme: 'light', weight: 18, durationMs: 9500, lane: 'mid' },
  { kind: 'hx_tofu_crystal', label: 'Hextech-Tofu-Kristall', groupLabel: 'Steampunk · Hextech', style: 'steampunk', theme: 'light', weight: 7, durationMs: 15500, lane: 'top' },

  // Cyberpunk Dark (Night-City)
  { kind: 'cp_spinner', label: 'Neon-Hovercar', groupLabel: 'Cyberpunk · Night-City', style: 'cyberpunk', theme: 'dark', weight: 40, durationMs: 5400, lane: 'top' },
  { kind: 'cp_drone', label: 'Scan-Drohne', groupLabel: 'Cyberpunk · Night-City', style: 'cyberpunk', theme: 'dark', weight: 30, durationMs: 9200, lane: 'top' },
  { kind: 'cp_cat', label: 'Neon-Cyber-Katze', groupLabel: 'Cyberpunk · Night-City', style: 'cyberpunk', theme: 'dark', weight: 22, durationMs: 12000, lane: 'nav' },
  { kind: 'cp_dragon', label: 'Holo-Drache', groupLabel: 'Cyberpunk · Night-City', style: 'cyberpunk', theme: 'dark', weight: 4, durationMs: 10800, lane: 'mid' },
  { kind: 'cp_tofu_drone', label: 'Tofu-Lieferdrohne', groupLabel: 'Cyberpunk · Night-City', style: 'cyberpunk', theme: 'dark', weight: 4, durationMs: 11800, lane: 'top' },

  // Cyberpunk Light (Daylight-HUD)
  { kind: 'cpl_maglev', label: 'Maglev-Gleiter', groupLabel: 'Cyberpunk · Daylight', style: 'cyberpunk', theme: 'light', weight: 40, durationMs: 5200, lane: 'top' },
  { kind: 'cpl_drone', label: 'Corp-Scan-Drohne', groupLabel: 'Cyberpunk · Daylight', style: 'cyberpunk', theme: 'light', weight: 30, durationMs: 9200, lane: 'top' },
  { kind: 'cpl_cat', label: 'Holo-Katze', groupLabel: 'Cyberpunk · Daylight', style: 'cyberpunk', theme: 'light', weight: 22, durationMs: 11800, lane: 'nav' },
  { kind: 'cpl_dragon', label: 'Origami-Drache', groupLabel: 'Cyberpunk · Daylight', style: 'cyberpunk', theme: 'light', weight: 4, durationMs: 10500, lane: 'mid' },
  { kind: 'cpl_tofu_drone', label: 'Express-Tofu-Drohne', groupLabel: 'Cyberpunk · Daylight', style: 'cyberpunk', theme: 'light', weight: 4, durationMs: 11500, lane: 'top' },
];

const VISITOR_MAP = new Map<VisitorKind, VisitorSpec>(
  VISITOR_CATALOG.map((v) => [v.kind, v])
);

type VisitorCommand =
  | { type: 'tofu-plane'; cozyPilot?: CozyPilotAnimal }
  | { type: 'visitor'; kind: VisitorKind }
  | { type: 'clear' };

export function triggerTofuPlaneNow(cozyPilot?: CozyPilotAnimal): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<VisitorCommand>(VISITOR_COMMAND_EVENT, {
      detail: { type: 'tofu-plane', cozyPilot },
    })
  );
}

export function triggerVisitorNow(kind: VisitorKind): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<VisitorCommand>(VISITOR_COMMAND_EVENT, {
      detail: { type: 'visitor', kind },
    })
  );
}

export function clearActiveVisitorNow(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<VisitorCommand>(VISITOR_COMMAND_EVENT, {
      detail: { type: 'clear' },
    })
  );
}

export function getTofuPlaneVariantLabel(
  designStyle: DesignStyle,
  resolvedTheme: 'dark' | 'light'
): string {
  if (designStyle === 'cozy') return 'Cozy-Doppeldecker (Tierpilot:in)';
  if (designStyle === 'steampunk') {
    return resolvedTheme === 'dark'
      ? 'Steampunk-Doppeldecker'
      : 'Hextech-Flieger';
  }
  if (designStyle === 'cyberpunk') {
    return resolvedTheme === 'dark' ? 'Neon-Cyber-Jet' : 'Clean-Corp-Jet';
  }
  return 'Klassisches Propeller-Flugzeug';
}

interface ThemeVisitorsLayerProps {
  designStyle: DesignStyle;
  resolvedTheme: 'dark' | 'light';
  /** Controls ONLY the normal theme visitors (Steampunk/Cyberpunk + Decor ON + not in match). Tofu-Flugzeug ALWAYS runs! */
  themeVisitorsEnabled: boolean;
  isFullScreenFlow?: boolean;
}

type ActiveActor =
  | {
      id: number;
      actorType: 'visitor';
      spec: VisitorSpec;
      topPercent: number;
      reverse: boolean;
    }
  | {
      id: number;
      actorType: 'tofu-plane';
      designStyle: DesignStyle;
      resolvedTheme: 'dark' | 'light';
      cozyPilot: CozyPilotAnimal;
      topPx: number;
      durationMs: number;
    };

function pickWeightedVisitor(
  pool: readonly VisitorSpec[],
  lastKind: VisitorKind | null
): VisitorSpec {
  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  for (let attempt = 0; attempt < 2; attempt++) {
    let r = Math.random() * total;
    for (const item of pool) {
      r -= item.weight;
      if (r <= 0) {
        if (item.kind !== lastKind || attempt === 1) {
          return item;
        }
        break;
      }
    }
  }
  return pool[0];
}

function pickRandomCozyPilot(exclude?: CozyPilotAnimal | null): CozyPilotAnimal {
  const pool = COZY_PILOT_ANIMALS.filter((a) => a.id !== exclude);
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? COZY_PILOT_ANIMALS[0];
  return chosen.id;
}

function renderMiniTofuBlock(x: number, y: number, glowColor?: string) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {glowColor && <circle cx="9" cy="8" r="10" fill={glowColor} opacity="0.28" />}
      <rect x="1" y="3" width="16" height="11" rx="3" fill="#7c4a28" stroke="#3b1f12" strokeWidth="1.4" />
      <rect x="3" y="4.8" width="12" height="7" rx="1.8" fill="#f5e6cc" stroke="#5a321a" strokeWidth="0.9" />
      <path d="M13 0.2 L15.5 3.6 H10.5 Z" fill="#22c55e" stroke="#14532d" strokeWidth="0.9" strokeLinejoin="round" />
      <circle cx="7" cy="8.2" r="0.85" fill="#3b1f12" />
      <circle cx="11" cy="8.2" r="0.85" fill="#3b1f12" />
      <path d="M8.1 9.8 Q9 10.7 9.9 9.8" stroke="#3b1f12" strokeWidth="0.9" strokeLinecap="round" fill="none" />
    </g>
  );
}

// =========================================================================
// COZY CUTE ANIMAL PILOTS WITH LEATHER AVIATOR CAP & GOGGLES
// Positioned right inside the Cozy biplane cockpit around (282, 24)
// =========================================================================
function renderCozyAnimalPilot(pilot: CozyPilotAnimal): React.ReactNode {
  const ink = '#582b27';

  const renderHead = () => {
    switch (pilot) {
      case 'otter':
        return (
          <g>
            <circle cx="277" cy="18" r="2.2" fill="#8b5e3c" stroke={ink} strokeWidth="1.2" />
            <circle cx="287" cy="18" r="2.2" fill="#8b5e3c" stroke={ink} strokeWidth="1.2" />
            <circle cx="282" cy="22.5" r="5.5" fill="#a47551" stroke={ink} strokeWidth="1.4" />
            <ellipse cx="283" cy="24.2" rx="3.4" ry="2.2" fill="#f3dfc1" />
            <circle cx="283.5" cy="23.5" r="1" fill={ink} />
          </g>
        );
      case 'fuchs':
        return (
          <g>
            <polygon points="276,20 275,13 280,17" fill="#e67e3c" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
            <polygon points="288,20 289,13 284,17" fill="#e67e3c" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
            <circle cx="282" cy="22.5" r="5.5" fill="#f28c45" stroke={ink} strokeWidth="1.4" />
            <ellipse cx="283.5" cy="24.5" rx="3.4" ry="2" fill="#fff7eb" />
            <circle cx="284.5" cy="23.5" r="0.95" fill={ink} />
          </g>
        );
      case 'frosch':
        return (
          <g>
            <circle cx="278.5" cy="17.5" r="2.4" fill="#8ec966" stroke={ink} strokeWidth="1.3" />
            <circle cx="285.5" cy="17.5" r="2.4" fill="#8ec966" stroke={ink} strokeWidth="1.3" />
            <ellipse cx="282" cy="23" rx="5.8" ry="4.8" fill="#9ed674" stroke={ink} strokeWidth="1.4" />
            <circle cx="279" cy="24" r="1.1" fill="#f7a8b8" opacity="0.8" />
            <circle cx="285.5" cy="24" r="1.1" fill="#f7a8b8" opacity="0.8" />
          </g>
        );
      case 'katze':
        return (
          <g>
            <polygon points="276.5,20 276,14 280.5,17.5" fill="#f6c78d" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
            <polygon points="287.5,20 288,14 283.5,17.5" fill="#f6c78d" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
            <circle cx="282" cy="22.5" r="5.4" fill="#fae1c3" stroke={ink} strokeWidth="1.4" />
            <polygon points="283.5,23.2 282.5,24.4 284.5,24.4" fill="#f472b6" />
          </g>
        );
      case 'ente':
        return (
          <g>
            <circle cx="282" cy="22.2" r="5.4" fill="#fde073" stroke={ink} strokeWidth="1.4" />
            <ellipse cx="287.6" cy="23.6" rx="2.6" ry="1.4" fill="#f97316" stroke={ink} strokeWidth="1.1" />
          </g>
        );
      case 'axolotl':
        return (
          <g>
            <path d="M275 20 L272.5 18 M274.5 22.5 L272 22.5 M275 25 L273 26.5" stroke="#f472b6" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M289 20 L291.5 18 M289.5 22.5 L292 22.5" stroke="#f472b6" strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="282" cy="22.5" r="5.4" fill="#fbcfe8" stroke={ink} strokeWidth="1.4" />
            <circle cx="280.5" cy="24.2" r="0.9" fill="#f472b6" />
            <circle cx="285.5" cy="24.2" r="0.9" fill="#f472b6" />
          </g>
        );
    }
  };

  return (
    <g>
      {/* Fluttering aviator red scarf streaming back */}
      <path
        d="M277 27 Q269 24.5 262 27.5 Q268 30.5 276 29 Z"
        fill="#ef4444"
        stroke={ink}
        strokeWidth="1.2"
        strokeLinejoin="round"
        className="tofu-scarf-wave"
      />
      {renderHead()}
      {/* Cute brown leather aviator cap sitting snugly on head */}
      <path
        d="M276 21.5 C276 16.5 288 16.5 288 21.5 L286.8 24.5 H285.2 V21 C283 20 279.5 20 277.6 21.5 L277 25 H275.8 Z"
        fill="#8b522a"
        stroke={ink}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Pilot goggles resting on aviator cap */}
      <circle cx="280.5" cy="19.5" r="2.1" fill="#bae6fd" stroke={ink} strokeWidth="1.2" />
      <circle cx="285" cy="19.5" r="2.1" fill="#bae6fd" stroke={ink} strokeWidth="1.2" />
      {/* Happy little eyes */}
      <circle cx="281.5" cy="22.5" r="0.85" fill={ink} />
      <circle cx="285" cy="22.5" r="0.85" fill={ink} />
    </g>
  );
}

// =========================================================================
// TOFU-FLUGZEUG ("Nicht vegan ist nicht ok!") — 6 BESPOKE THEME DESIGNS
// Always flies left -> right so text is ALWAYS crisp & readable left-to-right!
// =========================================================================
function renderTofuPlaneSvg(
  designStyle: DesignStyle,
  resolvedTheme: 'dark' | 'light',
  cozyPilot: CozyPilotAnimal
): React.ReactNode {
  const isDark = resolvedTheme === 'dark';
  const bannerText = 'Nicht vegan ist nicht ok!';

  // -------------------- 1. COZY: Biplane + Cute Animal Pilot --------------------
  if (designStyle === 'cozy') {
    const ink = '#582b27';
    const bannerBg = isDark ? '#fff3d6' : '#fffaf0';
    return (
      <svg width="332" height="72" viewBox="-8 -12 362 82" fill="none" overflow="visible">
        <g transform="translate(350 0) scale(-1 1)">
        {/* Tow ropes */}
        <line x1="226" y1="22" x2="249" y2="31" stroke={ink} strokeWidth="1.6" strokeDasharray="3 2" />
        <line x1="226" y1="42" x2="249" y2="34" stroke={ink} strokeWidth="1.6" strokeDasharray="3 2" />

        {/* Cozy stitched pennant banner */}
        <g className="tofu-banner-wave">
          <path
            d="M 4 14 H 226 V 50 H 4 L 14 32 Z"
            fill={bannerBg}
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M 12 18 H 222 V 46 H 12 L 19 32 Z"
            fill="none"
            stroke="#c7de7d"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <g transform="translate(230 0) scale(-1 1)">
          {renderMiniTofuBlock(20, 24, '#f6d572')}
          <text
            x="130"
            y="36.5"
            textAnchor="middle"
            fill={ink}
            fontSize="12.5"
            fontWeight="800"
          >
            {bannerText}
          </text>
          </g>
        </g>

        {/* Cozy Biplane (Doppeldecker) */}
        <g>
          {/* Tail fin & fuselage */}
          <path d="M248 29 L255 18 H263 L266 28 Z" fill="#f7da7c" stroke={ink} strokeWidth="2.1" strokeLinejoin="round" />
          <path
            d="M250 31 C250 25 274 23 308 24 C320 25 327 29 327 34 C327 39 319 42 306 42 H256 C251 42 250 37 250 31 Z"
            fill="#a3dbe7"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Cute animal pilot centered cleanly between both wing struts */}
          <g transform="translate(11.5 0.6)">
            {renderCozyAnimalPilot(cozyPilot)}
          </g>
          {/* Lower wing */}
          <rect x="274" y="38" width="40" height="7" rx="3.5" fill="#c7de7d" stroke={ink} strokeWidth="2" />
          {/* Wing struts (x=280 and x=308 -> exact midpoint x=293.5!) */}
          <line x1="280" y1="14" x2="278" y2="38" stroke={ink} strokeWidth="2" />
          <line x1="308" y1="14" x2="306" y2="38" stroke={ink} strokeWidth="2" />
          {/* Upper biplane wing (slightly lifted so pilot ears & goggles breathe cleanly) */}
          <rect x="270" y="7" width="48" height="7.5" rx="3.8" fill="#f7da7c" stroke={ink} strokeWidth="2.1" />
          {/* Cute landing wheel */}
          <line x1="304" y1="42" x2="306" y2="49" stroke={ink} strokeWidth="2" />
          <circle cx="306" cy="51" r="4.2" fill="#582b27" />
          <circle cx="306" cy="51" r="1.7" fill="#fff9eb" />
          {/* Spinning wooden nose propeller */}
          <g className="tofu-propeller-front">
            <line x1="331" y1="21" x2="331" y2="45" stroke="#8b522a" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <circle cx="328" cy="33" r="3" fill="#f7da7c" stroke={ink} strokeWidth="1.8" />
        </g>
        </g>
        </g>
    </svg>
    );
  }

  // -------------------- 2. STEAMPUNK DARK (WERKSTATT): Brass Biplane --------------------
  if (designStyle === 'steampunk' && isDark) {
    const ink = '#3a2010';
    return (
      <svg width="336" height="72" viewBox="-8 -12 366 82" fill="none" overflow="visible">
        <g transform="translate(350 0) scale(-1 1)">
        {/* Brass chains / tow cables */}
        <line x1="226" y1="21" x2="249" y2="31" stroke="#d99a4a" strokeWidth="1.7" strokeDasharray="3 2" />
        <line x1="226" y1="43" x2="249" y2="34" stroke="#d99a4a" strokeWidth="1.7" strokeDasharray="3 2" />

        {/* Aged Parchment Banner with Brass Rivets */}
        <g className="tofu-banner-wave">
          <path
            d="M 4 14 H 226 V 50 H 4 L 12 32 Z"
            fill="#f5e2ba"
            stroke="#c88a3b"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M 10 18 H 222 V 46 H 10" fill="none" stroke="#8f4c22" strokeWidth="1" opacity="0.7" />
          <circle cx="221" cy="19" r="1.7" fill="#c88a3b" stroke={ink} strokeWidth="0.9" />
          <circle cx="221" cy="45" r="1.7" fill="#c88a3b" stroke={ink} strokeWidth="0.9" />
          <g transform="translate(230 0) scale(-1 1)">
          {renderMiniTofuBlock(18, 24, '#f5c667')}
          <text
            x="129"
            y="36.5"
            textAnchor="middle"
            fill="#341c0d"
            fontSize="12.5"
            fontWeight="800"
          >
            {bannerText}
          </text>
          </g>
        </g>

        {/* Steampunk Brass & Mahogany Biplane */}
        <g>
          {/* Exhaust smoke puffs */}
          <circle cx="268" cy="19" r="3" fill="#f7e6c4" className="visitor-smoke-drift-1" />
          <circle cx="262" cy="16" r="2.2" fill="#f7e6c4" className="visitor-smoke-drift-2" />
          {/* Tail */}
          <path d="M248 30 L254 17 H263 L266 29 Z" fill="#b45c2c" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          {/* Riveted copper/mahogany fuselage */}
          <path
            d="M250 31 C250 25 276 23 310 24 C322 25 329 29 329 34 C329 39 321 42 308 42 H256 C251 42 250 37 250 31 Z"
            fill="#8f4c22"
            stroke={ink}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <line x1="258" y1="33" x2="322" y2="33" stroke="#e6ad4e" strokeWidth="2" />
          {/* Steampunk aviator helmet + brass goggles in cockpit */}
          <circle cx="283" cy="23.5" r="4.8" fill="#5c3317" stroke={ink} strokeWidth="1.5" />
          <circle cx="285.5" cy="23" r="2.2" fill="#9de3ea" stroke="#e6ad4e" strokeWidth="1.3" />
          {/* Lower brass wing */}
          <rect x="275" y="38" width="40" height="6.8" rx="3" fill="#c88a3b" stroke={ink} strokeWidth="1.9" />
          {/* Crossed copper struts */}
          <line x1="282" y1="16" x2="288" y2="38" stroke="#e6ad4e" strokeWidth="1.9" />
          <line x1="288" y1="16" x2="282" y2="38" stroke="#e6ad4e" strokeWidth="1.5" />
          <line x1="305" y1="16" x2="305" y2="38" stroke="#e6ad4e" strokeWidth="1.9" />
          {/* Upper brass wing */}
          <rect x="272" y="10" width="46" height="7" rx="3.2" fill="#d99a4a" stroke={ink} strokeWidth="2" />
          {/* Brass wheel */}
          <line x1="305" y1="42" x2="307" y2="49" stroke="#e6ad4e" strokeWidth="2" />
          <circle cx="307" cy="51" r="4.2" fill={ink} stroke="#d99a4a" strokeWidth="1.6" />
          {/* Spinning brass nose propeller */}
          <g className="tofu-propeller-front">
            <line x1="333" y1="20" x2="333" y2="46" stroke="#f5c667" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <circle cx="330" cy="33" r="3" fill="#e6ad4e" stroke={ink} strokeWidth="1.6" />
        </g>
        </g>
        </g>
    </svg>
    );
  }

  // -------------------- 3. STEAMPUNK LIGHT (HEXTECH / PILTOVER): Hextech Flyer --------------------
  if (designStyle === 'steampunk' && !isDark) {
    const gold = '#c89b3c';
    const goldDark = '#6b4d16';
    const cyan = '#0ea5e9';
    return (
      <svg width="338" height="72" viewBox="-8 -12 368 82" fill="none" overflow="visible">
        <g transform="translate(350 0) scale(-1 1)">
        {/* Arcane blue energy tow beams */}
        <line x1="226" y1="22" x2="250" y2="32" stroke="#38bdf8" strokeWidth="2" opacity="0.85" />
        <line x1="226" y1="42" x2="250" y2="34" stroke="#38bdf8" strokeWidth="2" opacity="0.85" />

        {/* Ornate Piltover Ivory & Gold Hextech Banner */}
        <g className="tofu-banner-wave">
          <path
            d="M 6 14 H 222 L 228 32 L 222 50 H 6 L 14 32 Z"
            fill="#fcfaf4"
            stroke={gold}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path d="M 14 18 H 218 L 222 32 L 218 46 H 14" fill="none" stroke="#38bdf8" strokeWidth="1.1" opacity="0.7" />
          <polygon points="228,28 232,32 228,36 224,32" fill="#38bdf8" stroke="#0369a1" strokeWidth="0.9" />
          <g transform="translate(230 0) scale(-1 1)">
          {renderMiniTofuBlock(19, 24, '#38bdf8')}
          <text
            x="130"
            y="36.5"
            textAnchor="middle"
            fill="#1f2430"
            fontSize="12.5"
            fontWeight="800"
          >
            {bannerText}
          </text>
          </g>
        </g>

        {/* Sleek Hextech Arcane Flyer */}
        <g>
          {/* Glowing blue arcane thrust plume */}
          <ellipse cx="246" cy="33" rx="11" ry="4.5" fill="#38bdf8" opacity="0.55" className="tofu-jet-flame" />
          {/* Upper & lower swept golden Art-Déco wings */}
          <path d="M276 26 L262 9 L288 16 L300 26 Z" fill="#fcfaf4" stroke={gold} strokeWidth="2" strokeLinejoin="round" />
          <path d="M276 40 L264 55 L290 48 L300 40 Z" fill="#f3e5be" stroke={gold} strokeWidth="2" strokeLinejoin="round" />
          {/* Sleek ivory-gold fuselage */}
          <path
            d="M250 33 L268 23 H312 L336 33 L312 43 H268 Z"
            fill="#fcfaf4"
            stroke={gold}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="256" y1="33" x2="332" y2="33" stroke={gold} strokeWidth="1.6" />
          {/* Glowing Hextech Crystal Core in center */}
          <polygon points="292,24 302,33 292,42 282,33" fill={cyan} stroke="#0369a1" strokeWidth="1.4" />
          <polygon points="292,27.5 297,33 292,38.5 287,33" fill="#bae6fd" />
          {/* Golden Art-Déco nose tip & stabilizer ring */}
          <ellipse cx="264" cy="33" rx="4" ry="11" stroke={gold} strokeWidth="1.9" fill="none" />
          <polygon points="318,28 336,33 318,38" fill={gold} stroke={goldDark} strokeWidth="1.1" strokeLinejoin="round" />
        </g>
        </g>
        </g>
    </svg>
    );
  }

  // -------------------- 4. CYBERPUNK DARK (NIGHT-CITY): Neon Cyber-Jet --------------------
  if (designStyle === 'cyberpunk' && isDark) {
    const cyan = '#22d3ee';
    const pink = '#ec4899';
    return (
      <svg width="340" height="72" viewBox="-8 -12 370 82" fill="none" overflow="visible">
        <g transform="translate(350 0) scale(-1 1)">
        {/* Neon laser tow-beams */}
        <line x1="226" y1="22" x2="249" y2="32" stroke={cyan} strokeWidth="1.8" opacity="0.9" />
        <line x1="226" y1="42" x2="249" y2="34" stroke={pink} strokeWidth="1.8" opacity="0.9" />

        {/* Glowing Dark Holographic Cyber Banner */}
        <g className="tofu-banner-wave">
          <path
            d="M 10 14 H 220 L 228 22 V 42 L 220 50 H 10 L 4 42 V 22 Z"
            fill="#090f26"
            fillOpacity="0.93"
            stroke={cyan}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M 14 17 H 216" stroke={pink} strokeWidth="1.4" opacity="0.85" />
          <path d="M 14 47 H 216" stroke={pink} strokeWidth="1.4" opacity="0.85" />
          <g transform="translate(230 0) scale(-1 1)">
          {renderMiniTofuBlock(16, 24, cyan)}
          <text
            x="128"
            y="36.5"
            textAnchor="middle"
            fill="#e8faff"
            fontSize="12.5"
            fontWeight="800"
          >
            {bannerText}
          </text>
          </g>
        </g>

        {/* Sleek Night-City Neon Cyber-Jet */}
        <g>
          {/* Twin neon afterburner flames */}
          <polygon points="236,30 256,27 256,33" fill={pink} opacity="0.88" className="tofu-jet-flame" />
          <polygon points="232,35 256,32 256,38" fill={cyan} opacity="0.92" className="tofu-jet-flame" />
          {/* Swept delta wings */}
          <path d="M272 28 L254 10 L294 23 Z" fill="#131c3d" stroke={pink} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M272 38 L256 54 L294 42 Z" fill="#131c3d" stroke={cyan} strokeWidth="1.9" strokeLinejoin="round" />
          {/* Stealth fuselage */}
          <path
            d="M252 33 L268 23 H310 L340 33 L310 42 H268 Z"
            fill="#0e1429"
            stroke={cyan}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Glowing magenta canopy */}
          <path d="M288 26 H312 L322 32 H286 Z" fill={pink} fillOpacity="0.72" stroke="#ffffff" strokeWidth="1" />
          <line x1="262" y1="36" x2="326" y2="36" stroke={cyan} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="338" cy="33" r="2" fill="#facc15" />
        </g>
        </g>
        </g>
    </svg>
    );
  }

  // -------------------- 5. CYBERPUNK LIGHT (DAYLIGHT-HUD): Clean-Corp Jet --------------------
  if (designStyle === 'cyberpunk' && !isDark) {
    const cyan = '#0891b2';
    const coral = '#f43f5e';
    return (
      <svg width="340" height="72" viewBox="-8 -12 370 82" fill="none" overflow="visible">
        <g transform="translate(350 0) scale(-1 1)">
        <line x1="226" y1="22" x2="249" y2="32" stroke={cyan} strokeWidth="1.8" />
        <line x1="226" y1="42" x2="249" y2="34" stroke={coral} strokeWidth="1.8" />

        {/* Frosted White Clean-Corp HUD Banner */}
        <g className="tofu-banner-wave">
          <path
            d="M 10 14 H 220 L 228 22 V 42 L 220 50 H 10 L 4 42 V 22 Z"
            fill="#ffffff"
            fillOpacity="0.96"
            stroke={cyan}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <rect x="14" y="14" width="38" height="3.2" fill={coral} />
          <rect x="174" y="46.8" width="38" height="3.2" fill={coral} />
          <g transform="translate(230 0) scale(-1 1)">
          {renderMiniTofuBlock(16, 24, cyan)}
          <text
            x="128"
            y="36.5"
            textAnchor="middle"
            fill="#0b1629"
            fontSize="12.5"
            fontWeight="800"
          >
            {bannerText}
          </text>
          </g>
        </g>

        {/* Glacier-White Clean-Corp Interceptor Jet */}
        <g>
          <polygon points="234,33 256,28 256,38" fill={cyan} opacity="0.72" className="tofu-jet-flame" />
          <path d="M272 28 L254 10 L294 23 Z" fill="#ffffff" stroke={coral} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M272 38 L256 54 L294 42 Z" fill="#e4f0f6" stroke={cyan} strokeWidth="1.9" strokeLinejoin="round" />
          <path
            d="M252 33 L268 23 H310 L340 33 L310 42 H268 Z"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M288 26 H312 L322 32 H286 Z" fill="#0f172a" fillOpacity="0.85" />
          <line x1="262" y1="36" x2="326" y2="36" stroke={coral} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="338" cy="33" r="2" fill={coral} />
        </g>
        </g>
        </g>
    </svg>
    );
  }

  // -------------------- 6. MINIMALISTISCH (KLASSISCH): Classic Propeller Airplane --------------------
  const bodyStroke = isDark ? '#e2e8f0' : '#0f172a';
  const bannerStroke = isDark ? '#94a3b8' : '#334155';
  return (
    <svg width="332" height="72" viewBox="-8 -12 362 82" fill="none" overflow="visible">
        <g transform="translate(350 0) scale(-1 1)">
      <line x1="226" y1="22" x2="249" y2="32" stroke={bannerStroke} strokeWidth="1.5" />
      <line x1="226" y1="42" x2="249" y2="34" stroke={bannerStroke} strokeWidth="1.5" />

      {/* Classic Crisp White Cloth Sky-Banner */}
      <g className="tofu-banner-wave">
        <path
          d="M 4 14 H 226 V 50 H 4 L 14 32 Z"
          fill="#ffffff"
          stroke={bannerStroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <g transform="translate(230 0) scale(-1 1)">
          {renderMiniTofuBlock(19, 24)}
        <text
          x="130"
          y="36.5"
          textAnchor="middle"
          fill="#0f172a"
          fontSize="12.5"
          fontWeight="800"
        >
          {bannerText}
        </text>
          </g>
      </g>

      {/* Classic Sport Propeller Plane */}
      <g>
        {/* Tail fin */}
        <path d="M249 31 L255 18 H263 L266 30 Z" fill="#ef4444" stroke={bodyStroke} strokeWidth="1.8" strokeLinejoin="round" />
        {/* Fuselage */}
        <path
          d="M250 32 C250 27 272 24 306 24 C320 25 328 29 328 34 C328 39 320 42 306 42 H256 C251 42 250 37 250 32 Z"
          fill="#f8fafc"
          stroke={bodyStroke}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Racing stripe */}
        <line x1="254" y1="35" x2="323" y2="35" stroke="#0ea5e9" strokeWidth="2.8" strokeLinecap="round" />
        {/* Cockpit glass */}
        <path d="M286 25 C292 19 306 19 311 26 Z" fill="#38bdf8" stroke={bodyStroke} strokeWidth="1.6" strokeLinejoin="round" />
        {/* Mid wing */}
        <rect x="278" y="34" width="34" height="6.5" rx="3.2" fill="#ef4444" stroke={bodyStroke} strokeWidth="1.7" />
        {/* Landing wheel */}
        <line x1="304" y1="42" x2="306" y2="49" stroke={bodyStroke} strokeWidth="1.8" />
        <circle cx="306" cy="51" r="3.8" fill="#1e293b" stroke={bodyStroke} strokeWidth="1.2" />
        {/* Spinning nose propeller */}
        <g className="tofu-propeller-front">
          <line x1="332" y1="21" x2="332" y2="45" stroke={bodyStroke} strokeWidth="2.8" strokeLinecap="round" />
        </g>
        <circle cx="329" cy="33" r="2.8" fill="#ef4444" stroke={bodyStroke} strokeWidth="1.5" />
      </g>
      </g>
    </svg>
  );
}

// =========================================================================
// 18 REGULAR THEME VISITORS (Steampunk Werkstatt / Hextech / Cyberpunk Dark & Light)
// =========================================================================
function renderVisitorSvg(kind: VisitorKind): React.ReactNode {
  switch (kind) {
    case 'sp_zeppelin':
      return (
        <svg width="88" height="52" viewBox="-8 -6 98 58" fill="none" overflow="visible">
          <circle cx="4" cy="20" r="3.4" fill="#f7e6c4" className="visitor-smoke-drift-1" />
          <circle cx="11" cy="18" r="2.5" fill="#f7e6c4" className="visitor-smoke-drift-2" />
          <path d="M22 15 L14 8 L28 12 Z" fill="#b45c2c" stroke="#3a2010" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M22 25 L14 32 L28 28 Z" fill="#b45c2c" stroke="#3a2010" strokeWidth="1.7" strokeLinejoin="round" />
          <g className="visitor-propeller">
            <line x1="15" y1="12.5" x2="15" y2="27.5" stroke="#f5c667" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <circle cx="15" cy="20" r="2" fill="#8f4c22" stroke="#3a2010" strokeWidth="1.2" />
          <ellipse cx="48" cy="20" rx="28" ry="13.5" fill="#d99a4a" stroke="#3a2010" strokeWidth="2" />
          <path d="M21 20 H75" stroke="#8f4c22" strokeWidth="2.4" />
          <path d="M38 7.5 C35 14 35 26 38 32.5 M58 7.5 C61 14 61 26 58 32.5" stroke="#8f4c22" strokeWidth="1.5" fill="none" />
          <line x1="40" y1="33" x2="42" y2="38" stroke="#3a2010" strokeWidth="1.6" />
          <line x1="56" y1="33" x2="54" y2="38" stroke="#3a2010" strokeWidth="1.6" />
          <rect x="38" y="37" width="20" height="7.5" rx="3" fill="#6b3e1f" stroke="#3a2010" strokeWidth="1.8" />
          <circle cx="44" cy="40.8" r="1.4" fill="#fde047" />
          <circle cx="52" cy="40.8" r="1.4" fill="#fde047" />
          <circle cx="76" cy="20" r="2.6" fill="#f5c667" stroke="#3a2010" strokeWidth="1.5" />
        </svg>
      );

    case 'sp_bot':
      return (
        <svg width="56" height="58" viewBox="-6 -14 62 64" fill="none" overflow="visible">
          <circle cx="26.5" cy="4" r="2.8" fill="#fff7e0" className="visitor-smoke-1" />
          <circle cx="28" cy="3.5" r="2.2" fill="#fff7e0" className="visitor-smoke-2" />
          <rect x="5.5" y="19.5" width="8.5" height="3" rx="1.2" fill="#eab354" stroke="#3a2010" strokeWidth="1.3" />
          <g className="visitor-windup-handle">
            <ellipse cx="4.5" cy="17" rx="2.6" ry="3.4" fill="none" stroke="#f5c667" strokeWidth="1.9" />
            <ellipse cx="4.5" cy="25" rx="2.6" ry="3.4" fill="none" stroke="#f5c667" strokeWidth="1.9" />
            <circle cx="5.2" cy="21" r="1.4" fill="#eab354" stroke="#3a2010" strokeWidth="1" />
          </g>
          <rect x="24" y="8" width="4.5" height="5.5" rx="1" fill="#b45c2c" stroke="#3a2010" strokeWidth="1.5" />
          <rect x="13" y="13" width="26" height="22" rx="6" fill="#cf8642" stroke="#3a2010" strokeWidth="2" />
          <circle cx="29" cy="22" r="3.4" fill="#fef08a" stroke="#3a2010" strokeWidth="1.6" />
          <circle cx="30" cy="22" r="1.2" fill="#3a2010" />
          <rect x="20" y="28" width="12" height="3.2" rx="1.4" fill="#4f2c17" />
          <rect x="17" y="35" width="5.5" height="9" rx="2.5" fill="#8f4c22" stroke="#3a2010" strokeWidth="1.6" className="visitor-leg-a" />
          <rect x="29" y="35" width="5.5" height="9" rx="2.5" fill="#b4692c" stroke="#3a2010" strokeWidth="1.6" className="visitor-leg-b" />
        </svg>
      );

    case 'sp_owl':
      return (
        <svg width="64" height="48" viewBox="-4 -6 68 54" fill="none" overflow="visible">
          <path d="M26 20 C16 8 6 10 4 19 C12 22 20 24 26 23 Z" fill="#c78238" stroke="#3a2010" strokeWidth="1.8" strokeLinejoin="round" className="visitor-wing-l" />
          <path d="M34 20 C44 8 54 10 56 19 C48 22 40 24 34 23 Z" fill="#c78238" stroke="#3a2010" strokeWidth="1.8" strokeLinejoin="round" className="visitor-wing-r" />
          <ellipse cx="30" cy="23" rx="10" ry="11" fill="#e0a44f" stroke="#3a2010" strokeWidth="1.9" />
          <circle cx="26.5" cy="19.5" r="3.4" fill="#9de3ea" stroke="#3a2010" strokeWidth="1.6" />
          <circle cx="33.5" cy="19.5" r="3.4" fill="#9de3ea" stroke="#3a2010" strokeWidth="1.6" />
          <circle cx="26.5" cy="19.5" r="1.2" fill="#3a2010" />
          <circle cx="33.5" cy="19.5" r="1.2" fill="#3a2010" />
          <polygon points="30,25 28.2,22.5 31.8,22.5" fill="#f59e0b" stroke="#3a2010" strokeWidth="1.2" />
        </svg>
      );

    case 'sp_tofu_balloon':
      return (
        <svg width="68" height="78" viewBox="-4 -4 76 86" fill="none" overflow="visible">
          <path d="M10 14 L11.5 17.5 L15 19 L11.5 20.5 L10 24 L8.5 20.5 L5 19 L8.5 17.5 Z" fill="#fde047" />
          <path d="M58 10 L59.2 13 L62.2 14.2 L59.2 15.4 L58 18.4 L56.8 15.4 L53.8 14.2 L56.8 13 Z" fill="#fde047" />
          <path d="M14 28 C14 13 22 6 34 6 C46 6 54 13 54 28 C54 39 45 47 41 51 H27 C23 47 14 39 14 28 Z" fill="#e5a23e" stroke="#4a2810" strokeWidth="2" strokeLinejoin="round" />
          <path d="M25 7 C21 18 21 36 28 50 M43 7 C47 18 47 36 40 50" stroke="#fef08a" strokeWidth="2.2" fill="none" opacity="0.85" />
          {renderMiniTofuBlock(25, 20, '#fef08a')}
          <line x1="28" y1="51" x2="26" y2="59" stroke="#4a2810" strokeWidth="1.6" />
          <line x1="40" y1="51" x2="42" y2="59" stroke="#4a2810" strokeWidth="1.6" />
          <rect x="24" y="59" width="20" height="12" rx="3" fill="#8b5228" stroke="#4a2810" strokeWidth="1.9" />
          <line x1="24" y1="64" x2="44" y2="64" stroke="#f2c66d" strokeWidth="1.6" />
        </svg>
      );

    case 'hx_airship':
      return (
        <svg width="86" height="50" viewBox="-6 -4 94 54" fill="none" overflow="visible">
          <ellipse cx="11" cy="20" rx="8" ry="3.5" fill="#38bdf8" opacity="0.45" />
          <path d="M22 15 L14 8 L28 12 Z" fill="#d4af37" stroke="#5c4212" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M22 25 L14 32 L28 28 Z" fill="#d4af37" stroke="#5c4212" strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="48" cy="20" rx="28" ry="13" fill="#fcfaf4" stroke="#b88628" strokeWidth="2.1" />
          <path d="M22 20 H75" stroke="#d4af37" strokeWidth="2.6" />
          <polygon points="48,14 54,20 48,26 42,20" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.4" />
          <line x1="40" y1="33" x2="42" y2="38" stroke="#8a631c" strokeWidth="1.5" />
          <line x1="56" y1="33" x2="54" y2="38" stroke="#8a631c" strokeWidth="1.5" />
          <rect x="38" y="37" width="20" height="7" rx="3" fill="#d4af37" stroke="#5c4212" strokeWidth="1.6" />
          <circle cx="44" cy="40.5" r="1.4" fill="#38bdf8" />
          <circle cx="52" cy="40.5" r="1.4" fill="#38bdf8" />
        </svg>
      );

    case 'hx_beetle':
      return (
        <svg width="52" height="42" viewBox="-4 -4 60 48" fill="none" overflow="visible">
          <ellipse cx="26" cy="22" rx="15" ry="10.5" fill="#d4af37" stroke="#5c4212" strokeWidth="2" />
          <path d="M16 17 C22 12 31 12 37 17 L32 25 H20 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="38" cy="21" r="2.2" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.3" />
          <path d="M16 30 L13 37 M25 31 L24 38 M34 30 L37 37" stroke="#8a631c" strokeWidth="2" strokeLinecap="round" className="visitor-leg-a" />
          <path d="M20 31 L18 38 M30 31 L31 38" stroke="#5c4212" strokeWidth="2" strokeLinecap="round" className="visitor-leg-b" />
        </svg>
      );

    case 'hx_owl':
      return (
        <svg width="64" height="48" viewBox="-4 -6 68 54" fill="none" overflow="visible">
          <path d="M26 20 C16 8 6 10 4 19 C12 22 20 24 26 23 Z" fill="#f3e5be" stroke="#b88628" strokeWidth="1.8" strokeLinejoin="round" className="visitor-wing-l" />
          <path d="M34 20 C44 8 54 10 56 19 C48 22 40 24 34 23 Z" fill="#f3e5be" stroke="#b88628" strokeWidth="1.8" strokeLinejoin="round" className="visitor-wing-r" />
          <ellipse cx="30" cy="23" rx="10" ry="11" fill="#fcfaf4" stroke="#b88628" strokeWidth="1.9" />
          <circle cx="26.5" cy="19.5" r="3.4" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.4" />
          <circle cx="33.5" cy="19.5" r="3.4" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.4" />
          <circle cx="26.5" cy="19.5" r="1.2" fill="#ffffff" />
          <circle cx="33.5" cy="19.5" r="1.2" fill="#ffffff" />
          <polygon points="30,25 28.2,22.5 31.8,22.5" fill="#d4af37" stroke="#5c4212" strokeWidth="1.2" />
        </svg>
      );

    case 'hx_tofu_crystal':
      return (
        <svg width="68" height="68" viewBox="-4 -4 76 76" fill="none" overflow="visible">
          <circle cx="34" cy="34" r="26" stroke="#d4af37" strokeWidth="2.2" strokeDasharray="8 5" className="visitor-holo-spin" />
          <ellipse cx="34" cy="34" rx="22" ry="11" transform="rotate(-24 34 34)" stroke="#38bdf8" strokeWidth="1.8" opacity="0.85" />
          <polygon points="34,10 54,34 34,58 14,34" fill="#38bdf8" fillOpacity="0.22" stroke="#0ea5e9" strokeWidth="1.6" />
          {renderMiniTofuBlock(25, 26, '#38bdf8')}
          <circle cx="14" cy="16" r="2.2" fill="#38bdf8" />
          <circle cx="54" cy="52" r="2.2" fill="#d4af37" />
        </svg>
      );

    case 'cp_spinner':
      return (
        <svg width="92" height="38" viewBox="-4 -4 100 42" fill="none" overflow="visible">
          <line x1="2" y1="18" x2="34" y2="18" stroke="#ec4899" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
          <line x1="8" y1="22.5" x2="32" y2="22.5" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
          <path d="M30 22 L38 11 H62 L76 16 L86 20 L82 25 H32 Z" fill="#131a3a" stroke="#22d3ee" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M43 13 H60 L68 17 H40 Z" fill="#22d3ee" fillOpacity="0.45" />
          <circle cx="83" cy="20.5" r="2.2" fill="#facc15" />
          <line x1="38" y1="26.5" x2="76" y2="26.5" stroke="#ec4899" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'cp_drone':
      return (
        <svg width="74" height="80" viewBox="-4 -4 80 86" fill="none" overflow="visible">
          <polygon points="36,28 12,74 60,74" fill="#22d3ee" className="visitor-scan-cone" />
          <line x1="16" y1="68" x2="56" y2="68" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="4 3" className="visitor-scan-cone" />
          <line x1="8" y1="12" x2="26" y2="12" stroke="#ec4899" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="46" y1="12" x2="64" y2="12" stroke="#ec4899" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="17" y1="12" x2="23" y2="18" stroke="#22d3ee" strokeWidth="1.8" />
          <line x1="55" y1="12" x2="49" y2="18" stroke="#22d3ee" strokeWidth="1.8" />
          <rect x="21" y="15" width="30" height="14" rx="5" fill="#111834" stroke="#22d3ee" strokeWidth="1.9" />
          <circle cx="36" cy="22" r="4.2" fill="#06b6d4" stroke="#ffffff" strokeWidth="1.2" />
          <circle cx="36" cy="22" r="1.6" fill="#ec4899" />
        </svg>
      );

    case 'cp_cat':
      return (
        <svg width="58" height="44" viewBox="-4 -4 64 50" fill="none" overflow="visible">
          <path d="M12 24 C4 20 5 11 11 10" stroke="#ec4899" strokeWidth="2.5" strokeLinecap="round" fill="none" className="visitor-tail" />
          <rect x="12" y="19" width="24" height="13" rx="6" fill="#1b183d" stroke="#22d3ee" strokeWidth="1.8" />
          <path d="M31 14 L31 7 L36 11 M43 14 L43 7 L38 11" stroke="#ec4899" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="37" cy="17" r="7.5" fill="#1b183d" stroke="#22d3ee" strokeWidth="1.8" />
          <rect x="33" y="14.5" width="10.5" height="3.8" rx="1.6" fill="#22d3ee" />
          <line x1="17" y1="32" x2="16" y2="39" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" className="visitor-leg-a" />
          <line x1="31" y1="32" x2="32" y2="39" stroke="#ec4899" strokeWidth="2.4" strokeLinecap="round" className="visitor-leg-b" />
        </svg>
      );

    case 'cp_dragon':
      return (
        <svg width="80" height="52" viewBox="-4 -6 88 58" fill="none" overflow="visible">
          <path d="M10 26 Q22 18 34 25 Q46 31 58 22" stroke="#22d3ee" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M10 26 Q22 18 34 25 Q46 31 58 22" stroke="#ec4899" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" fill="none" />
          <path d="M34 23 L24 7 L44 13 Z" fill="#ec4899" fillOpacity="0.45" stroke="#ec4899" strokeWidth="1.7" strokeLinejoin="round" className="visitor-wing-l" />
          <polygon points="56,16 74,21 58,28" fill="#0e7490" stroke="#22d3ee" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="64" cy="21" r="1.8" fill="#facc15" />
          <path d="M56 16 L51 9" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'cp_tofu_drone':
      return (
        <svg width="68" height="66" viewBox="-4 -4 76 74" fill="none" overflow="visible">
          <line x1="8" y1="12" x2="26" y2="12" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="42" y1="12" x2="60" y2="12" stroke="#ec4899" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="20" y="14" width="28" height="12" rx="4" fill="#131938" stroke="#22d3ee" strokeWidth="1.8" />
          <circle cx="34" cy="20" r="2.5" fill="#ec4899" />
          <line x1="27" y1="26" x2="27" y2="38" stroke="#22d3ee" strokeWidth="1.6" strokeDasharray="2 2" />
          <line x1="41" y1="26" x2="41" y2="38" stroke="#ec4899" strokeWidth="1.6" strokeDasharray="2 2" />
          <rect x="21" y="36" width="26" height="22" rx="5" fill="#0d1530" stroke="#22d3ee" strokeWidth="1.6" />
          {renderMiniTofuBlock(25, 40, '#22d3ee')}
        </svg>
      );

    case 'cpl_maglev':
      return (
        <svg width="92" height="38" viewBox="-4 -4 100 42" fill="none" overflow="visible">
          <line x1="2" y1="18" x2="34" y2="18" stroke="#0891b2" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
          <line x1="10" y1="22.5" x2="32" y2="22.5" stroke="#f43f5e" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <path d="M30 22 L38 11 H62 L76 16 L86 20 L82 25 H32 Z" fill="#ffffff" stroke="#0891b2" strokeWidth="2" strokeLinejoin="round" />
          <path d="M43 13 H60 L68 17 H40 Z" fill="#0f172a" fillOpacity="0.82" />
          <circle cx="83" cy="20.5" r="2.2" fill="#f43f5e" />
          <line x1="38" y1="26.5" x2="76" y2="26.5" stroke="#0891b2" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'cpl_drone':
      return (
        <svg width="74" height="80" viewBox="-4 -4 80 86" fill="none" overflow="visible">
          <polygon points="36,28 12,74 60,74" fill="#f43f5e" className="visitor-scan-cone" />
          <line x1="16" y1="68" x2="56" y2="68" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="4 3" className="visitor-scan-cone" />
          <line x1="8" y1="12" x2="26" y2="12" stroke="#0891b2" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="46" y1="12" x2="64" y2="12" stroke="#0891b2" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="17" y1="12" x2="23" y2="18" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="55" y1="12" x2="49" y2="18" stroke="#0f172a" strokeWidth="1.6" />
          <rect x="21" y="15" width="30" height="14" rx="5" fill="#ffffff" stroke="#0891b2" strokeWidth="2" />
          <circle cx="36" cy="22" r="4" fill="#f43f5e" stroke="#0f172a" strokeWidth="1.1" />
        </svg>
      );

    case 'cpl_cat':
      return (
        <svg width="58" height="44" viewBox="-4 -4 64 50" fill="none" overflow="visible">
          <path d="M12 24 C4 20 5 11 11 10" stroke="#0891b2" strokeWidth="2.4" strokeLinecap="round" fill="none" className="visitor-tail" />
          <rect x="12" y="19" width="24" height="13" rx="6" fill="#ffffff" fillOpacity="0.88" stroke="#0891b2" strokeWidth="1.9" />
          <path d="M31 14 L31 7 L36 11 M43 14 L43 7 L38 11" stroke="#f43f5e" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="37" cy="17" r="7.5" fill="#ffffff" fillOpacity="0.9" stroke="#0891b2" strokeWidth="1.9" />
          <rect x="33" y="14.5" width="10.5" height="3.8" rx="1.6" fill="#0891b2" />
          <line x1="17" y1="32" x2="16" y2="39" stroke="#0891b2" strokeWidth="2.2" strokeLinecap="round" className="visitor-leg-a" />
          <line x1="31" y1="32" x2="32" y2="39" stroke="#f43f5e" strokeWidth="2.2" strokeLinecap="round" className="visitor-leg-b" />
        </svg>
      );

    case 'cpl_dragon':
      return (
        <svg width="80" height="52" viewBox="-4 -6 88 58" fill="none" overflow="visible">
          <polygon points="10,27 26,18 42,27 58,18 74,23 56,31 38,24 22,31" fill="#ffffff" fillOpacity="0.9" stroke="#0891b2" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="34,23 24,7 44,14" fill="#f43f5e" fillOpacity="0.72" stroke="#0f172a" strokeWidth="1.3" strokeLinejoin="round" className="visitor-wing-l" />
          <circle cx="64" cy="22" r="1.8" fill="#f43f5e" />
        </svg>
      );

    case 'cpl_tofu_drone':
      return (
        <svg width="68" height="66" viewBox="-4 -4 76 74" fill="none" overflow="visible">
          <line x1="8" y1="12" x2="26" y2="12" stroke="#0891b2" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="42" y1="12" x2="60" y2="12" stroke="#f43f5e" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="20" y="14" width="28" height="12" rx="4" fill="#ffffff" stroke="#0891b2" strokeWidth="1.9" />
          <circle cx="34" cy="20" r="2.5" fill="#f43f5e" />
          <line x1="27" y1="26" x2="27" y2="38" stroke="#0891b2" strokeWidth="1.6" strokeDasharray="2 2" />
          <line x1="41" y1="26" x2="41" y2="38" stroke="#f43f5e" strokeWidth="1.6" strokeDasharray="2 2" />
          <rect x="21" y="36" width="26" height="22" rx="5" fill="#ffffff" stroke="#0891b2" strokeWidth="1.7" />
          {renderMiniTofuBlock(25, 40, '#0891b2')}
        </svg>
      );
  }
}

export const ThemeVisitorsLayer: React.FC<ThemeVisitorsLayerProps> = ({
  designStyle,
  resolvedTheme,
  themeVisitorsEnabled,
  isFullScreenFlow = false,
}) => {
  const [activeActor, setActiveActor] = useState<ActiveActor | null>(null);

  // Refs for clean, zero-overlap scheduling across style/screen changes
  const activeActorRef = useRef<ActiveActor | null>(null);
  const designStyleRef = useRef<DesignStyle>(designStyle);
  const resolvedThemeRef = useRef<'dark' | 'light'>(resolvedTheme);
  const themeVisitorsEnabledRef = useRef<boolean>(themeVisitorsEnabled);
  const isFullScreenRef = useRef<boolean>(isFullScreenFlow);

  const idCounterRef = useRef(0);
  const lastVisitorKindRef = useRef<VisitorKind | null>(null);
  const lastCozyPilotRef = useRef<CozyPilotAnimal | null>(null);

  const nextPlaneAtRef = useRef<number>(Date.now() + TOFU_PLANE_INTERVAL_MS);
  const planePendingRef = useRef<boolean>(false);
  const nextVisitorAtRef = useRef<number>(
    Date.now() + 4500 + Math.floor(Math.random() * 2000)
  );
  const fallbackTimerRef = useRef<number | null>(null);
  const pendingDelayTimerRef = useRef<number | null>(null);

  designStyleRef.current = designStyle;
  resolvedThemeRef.current = resolvedTheme;
  themeVisitorsEnabledRef.current = themeVisitorsEnabled;
  isFullScreenRef.current = isFullScreenFlow;

  const clearFallbackTimer = () => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  const clearPendingDelayTimer = () => {
    if (pendingDelayTimerRef.current !== null) {
      window.clearTimeout(pendingDelayTimerRef.current);
      pendingDelayTimerRef.current = null;
    }
  };

  const setActorSync = (next: ActiveActor | null) => {
    activeActorRef.current = next;
    setActiveActor(next);
  };

  const finishActor = (actorId: number) => {
    if (activeActorRef.current?.id !== actorId) return;
    clearFallbackTimer();
    const finishedType = activeActorRef.current.actorType;
    setActorSync(null);

    if (finishedType === 'tofu-plane') {
      // Schedule next automatic Tofu-Flugzeug in 5 minutes after this one finishes
      nextPlaneAtRef.current = Date.now() + TOFU_PLANE_INTERVAL_MS;
      // Give normal visitors a relaxed 14-24s breather after the plane exits
      nextVisitorAtRef.current =
        Date.now() + 14000 + Math.floor(Math.random() * 10000);
      return;
    }

    // Normal visitor just finished: if Tofu-Flugzeug was waiting, launch it cleanly after 1.1s!
    if (planePendingRef.current) {
      planePendingRef.current = false;
      clearPendingDelayTimer();
      pendingDelayTimerRef.current = window.setTimeout(() => {
        if (!activeActorRef.current) {
          spawnTofuPlane();
        }
      }, 1100);
      return;
    }

    // Otherwise schedule next normal visitor in 23-36 seconds
    nextVisitorAtRef.current =
      Date.now() + 23000 + Math.floor(Math.random() * 13000);
  };

  const spawnTofuPlane = (forcedPilot?: CozyPilotAnimal) => {
    clearFallbackTimer();
    clearPendingDelayTimer();
    planePendingRef.current = false;

    const pilot = forcedPilot ?? pickRandomCozyPilot(lastCozyPilotRef.current);
    lastCozyPilotRef.current = pilot;
    idCounterRef.current += 1;
    const spawnedId = idCounterRef.current;

    const actor: ActiveActor = {
      id: spawnedId,
      actorType: 'tofu-plane',
      designStyle: designStyleRef.current,
      resolvedTheme: resolvedThemeRef.current,
      cozyPilot: pilot,
      topPx: isFullScreenRef.current ? 58 : 74,
      durationMs: TOFU_PLANE_DURATION_MS,
    };

    nextPlaneAtRef.current = Date.now() + TOFU_PLANE_INTERVAL_MS + TOFU_PLANE_DURATION_MS;
    setActorSync(actor);

    fallbackTimerRef.current = window.setTimeout(
      () => finishActor(spawnedId),
      TOFU_PLANE_DURATION_MS + 1800
    );
  };

  const spawnVisitor = (spec: VisitorSpec) => {
    clearFallbackTimer();
    clearPendingDelayTimer();

    lastVisitorKindRef.current = spec.kind;
    idCounterRef.current += 1;
    const spawnedId = idCounterRef.current;

    const topPercent =
      spec.lane === 'top'
        ? 12 + Math.floor(Math.random() * 14)
        : spec.lane === 'mid'
        ? 24 + Math.floor(Math.random() * 18)
        : 0;

    const canReverse = spec.kind !== 'cp_drone' && spec.kind !== 'cpl_drone';
    const reverse = canReverse && Math.random() < 0.35;

    const actor: ActiveActor = {
      id: spawnedId,
      actorType: 'visitor',
      spec,
      topPercent,
      reverse,
    };

    setActorSync(actor);

    fallbackTimerRef.current = window.setTimeout(
      () => finishActor(spawnedId),
      spec.durationMs + 1800
    );
  };

  // When style or theme changes, schedule a quick first visitor (4.5-6.5s) for the new theme
  // without resetting the global 5-minute Tofu-Flugzeug clock!
  useEffect(() => {
    if (themeVisitorsEnabled) {
      nextVisitorAtRef.current =
        Date.now() + 4500 + Math.floor(Math.random() * 2000);
    } else if (activeActorRef.current?.actorType === 'visitor') {
      // Clear only a regular visitor if user disables decor or enters full-screen match;
      // NEVER clear an active Tofu-Flugzeug!
      clearFallbackTimer();
      setActorSync(null);
    }
  }, [designStyle, resolvedTheme, themeVisitorsEnabled]);

  // Unified 1-second coordinator loop (guarantees zero overlap between plane & visitors!)
  useEffect(() => {
    const tick = window.setInterval(() => {
      const now = Date.now();
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) return;

      // 1. Check global 5-minute Tofu-Flugzeug timer FIRST (highest priority, ALWAYS active!)
      if (now >= nextPlaneAtRef.current) {
        if (!activeActorRef.current) {
          spawnTofuPlane();
        } else if (activeActorRef.current.actorType === 'visitor') {
          // Wait politely until the current visitor exits, then launch plane immediately
          planePendingRef.current = true;
        }
        return;
      }

      // 2. Only spawn normal theme visitors if screen is clear & no Tofu-Flugzeug is pending
      if (
        !activeActorRef.current &&
        !planePendingRef.current &&
        themeVisitorsEnabledRef.current &&
        now >= nextVisitorAtRef.current
      ) {
        const curStyle = designStyleRef.current;
        const curTheme = resolvedThemeRef.current;
        if (curStyle === 'steampunk' || curStyle === 'cyberpunk') {
          const pool = VISITOR_CATALOG.filter(
            (v) => v.style === curStyle && v.theme === curTheme
          );
          if (pool.length > 0) {
            const spec = pickWeightedVisitor(pool, lastVisitorKindRef.current);
            spawnVisitor(spec);
          }
        }
      }
    }, 1000);

    return () => {
      window.clearInterval(tick);
      clearFallbackTimer();
      clearPendingDelayTimer();
    };
  }, []);

  // Listen for manual Admin Test commands (works in ANY style, even with decor OFF!)
  useEffect(() => {
    const onCommand = (ev: Event) => {
      const cmd = (ev as CustomEvent<VisitorCommand>).detail;
      if (!cmd) return;
      if (cmd.type === 'clear') {
        clearFallbackTimer();
        clearPendingDelayTimer();
        planePendingRef.current = false;
        setActorSync(null);
        return;
      }
      if (cmd.type === 'tofu-plane') {
        spawnTofuPlane(cmd.cozyPilot);
        return;
      }
      if (cmd.type === 'visitor') {
        const spec = VISITOR_MAP.get(cmd.kind);
        if (spec) {
          spawnVisitor(spec);
        }
      }
    };

    window.addEventListener(VISITOR_COMMAND_EVENT, onCommand);
    return () => window.removeEventListener(VISITOR_COMMAND_EVENT, onCommand);
  }, []);

  if (!activeActor) return null;

  // Render Tofu-Flugzeug (flies right-to-left so banner reads naturally piece by piece!)
  if (activeActor.actorType === 'tofu-plane') {
    return (
      <div className="theme-visitors-layer tofu-plane-layer" aria-hidden="true">
        <div
          key={activeActor.id}
          className="theme-visitor-actor motion-plane lane-sky"
          style={{
            top: `${activeActor.topPx}px`,
            animationDuration: `${activeActor.durationMs}ms`,
          }}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) {
              finishActor(activeActor.id);
            }
          }}
        >
          {renderTofuPlaneSvg(
            activeActor.designStyle,
            activeActor.resolvedTheme,
            activeActor.cozyPilot
          )}
        </div>
      </div>
    );
  }

  // Render normal theme visitor
  const isNavWalker = activeActor.spec.lane === 'nav';
  const isDrone =
    activeActor.spec.kind === 'cp_drone' ||
    activeActor.spec.kind === 'cpl_drone';
  const isWave =
    activeActor.spec.kind === 'sp_owl' ||
    activeActor.spec.kind === 'hx_owl' ||
    activeActor.spec.kind === 'cp_dragon' ||
    activeActor.spec.kind === 'cpl_dragon';
  const isFast =
    activeActor.spec.kind === 'cp_spinner' ||
    activeActor.spec.kind === 'cpl_maglev';
  const isFloat =
    activeActor.spec.kind === 'sp_tofu_balloon' ||
    activeActor.spec.kind === 'hx_tofu_crystal' ||
    activeActor.spec.kind === 'cp_tofu_drone' ||
    activeActor.spec.kind === 'cpl_tofu_drone';

  const motionClass = isDrone
    ? 'motion-drone'
    : isFast
    ? 'motion-zip'
    : isWave
    ? 'motion-wave'
    : isFloat
    ? 'motion-float'
    : isNavWalker
    ? 'motion-walk'
    : 'motion-glide';

  return (
    <div className="theme-visitors-layer" aria-hidden="true">
      <div
        key={activeActor.id}
        className={`theme-visitor-actor ${motionClass} ${
          isNavWalker ? 'lane-nav' : 'lane-sky'
        } ${activeActor.reverse ? 'reverse' : ''}`}
        style={{
          ...(isNavWalker ? {} : { top: `${activeActor.topPercent}%` }),
          animationDuration: `${activeActor.spec.durationMs}ms`,
        }}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            finishActor(activeActor.id);
          }
        }}
      >
        <div className={activeActor.reverse ? 'visitor-flip-x' : undefined}>
          {renderVisitorSvg(activeActor.spec.kind)}
        </div>
      </div>
    </div>
  );
};
