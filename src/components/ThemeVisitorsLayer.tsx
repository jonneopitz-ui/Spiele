import React, { useEffect, useRef, useState } from 'react';
import type { DesignStyle } from '../core/cozyTheme';

interface ThemeVisitorsLayerProps {
  designStyle: DesignStyle;
  resolvedTheme: 'dark' | 'light';
  paused?: boolean;
}

type VisitorKind =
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

interface VisitorSpec {
  kind: VisitorKind;
  weight: number;
  durationMs: number;
  lane: 'top' | 'mid' | 'nav';
}

interface ActiveVisitor {
  id: number;
  spec: VisitorSpec;
  topPercent: number;
  reverse: boolean;
}

const SP_DARK_POOL: readonly VisitorSpec[] = [
  { kind: 'sp_zeppelin', weight: 45, durationMs: 14000, lane: 'top' },
  { kind: 'sp_bot', weight: 30, durationMs: 12500, lane: 'nav' },
  { kind: 'sp_owl', weight: 18, durationMs: 9800, lane: 'mid' },
  { kind: 'sp_tofu_balloon', weight: 7, durationMs: 16000, lane: 'top' },
];

const SP_LIGHT_POOL: readonly VisitorSpec[] = [
  { kind: 'hx_airship', weight: 45, durationMs: 13500, lane: 'top' },
  { kind: 'hx_beetle', weight: 30, durationMs: 11500, lane: 'nav' },
  { kind: 'hx_owl', weight: 18, durationMs: 9500, lane: 'mid' },
  { kind: 'hx_tofu_crystal', weight: 7, durationMs: 15500, lane: 'top' },
];

const CP_DARK_POOL: readonly VisitorSpec[] = [
  { kind: 'cp_spinner', weight: 40, durationMs: 5400, lane: 'top' },
  { kind: 'cp_drone', weight: 30, durationMs: 9200, lane: 'top' },
  { kind: 'cp_cat', weight: 22, durationMs: 12000, lane: 'nav' },
  { kind: 'cp_dragon', weight: 4, durationMs: 10800, lane: 'mid' },
  { kind: 'cp_tofu_drone', weight: 4, durationMs: 11800, lane: 'top' },
];

const CP_LIGHT_POOL: readonly VisitorSpec[] = [
  { kind: 'cpl_maglev', weight: 40, durationMs: 5200, lane: 'top' },
  { kind: 'cpl_drone', weight: 30, durationMs: 9200, lane: 'top' },
  { kind: 'cpl_cat', weight: 22, durationMs: 11800, lane: 'nav' },
  { kind: 'cpl_dragon', weight: 4, durationMs: 10500, lane: 'mid' },
  { kind: 'cpl_tofu_drone', weight: 4, durationMs: 11500, lane: 'top' },
];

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

