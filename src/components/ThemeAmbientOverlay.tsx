import React from 'react';
import type { DesignStyle } from '../core/cozyTheme';
import { CozyLightsOverlay } from './CozyLightsOverlay';

interface ThemeAmbientOverlayProps {
  designStyle: DesignStyle;
  resolvedTheme: 'dark' | 'light';
  hideCornerProps?: boolean;
}

const STEAMPUNK_LAMPS = [
  { cx: 56, cy: 13, delay: '0s', dur: '4.6s' },
  { cx: 148, cy: 13, delay: '1.1s', dur: '5.4s' },
  { cx: 250, cy: 13, delay: '0.5s', dur: '4.9s' },
  { cx: 352, cy: 13, delay: '1.7s', dur: '5.6s' },
  { cx: 444, cy: 13, delay: '0.9s', dur: '5.1s' },
] as const;

const STEAMPUNK_EMBERS = [
  { left: '4%', top: '16%', size: 7, delay: '0s', dur: '5.4s', bright: true },
  { left: '92%', top: '19%', size: 8, delay: '1.2s', dur: '6.1s', bright: false },
  { left: '5%', top: '42%', size: 6, delay: '2.1s', dur: '5.0s', bright: false },
  { left: '94%', top: '47%', size: 7, delay: '0.6s', dur: '5.8s', bright: true },
  { left: '3%', top: '66%', size: 7, delay: '1.6s', dur: '6.3s', bright: true },
  { left: '91%', top: '69%', size: 6, delay: '0.3s', dur: '5.3s', bright: false },
  { left: '15%', top: '81%', size: 6, delay: '2.4s', dur: '5.9s', bright: true },
  { left: '84%', top: '79%', size: 7, delay: '0.9s', dur: '6.2s', bright: true },
] as const;

const CYBER_SPARKS = [
  { left: '4%', top: '15%', size: 7, delay: '0s', dur: '4.6s', color: '#22d3ee' },
  { left: '92%', top: '18%', size: 8, delay: '1.1s', dur: '5.3s', color: '#ec4899' },
  { left: '5%', top: '39%', size: 6, delay: '1.9s', dur: '4.9s', color: '#a855f7' },
  { left: '93%', top: '44%', size: 7, delay: '0.5s', dur: '5.5s', color: '#22d3ee' },
  { left: '3%', top: '63%', size: 7, delay: '1.4s', dur: '5.8s', color: '#ec4899' },
  { left: '91%', top: '67%', size: 6, delay: '0.3s', dur: '4.8s', color: '#facc15' },
  { left: '16%', top: '81%', size: 6, delay: '2.2s', dur: '5.4s', color: '#22d3ee' },
  { left: '84%', top: '80%', size: 7, delay: '0.8s', dur: '5.7s', color: '#ec4899' },
] as const;