function renderVisitorSvg(kind: VisitorKind): React.ReactNode {
  switch (kind) {
    // ==================== STEAMPUNK DARK VISITORS ====================
    case 'sp_zeppelin':
      return (
        <svg width="88" height="52" viewBox="-8 -6 98 58" fill="none" overflow="visible">
          {/* Smoke puffs drifting cleanly behind rear propeller without clipping */}
          <circle cx="4" cy="20" r="3.4" fill="#f7e6c4" className="visitor-smoke-drift-1" />
          <circle cx="11" cy="18" r="2.5" fill="#f7e6c4" className="visitor-smoke-drift-2" />
          {/* Tail fins */}
          <path d="M22 15 L14 8 L28 12 Z" fill="#b45c2c" stroke="#3a2010" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M22 25 L14 32 L28 28 Z" fill="#b45c2c" stroke="#3a2010" strokeWidth="1.7" strokeLinejoin="round" />
          {/* Realistic side-view rear propeller spinning around horizontal axis */}
          <g className="visitor-propeller">
            <line x1="15" y1="12.5" x2="15" y2="27.5" stroke="#f5c667" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <circle cx="15" cy="20" r="2" fill="#8f4c22" stroke="#3a2010" strokeWidth="1.2" />
          {/* Hull */}
          <ellipse cx="48" cy="20" rx="28" ry="13.5" fill="#d99a4a" stroke="#3a2010" strokeWidth="2" />
          <path d="M21 20 H75" stroke="#8f4c22" strokeWidth="2.4" />
          <path d="M38 7.5 C35 14 35 26 38 32.5 M58 7.5 C61 14 61 26 58 32.5" stroke="#8f4c22" strokeWidth="1.5" fill="none" />
          {/* Gondola */}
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
          {/* Rising steam puffs above mini chimney — generous headroom so they fade naturally */}
          <circle cx="26.5" cy="4" r="2.8" fill="#fff7e0" className="visitor-smoke-1" />
          <circle cx="28" cy="3.5" r="2.2" fill="#fff7e0" className="visitor-smoke-2" />
          {/* Fixed brass wind-up shaft plugged firmly into the robot's back */}
          <rect x="5.5" y="19.5" width="8.5" height="3" rx="1.2" fill="#eab354" stroke="#3a2010" strokeWidth="1.3" />
          {/* Butterfly wind-up key handle rotating realistically AROUND the horizontal shaft axis! */}
          <g className="visitor-windup-handle">
            <ellipse cx="4.5" cy="17" rx="2.6" ry="3.4" fill="none" stroke="#f5c667" strokeWidth="1.9" />
            <ellipse cx="4.5" cy="25" rx="2.6" ry="3.4" fill="none" stroke="#f5c667" strokeWidth="1.9" />
            <circle cx="5.2" cy="21" r="1.4" fill="#eab354" stroke="#3a2010" strokeWidth="1" />
          </g>
          {/* Mini chimney */}
          <rect x="24" y="8" width="4.5" height="5.5" rx="1" fill="#b45c2c" stroke="#3a2010" strokeWidth="1.5" />
          {/* Body */}
          <rect x="13" y="13" width="26" height="22" rx="6" fill="#cf8642" stroke="#3a2010" strokeWidth="2" />
          {/* Glowing lantern eye */}
          <circle cx="29" cy="22" r="3.4" fill="#fef08a" stroke="#3a2010" strokeWidth="1.6" />
          <circle cx="30" cy="22" r="1.2" fill="#3a2010" />
          <rect x="20" y="28" width="12" height="3.2" rx="1.4" fill="#4f2c17" />
          {/* Waddling brass legs pivoting properly at the hip */}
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

    // ==================== STEAMPUNK LIGHT (HEXTECH / PILTOVER) VISITORS ====================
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

    // ==================== CYBERPUNK DARK (NIGHT-CITY) VISITORS ====================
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

    // ==================== CYBERPUNK LIGHT (DAYLIGHT-HUD / CLEAN-CORP) VISITORS ====================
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
  paused = false,
}) => {
  const [visitor, setVisitor] = useState<ActiveVisitor | null>(null);
  const lastKindRef = useRef<VisitorKind | null>(null);
  const idCounterRef = useRef(0);
  const finishHandlerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (
      paused ||
      (designStyle !== 'steampunk' && designStyle !== 'cyberpunk')
    ) {
      setVisitor(null);
      finishHandlerRef.current = null;
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const pool =
      designStyle === 'steampunk'
        ? resolvedTheme === 'dark'
          ? SP_DARK_POOL
          : SP_LIGHT_POOL
        : resolvedTheme === 'dark'
        ? CP_DARK_POOL
        : CP_LIGHT_POOL;

    let cancelled = false;
    let spawnTimer: number | null = null;
    let fallbackTimer: number | null = null;

    const clearTimers = () => {
      if (spawnTimer !== null) {
        window.clearTimeout(spawnTimer);
        spawnTimer = null;
      }
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const scheduleNext = (isFirst: boolean) => {
      clearTimers();
      // First visitor appears after 4.5-6.5s (visible in 10s preview);
      // Subsequent visitors wait a relaxed 23-36s (+8s longer than before!).
      const delayMs = isFirst
        ? 4500 + Math.floor(Math.random() * 2000)
        : 23000 + Math.floor(Math.random() * 13000);

      spawnTimer = window.setTimeout(() => {
        if (cancelled) return;
        const spec = pickWeightedVisitor(pool, lastKindRef.current);
        lastKindRef.current = spec.kind;
        idCounterRef.current += 1;
        const spawnedId = idCounterRef.current;

        const topPercent =
          spec.lane === 'top'
            ? 12 + Math.floor(Math.random() * 14)
            : spec.lane === 'mid'
            ? 24 + Math.floor(Math.random() * 18)
            : 0;

        const canReverse =
          spec.kind !== 'cp_drone' && spec.kind !== 'cpl_drone';
        const reverse = canReverse && Math.random() < 0.35;

        const completeThisVisitor = () => {
          if (cancelled || idCounterRef.current !== spawnedId) return;
          finishHandlerRef.current = null;
          clearTimers();
          setVisitor(null);
          scheduleNext(false);
        };

        finishHandlerRef.current = completeThisVisitor;
        setVisitor({
          id: spawnedId,
          spec,
          topPercent,
          reverse,
        });

        // Generous fallback only in case tab was backgrounded and onAnimationEnd didn't fire
        fallbackTimer = window.setTimeout(
          completeThisVisitor,
          spec.durationMs + 1500
        );
      }, delayMs);
    };

    scheduleNext(true);

    return () => {
      cancelled = true;
      finishHandlerRef.current = null;
      clearTimers();
    };
  }, [designStyle, resolvedTheme, paused]);

  if (!visitor) return null;

  const isNavWalker = visitor.spec.lane === 'nav';
  const isDrone =
    visitor.spec.kind === 'cp_drone' || visitor.spec.kind === 'cpl_drone';
  const isWave =
    visitor.spec.kind === 'sp_owl' ||
    visitor.spec.kind === 'hx_owl' ||
    visitor.spec.kind === 'cp_dragon' ||
    visitor.spec.kind === 'cpl_dragon';
  const isFast =
    visitor.spec.kind === 'cp_spinner' || visitor.spec.kind === 'cpl_maglev';
  const isFloat =
    visitor.spec.kind === 'sp_tofu_balloon' ||
    visitor.spec.kind === 'hx_tofu_crystal' ||
    visitor.spec.kind === 'cp_tofu_drone' ||
    visitor.spec.kind === 'cpl_tofu_drone';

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
        key={visitor.id}
        className={`theme-visitor-actor ${motionClass} ${
          isNavWalker ? 'lane-nav' : 'lane-sky'
        } ${visitor.reverse ? 'reverse' : ''}`}
        style={{
          ...(isNavWalker ? {} : { top: `${visitor.topPercent}%` }),
          animationDuration: `${visitor.spec.durationMs}ms`,
        }}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && finishHandlerRef.current) {
            finishHandlerRef.current();
          }
        }}
      >
        <div className={visitor.reverse ? 'visitor-flip-x' : undefined}>
          {renderVisitorSvg(visitor.spec.kind)}
        </div>
      </div>
    </div>
  );
};