export const ThemeAmbientOverlay: React.FC<ThemeAmbientOverlayProps> = ({
  designStyle,
  resolvedTheme,
  hideCornerProps = false,
}) => {
  if (designStyle === 'minimal') return null;

  if (designStyle === 'cozy') {
    return (
      <CozyLightsOverlay
        resolvedTheme={resolvedTheme}
        hideCornerProps={hideCornerProps}
      />
    );
  }

  const isDark = resolvedTheme === 'dark';

  // =========================================================================
  // STEAMPUNK DECORATIONS (Brass Pipe + Gaslamps, Clockwork Gears, Lantern & Embers)
  // =========================================================================
  if (designStyle === 'steampunk') {
    const pipeMain = isDark ? '#b77732' : '#965922';
    const pipeHighlight = isDark ? '#f2c774' : '#e0a552';
    const pipeStroke = isDark ? '#3a2010' : '#4a2811';
    const gearGold = isDark ? '#d99840' : '#b87228';
    const gearCopper = isDark ? '#b56332' : '#8f4722';
    const gearCenter = isDark ? '#2a1a10' : '#f7ead0';
    const bulbCore = isDark ? '#fff1b5' : '#fde078';

    return (
      <>
        {/* 1. Soft warm gaslight glow layer behind page (z-index: 0) */}
        <div className={`sp-ambient-bg ${isDark ? 'dark' : 'light'}`} aria-hidden="true">
          <div className="sp-glow sp-glow-tl" />
          <div className="sp-glow sp-glow-tr" />
          <div className="sp-glow sp-glow-bottom" />
        </div>

        {/* 2. Foreground glowing furnace embers along margins (z-index: 44) */}
        <div className="sp-foreground-embers" aria-hidden="true">
          {STEAMPUNK_EMBERS.map((em, idx) => (
            <span
              key={idx}
              className={`sp-ember ${em.bright ? 'bright' : 'copper'}`}
              style={{
                left: em.left,
                top: em.top,
                width: em.size,
                height: em.size,
                animationDelay: em.delay,
                animationDuration: em.dur,
              }}
            />
          ))}
        </div>

        {/* 3. Top illustrated Brass Pipe, Rivets, Mini Gears & Hanging Gaslamps (z-index: 55) */}
        <div className="sp-top-bar" aria-hidden="true">
          <svg
            viewBox="0 0 500 40"
            preserveAspectRatio="none"
            className="sp-top-bar-svg"
          >
            <defs>
              <linearGradient id="spBrassPipeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={pipeHighlight} />
                <stop offset="50%" stopColor={pipeMain} />
                <stop offset="100%" stopColor={pipeStroke} />
              </linearGradient>
              <radialGradient id="spGaslampHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffd76a" stopOpacity={isDark ? '0.82' : '0.52'} />
                <stop offset="55%" stopColor="#e58d2e" stopOpacity={isDark ? '0.3' : '0.16'} />
                <stop offset="100%" stopColor="#e58d2e" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Horizontal riveted brass pipe */}
            <rect x="0" y="2" width="500" height="7" fill="url(#spBrassPipeGrad)" stroke={pipeStroke} strokeWidth="1.4" />

            {/* Pipe joints / brass collars */}
            {[24, 102, 198, 302, 398, 476].map((x) => (
              <g key={x}>
                <rect x={x - 4} y="0.5" width="8" height="10" rx="1.8" fill={pipeHighlight} stroke={pipeStroke} strokeWidth="1.2" />
                <circle cx={x} cy="5.5" r="1.2" fill={pipeStroke} />
              </g>
            ))}

            {/* Small tucked brass gears hanging on the pipe */}
            {[102, 398].map((cx) => (
              <g key={cx} transform={`translate(${cx} 13)`}>
                <circle cx="0" cy="0" r="6.2" fill={gearCopper} stroke={pipeStroke} strokeWidth="1.3" strokeDasharray="2.5 1.8" />
                <circle cx="0" cy="0" r="3.4" fill={gearGold} stroke={pipeStroke} strokeWidth="1.1" />
                <circle cx="0" cy="0" r="1.2" fill={pipeStroke} />
              </g>
            ))}

            {/* Hanging warm Edison / gaslamp lanterns */}
            {STEAMPUNK_LAMPS.map((lamp, idx) => (
              <g
                key={idx}
                className="sp-lamp-group"
                style={{ animationDelay: lamp.delay, animationDuration: lamp.dur }}
              >
                <circle cx={lamp.cx} cy={lamp.cy + 7} r="16" fill="url(#spGaslampHalo)" />
                {/* Brass socket cap */}
                <path
                  d={`M ${lamp.cx - 4.5} ${lamp.cy - 4} H ${lamp.cx + 4.5} L ${lamp.cx + 3} ${lamp.cy + 1} H ${lamp.cx - 3} Z`}
                  fill={pipeHighlight}
                  stroke={pipeStroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                {/* Glass Edison bulb */}
                <ellipse
                  cx={lamp.cx}
                  cy={lamp.cy + 6}
                  rx="4.2"
                  ry="5.4"
                  fill={bulbCore}
                  stroke={pipeStroke}
                  strokeWidth="1.2"
                />
                {/* Glowing brass filament inside bulb */}
                <path
                  d={`M ${lamp.cx - 1.5} ${lamp.cy + 5} Q ${lamp.cx} ${lamp.cy + 9} ${lamp.cx + 1.5} ${lamp.cy + 5}`}
                  stroke="#d97706"
                  strokeWidth="1.1"
                  fill="none"
                />
              </g>
            ))}
          </svg>
        </div>

        {/* 4. Bottom-corner Illustrated Steampunk Props Shelf perched above bottom nav (z-index: 46) */}
        {!hideCornerProps && (
          <div className="theme-corner-shelf" aria-hidden="true">
            {/* Bottom-Left: Counter-Rotating Interlocking Brass Clockwork Gears + Pressure Gauge */}
            <svg
              className="theme-prop theme-prop-left"
              width="66"
              height="62"
              viewBox="0 0 72 68"
              fill="none"
            >
              {/* Large spinning gold gear */}
              <g className="sp-spin-cw-28">
                <circle cx="28" cy="40" r="18" stroke={gearGold} strokeWidth="6.5" strokeDasharray="5.8 4.4" />
                <circle cx="28" cy="40" r="13.5" fill={gearCenter} stroke={pipeStroke} strokeWidth="2.2" />
                <line x1="28" y1="27" x2="28" y2="53" stroke={gearGold} strokeWidth="2.8" />
                <line x1="15" y1="40" x2="41" y2="40" stroke={gearGold} strokeWidth="2.8" />
                <circle cx="28" cy="40" r="5" fill={pipeHighlight} stroke={pipeStroke} strokeWidth="2" />
              </g>

              {/* Meshing smaller counter-spinning copper gear */}
              <g className="sp-spin-ccw-50">
                <circle cx="50" cy="24" r="11" stroke={gearCopper} strokeWidth="5" strokeDasharray="4.4 3.6" />
                <circle cx="50" cy="24" r="7.5" fill={gearCenter} stroke={pipeStroke} strokeWidth="1.8" />
                <line x1="44" y1="18" x2="56" y2="30" stroke={gearCopper} strokeWidth="2.2" />
                <line x1="56" y1="18" x2="44" y2="30" stroke={gearCopper} strokeWidth="2.2" />
                <circle cx="50" cy="24" r="3" fill={pipeHighlight} stroke={pipeStroke} strokeWidth="1.6" />
              </g>

              {/* Mini pressure gauge dial perched bottom-right of gears */}
              <circle cx="53" cy="49" r="10.5" fill="#fbf0d5" stroke={pipeMain} strokeWidth="3" />
              <circle cx="53" cy="49" r="10.5" fill="none" stroke={pipeStroke} strokeWidth="1.2" />
              <path d="M47 47 A7 7 0 0 1 59 47" stroke="#c2412d" strokeWidth="1.6" fill="none" />
              <line x1="53" y1="49" x2="58.5" y2="44.5" stroke="#3a2010" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="53" cy="49" r="1.8" fill={pipeMain} />
            </svg>

            {/* Bottom-Right: Glowing Brass Gas Lantern + Steaming Copper Chimney */}
            <svg
              className="theme-prop theme-prop-right"
              width="64"
              height="62"
              viewBox="0 0 70 68"
              fill="none"
            >
              <defs>
                <radialGradient id="spCornerLanternGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffe17d" stopOpacity={isDark ? '0.72' : '0.42'} />
                  <stop offset="55%" stopColor="#e58d2e" stopOpacity={isDark ? '0.24' : '0.12'} />
                  <stop offset="100%" stopColor="#e58d2e" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Warm lantern aura */}
              <circle cx="44" cy="37" r="24" fill="url(#spCornerLanternGlow)" className="sp-lantern-breathe" />

              {/* Rising steam puffs from mini copper exhaust pipe */}
              <circle cx="15" cy="18" r="4.2" fill="#f7eed8" opacity="0.6" className="sp-steam-puff" />
              <circle cx="21" cy="11" r="3.2" fill="#f7eed8" opacity="0.45" className="sp-steam-puff sp-steam-puff-2" />
              <rect x="11" y="27" width="9" height="33" rx="2.5" fill={gearCopper} stroke={pipeStroke} strokeWidth="2" />
              <rect x="9" y="25" width="13" height="5" rx="1.8" fill={pipeHighlight} stroke={pipeStroke} strokeWidth="1.8" />
              <line x1="11" y1="40" x2="20" y2="40" stroke={pipeHighlight} strokeWidth="2.2" />

              {/* Victorian Brass Gas Lantern */}
              <path d="M36 16 Q44 9 52 16" stroke={pipeStroke} strokeWidth="2.2" fill="none" strokeLinecap="round" />
              {/* Lantern roof */}
              <path d="M30 26 L44 16 L58 26 Z" fill={pipeMain} stroke={pipeStroke} strokeWidth="2.1" strokeLinejoin="round" />
              {/* Glowing glass chamber */}
              <path d="M33 26 H55 L52 51 H36 Z" fill={bulbCore} stroke={pipeStroke} strokeWidth="2.2" strokeLinejoin="round" />
              {/* Inner glowing flame & brass bars */}
              <path d="M44 33 C47.5 38 47.5 43.5 44 46 C40.5 43.5 40.5 38 44 33 Z" fill="#f59e0b" />
              <line x1="44" y1="26" x2="44" y2="51" stroke={pipeStroke} strokeWidth="1.4" opacity="0.55" />
              {/* Base */}
              <rect x="32" y="51" width="24" height="8" rx="3" fill={pipeMain} stroke={pipeStroke} strokeWidth="2.1" />
              <circle cx="37" cy="55" r="1.1" fill={pipeHighlight} />
              <circle cx="44" cy="55" r="1.1" fill={pipeHighlight} />
              <circle cx="51" cy="55" r="1.1" fill={pipeHighlight} />
            </svg>
          </div>
        )}
      </>
    );
  }

  // =========================================================================
  // CYBERPUNK DECORATIONS (Neon Circuit HUD Trim, Corner Brackets, Hologram Props & Sparks)
  // =========================================================================
  const neonCyan = isDark ? '#22d3ee' : '#0891b2';
  const neonPink = isDark ? '#ec4899' : '#db2777';
  const neonYellow = isDark ? '#facc15' : '#d97706';
  const hudBody = isDark ? '#0d1530' : '#e6f5ff';
  const hudDark = isDark ? '#060a18' : '#0f172a';

  return (
    <>
      {/* 1. Deep neon glow backdrop behind page (z-index: 0) */}
      <div className={`cp-ambient-bg ${isDark ? 'dark' : 'light'}`} aria-hidden="true">
        <div className="cp-glow cp-glow-cyan" />
        <div className="cp-glow cp-glow-pink" />
        <div className="cp-scanlines" />
      </div>

      {/* 2. Foreground glowing cyber sparks along edges (z-index: 44) */}
      <div className="cp-foreground-sparks" aria-hidden="true">
        {CYBER_SPARKS.map((sp, idx) => (
          <span
            key={idx}
            className="cp-spark"
            style={{
              left: sp.left,
              top: sp.top,
              width: sp.size,
              height: sp.size,
              backgroundColor: sp.color,
              boxShadow: `0 0 10px 2px ${sp.color}`,
              animationDelay: sp.delay,
              animationDuration: sp.dur,
            }}
          />
        ))}
      </div>

      {/* 3. Glowing HUD Corner Brackets in foreground (z-index: 45) */}
      {!hideCornerProps && (
        <div className="cp-hud-frame" aria-hidden="true">
          <span className="cp-hud-corner tl" />
          <span className="cp-hud-corner tr" />
          <span className="cp-hud-corner bl" />
          <span className="cp-hud-corner br" />
        </div>
      )}

      {/* 4. Top Illustrated Cyber-HUD Neon Circuit Bar (z-index: 55) */}
      <div className="cp-top-bar" aria-hidden="true">
        <svg
          viewBox="0 0 500 32"
          preserveAspectRatio="none"
          className="cp-top-bar-svg"
        >
          <defs>
            <linearGradient id="cpTopNeonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={neonCyan} />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor={neonPink} />
            </linearGradient>
          </defs>

          {/* Main full-width neon energy bar */}
          <rect x="0" y="0" width="500" height="4.5" fill="url(#cpTopNeonGrad)" />

          {/* Chamfered HUD circuit rail with drop-notches */}
          <path
            d="M 0 10 H 95 L 106 18 H 176 L 185 10 H 315 L 324 18 H 394 L 405 10 H 500"
            fill="none"
            stroke="url(#cpTopNeonGrad)"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Glowing circuit nodes & cyber chevrons */}
          <circle cx="95" cy="10" r="2.8" fill={neonCyan} className="cp-node-blink" />
          <circle cx="141" cy="18" r="2.6" fill={neonYellow} className="cp-node-blink cp-blink-2" />
          <circle cx="250" cy="10" r="3" fill="#a855f7" className="cp-node-blink" />
          <circle cx="359" cy="18" r="2.6" fill={neonCyan} className="cp-node-blink cp-blink-3" />
          <circle cx="405" cy="10" r="2.8" fill={neonPink} className="cp-node-blink cp-blink-2" />

          {/* Tiny decorative cyber status ticks */}
          <rect x="220" y="13.5" width="16" height="2.4" rx="1" fill={neonCyan} opacity="0.85" />
          <rect x="242" y="13.5" width="16" height="2.4" rx="1" fill={neonPink} opacity="0.85" />
          <rect x="264" y="13.5" width="16" height="2.4" rx="1" fill={neonYellow} opacity="0.85" />
        </svg>
      </div>

      {/* 5. Bottom-corner Illustrated Cyberpunk Neon Props Shelf perched above bottom nav (z-index: 46) */}
      {!hideCornerProps && (
        <div className="theme-corner-shelf" aria-hidden="true">
          {/* Bottom-Left: Mini Night-City Neon Skyline + Hologram Ring */}
          <svg
            className="theme-prop theme-prop-left"
            width="64"
            height="60"
            viewBox="0 0 68 64"
            fill="none"
          >
            {/* Glowing holographic radar ring behind towers */}
            <circle cx="34" cy="30" r="21" stroke={neonCyan} strokeWidth="1.6" strokeDasharray="7 4" opacity="0.65" className="cp-holo-spin" />
            <circle cx="34" cy="30" r="14" stroke={neonPink} strokeWidth="1.4" opacity="0.55" />

            {/* Cyber skyscrapers */}
            <rect x="8" y="28" width="14" height="32" rx="2" fill={hudBody} stroke={neonCyan} strokeWidth="1.9" />
            <rect x="24" y="16" width="18" height="44" rx="2" fill={hudBody} stroke={neonPink} strokeWidth="2" />
            <line x1="33" y1="8" x2="33" y2="16" stroke={neonCyan} strokeWidth="2" strokeLinecap="round" />
            <circle cx="33" cy="7.5" r="2.2" fill={neonPink} className="cp-node-blink" />
            <rect x="44" y="34" width="15" height="26" rx="2" fill={hudBody} stroke={neonCyan} strokeWidth="1.9" />

            {/* Lit neon windows */}
            <rect x="11.5" y="33" width="7" height="2.2" rx="1" fill={neonCyan} />
            <rect x="11.5" y="39" width="7" height="2.2" rx="1" fill={neonYellow} />
            <rect x="11.5" y="45" width="7" height="2.2" rx="1" fill={neonCyan} />

            <rect x="28" y="22" width="10" height="2.5" rx="1" fill={neonPink} />
            <rect x="28" y="29" width="10" height="2.5" rx="1" fill={neonCyan} />
            <rect x="28" y="36" width="10" height="2.5" rx="1" fill={neonPink} />
            <rect x="28" y="43" width="10" height="2.5" rx="1" fill={neonYellow} />

            <rect x="48" y="39" width="7" height="2.2" rx="1" fill={neonPink} />
            <rect x="48" y="45" width="7" height="2.2" rx="1" fill={neonCyan} />
          </svg>

          {/* Bottom-Right: Glowing Neon Cyber-Cat Sign & Arcade Chip */}
          <svg
            className="theme-prop theme-prop-right"
            width="64"
            height="60"
            viewBox="0 0 68 64"
            fill="none"
          >
            {/* Outer chamfered neon sign frame */}
            <path
              d="M12 16 L20 8 H58 V46 L50 54 H12 Z"
              fill={hudBody}
              stroke={neonCyan}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path
              d="M16 20 L22 14 H53 V43 L47 49 H16 Z"
              fill="none"
              stroke={neonPink}
              strokeWidth="1.2"
              opacity="0.7"
            />
            {/* Glowing neon cyber cat emblem inside sign */}
            <path
              d="M24 30 L23 20 L31 25 H39 L47 20 L46 30 C46 38 41 43 35 43 C29 43 24 38 24 30 Z"
              fill={hudDark}
              stroke={neonPink}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Glowing cyan visor eyes */}
            <rect x="26.5" y="29" width="17" height="4.8" rx="2" fill={neonCyan} className="cp-node-blink" />
            <line x1="29" y1="31.4" x2="41" y2="31.4" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
            {/* Cute neon smile */}
            <path d="M32 37.5 Q35 40 38 37.5" stroke={neonYellow} strokeWidth="1.6" strokeLinecap="round" fill="none" />
            {/* Status LEDs at bottom */}
            <circle cx="20" cy="49" r="2" fill={neonCyan} className="cp-node-blink" />
            <circle cx="27" cy="49" r="2" fill={neonPink} className="cp-node-blink cp-blink-2" />
            <circle cx="34" cy="49" r="2" fill={neonYellow} className="cp-node-blink cp-blink-3" />
          </svg>
        </div>
      )}
    </>
  );
};
