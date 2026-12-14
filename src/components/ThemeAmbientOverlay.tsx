import React, { useState } from 'react';
import type { DesignStyle } from '../core/cozyTheme';
import { CozyLightsOverlay } from './CozyLightsOverlay';
import { ThemeVisitorsLayer } from './ThemeVisitorsLayer';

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

const CYBER_DARK_SPARKS = [
  { left: '4%', top: '15%', size: 7, delay: '0s', dur: '4.6s', color: '#22d3ee' },
  { left: '92%', top: '18%', size: 8, delay: '1.1s', dur: '5.3s', color: '#ec4899' },
  { left: '5%', top: '39%', size: 6, delay: '1.9s', dur: '4.9s', color: '#a855f7' },
  { left: '93%', top: '44%', size: 7, delay: '0.5s', dur: '5.5s', color: '#22d3ee' },
  { left: '3%', top: '63%', size: 7, delay: '1.4s', dur: '5.8s', color: '#ec4899' },
  { left: '91%', top: '67%', size: 6, delay: '0.3s', dur: '4.8s', color: '#facc15' },
  { left: '16%', top: '81%', size: 6, delay: '2.2s', dur: '5.4s', color: '#22d3ee' },
  { left: '84%', top: '80%', size: 7, delay: '0.8s', dur: '5.7s', color: '#ec4899' },
] as const;

const CYBER_LIGHT_SPARKS = [
  { left: '4%', top: '16%', size: 6, delay: '0s', dur: '5.0s', color: '#0891b2' },
  { left: '92%', top: '20%', size: 6, delay: '1.2s', dur: '5.6s', color: '#f43f5e' },
  { left: '5%', top: '45%', size: 5, delay: '2.0s', dur: '5.2s', color: '#0ea5e9' },
  { left: '93%', top: '52%', size: 6, delay: '0.6s', dur: '5.7s', color: '#f43f5e' },
  { left: '4%', top: '72%', size: 6, delay: '1.5s', dur: '6.0s', color: '#0891b2' },
  { left: '91%', top: '76%', size: 6, delay: '0.4s', dur: '5.1s', color: '#0ea5e9' },
] as const;

export const ThemeAmbientOverlay: React.FC<ThemeAmbientOverlayProps> = ({
  designStyle,
  resolvedTheme,
  hideCornerProps = false,
}) => {
  // Interactive corner Easter Egg burst states
  const [leftBurst, setLeftBurst] = useState(false);
  const [rightBurst, setRightBurst] = useState(false);

  const triggerLeftEasterEgg = () => {
    setLeftBurst(true);
    window.setTimeout(() => setLeftBurst(false), 1400);
  };

  const triggerRightEasterEgg = () => {
    setRightBurst(true);
    window.setTimeout(() => setRightBurst(false), 1400);
  };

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
  // STEAMPUNK DARK: MESSING-WERKSTATT
  // =========================================================================
  if (designStyle === 'steampunk' && isDark) {
    const pipeMain = '#b77732';
    const pipeHighlight = '#f2c774';
    const pipeStroke = '#3a2010';
    const gearGold = '#d99840';
    const gearCopper = '#b56332';
    const gearCenter = '#2a1a10';
    const bulbCore = '#fff1b5';

    return (
      <>
        <div className="sp-ambient-bg dark" aria-hidden="true">
          <div className="sp-glow sp-glow-tl" />
          <div className="sp-glow sp-glow-tr" />
          <div className="sp-glow sp-glow-bottom" />
        </div>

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

        <ThemeVisitorsLayer
          designStyle="steampunk"
          resolvedTheme="dark"
          paused={hideCornerProps}
        />

        {/* Top Brass Pipe, Rivets & Edison Gaslamps */}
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
                <stop offset="0%" stopColor="#ffd76a" stopOpacity="0.82" />
                <stop offset="55%" stopColor="#e58d2e" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#e58d2e" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect x="0" y="2" width="500" height="7" fill="url(#spBrassPipeGrad)" stroke={pipeStroke} strokeWidth="1.4" />

            {[24, 102, 198, 302, 398, 476].map((x) => (
              <g key={x}>
                <rect x={x - 4} y="0.5" width="8" height="10" rx="1.8" fill={pipeHighlight} stroke={pipeStroke} strokeWidth="1.2" />
                <circle cx={x} cy="5.5" r="1.2" fill={pipeStroke} />
              </g>
            ))}

            {[102, 398].map((cx) => (
              <g key={cx} transform={`translate(${cx} 13)`}>
                <circle cx="0" cy="0" r="6.2" fill={gearCopper} stroke={pipeStroke} strokeWidth="1.3" strokeDasharray="2.5 1.8" />
                <circle cx="0" cy="0" r="3.4" fill={gearGold} stroke={pipeStroke} strokeWidth="1.1" />
                <circle cx="0" cy="0" r="1.2" fill={pipeStroke} />
              </g>
            ))}

            {STEAMPUNK_LAMPS.map((lamp, idx) => (
              <g
                key={idx}
                className="sp-lamp-group"
                style={{ animationDelay: lamp.delay, animationDuration: lamp.dur }}
              >
                <circle cx={lamp.cx} cy={lamp.cy + 7} r="16" fill="url(#spGaslampHalo)" />
                <path
                  d={`M ${lamp.cx - 4.5} ${lamp.cy - 4} H ${lamp.cx + 4.5} L ${lamp.cx + 3} ${lamp.cy + 1} H ${lamp.cx - 3} Z`}
                  fill={pipeHighlight}
                  stroke={pipeStroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <ellipse
                  cx={lamp.cx}
                  cy={lamp.cy + 6}
                  rx="4.2"
                  ry="5.4"
                  fill={bulbCore}
                  stroke={pipeStroke}
                  strokeWidth="1.2"
                />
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

        {/* Clickable Bottom-Corner Steampunk Workshop Props */}
        {!hideCornerProps && (
          <div className="theme-corner-shelf">
            <button
              type="button"
              className={`theme-prop-btn theme-prop-left ${leftBurst ? 'egg-burst' : ''}`}
              onClick={triggerLeftEasterEgg}
              aria-label="Uhrwerk-Zahnräder antreiben"
              title="Tippen für Turbo-Dampf!"
            >
              <svg width="68" height="64" viewBox="0 0 74 68" fill="none">
                {leftBurst && (
                  <g className="egg-puff-burst">
                    <circle cx="28" cy="14" r="5" fill="#fff3d6" opacity="0.75" />
                    <circle cx="40" cy="9" r="3.5" fill="#fde047" opacity="0.85" />
                  </g>
                )}
                <g className={`sp-spin-cw-28 ${leftBurst ? 'turbo' : ''}`}>
                  <circle cx="28" cy="40" r="18" stroke={gearGold} strokeWidth="6.5" strokeDasharray="5.8 4.4" />
                  <circle cx="28" cy="40" r="13.5" fill={gearCenter} stroke={pipeStroke} strokeWidth="2.2" />
                  <line x1="28" y1="27" x2="28" y2="53" stroke={gearGold} strokeWidth="2.8" />
                  <line x1="15" y1="40" x2="41" y2="40" stroke={gearGold} strokeWidth="2.8" />
                  <circle cx="28" cy="40" r="5" fill={pipeHighlight} stroke={pipeStroke} strokeWidth="2" />
                </g>

                <g className={`sp-spin-ccw-50 ${leftBurst ? 'turbo' : ''}`}>
                  <circle cx="50" cy="24" r="11" stroke={gearCopper} strokeWidth="5" strokeDasharray="4.4 3.6" />
                  <circle cx="50" cy="24" r="7.5" fill={gearCenter} stroke={pipeStroke} strokeWidth="1.8" />
                  <line x1="44" y1="18" x2="56" y2="30" stroke={gearCopper} strokeWidth="2.2" />
                  <line x1="56" y1="18" x2="44" y2="30" stroke={gearCopper} strokeWidth="2.2" />
                  <circle cx="50" cy="24" r="3" fill={pipeHighlight} stroke={pipeStroke} strokeWidth="1.6" />
                </g>

                <circle cx="53" cy="49" r="10.5" fill="#fbf0d5" stroke={pipeMain} strokeWidth="3" />
                <circle cx="53" cy="49" r="10.5" fill="none" stroke={pipeStroke} strokeWidth="1.2" />
                <path d="M47 47 A7 7 0 0 1 59 47" stroke="#c2412d" strokeWidth="1.6" fill="none" />
                <line
                  x1="53"
                  y1="49"
                  x2={leftBurst ? '60' : '58.5'}
                  y2={leftBurst ? '47' : '44.5'}
                  stroke="#3a2010"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="53" cy="49" r="1.8" fill={pipeMain} />
              </svg>
            </button>

            <button
              type="button"
              className={`theme-prop-btn theme-prop-right ${rightBurst ? 'egg-burst' : ''}`}
              onClick={triggerRightEasterEgg}
              aria-label="Gaslaterne anfachen"
              title="Tippen für Dampfstoß!"
            >
              <svg width="66" height="64" viewBox="0 0 70 68" fill="none">
                <defs>
                  <radialGradient id="spCornerLanternGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffe17d" stopOpacity={rightBurst ? '0.96' : '0.72'} />
                    <stop offset="55%" stopColor="#e58d2e" stopOpacity={rightBurst ? '0.45' : '0.24'} />
                    <stop offset="100%" stopColor="#e58d2e" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <circle cx="44" cy="37" r={rightBurst ? '29' : '24'} fill="url(#spCornerLanternGlow)" className="sp-lantern-breathe" />

                <circle cx="15" cy="18" r={rightBurst ? '5.5' : '4.2'} fill="#f7eed8" opacity="0.68" className="sp-steam-puff" />
                <circle cx="21" cy="11" r={rightBurst ? '4.5' : '3.2'} fill="#f7eed8" opacity="0.52" className="sp-steam-puff sp-steam-puff-2" />
                {rightBurst && (
                  <circle cx="12" cy="8" r="4" fill="#fffaf0" opacity="0.85" className="egg-puff-burst" />
                )}

                <rect x="11" y="27" width="9" height="33" rx="2.5" fill={gearCopper} stroke={pipeStroke} strokeWidth="2" />
                <rect x="9" y="25" width="13" height="5" rx="1.8" fill={pipeHighlight} stroke={pipeStroke} strokeWidth="1.8" />
                <line x1="11" y1="40" x2="20" y2="40" stroke={pipeHighlight} strokeWidth="2.2" />

                <path d="M36 16 Q44 9 52 16" stroke={pipeStroke} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                <path d="M30 26 L44 16 L58 26 Z" fill={pipeMain} stroke={pipeStroke} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M33 26 H55 L52 51 H36 Z" fill={bulbCore} stroke={pipeStroke} strokeWidth="2.2" strokeLinejoin="round" />
                <path d={rightBurst ? 'M44 29 C49 36 49 44 44 47 C39 44 39 36 44 29 Z' : 'M44 33 C47.5 38 47.5 43.5 44 46 C40.5 43.5 40.5 38 44 33 Z'} fill="#f59e0b" />
                <line x1="44" y1="26" x2="44" y2="51" stroke={pipeStroke} strokeWidth="1.4" opacity="0.55" />
                <rect x="32" y="51" width="24" height="8" rx="3" fill={pipeMain} stroke={pipeStroke} strokeWidth="2.1" />
                <circle cx="37" cy="55" r="1.1" fill={pipeHighlight} />
                <circle cx="44" cy="55" r="1.1" fill={pipeHighlight} />
                <circle cx="51" cy="55" r="1.1" fill={pipeHighlight} />
              </svg>
            </button>
          </div>
        )}
      </>
    );
  }

  // =========================================================================
  // STEAMPUNK LIGHT: HEXTECH / PILTOVER (Ivory Marble, Art-Déco Gold & Arcane Cyan)
  // =========================================================================
  if (designStyle === 'steampunk' && !isDark) {
    const goldMain = '#c89b3c';
    const goldBright = '#f0d27a';
    const goldStroke = '#6b4d16';
    const hexBlue = '#0ea5e9';
    const hexBright = '#7dd3fc';

    return (
      <>
        <div className="sp-ambient-bg hextech" aria-hidden="true">
          <div className="hx-glow hx-glow-tl" />
          <div className="hx-glow hx-glow-tr" />
          <div className="hx-glow hx-glow-bottom" />
        </div>

        {/* Floating Hextech Arcane Blue & Gold Motes */}
        <div className="sp-foreground-embers" aria-hidden="true">
          {STEAMPUNK_EMBERS.map((em, idx) => (
            <span
              key={idx}
              className={`hx-mote ${em.bright ? 'cyan' : 'gold'}`}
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

        <ThemeVisitorsLayer
          designStyle="steampunk"
          resolvedTheme="light"
          paused={hideCornerProps}
        />

        {/* Top Piltover Gold Art-Déco Rail with Pulsing Blue Hextech Crystals */}
        <div className="sp-top-bar" aria-hidden="true">
          <svg
            viewBox="0 0 500 40"
            preserveAspectRatio="none"
            className="sp-top-bar-svg"
          >
            <defs>
              <linearGradient id="hxGoldRail" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#a47722" />
                <stop offset="50%" stopColor={goldBright} />
                <stop offset="100%" stopColor="#a47722" />
              </linearGradient>
              <radialGradient id="hxCrystalHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.68" />
                <stop offset="60%" stopColor="#0ea5e9" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Sleek double Art-Déco gold rail */}
            <rect x="0" y="1" width="500" height="4.5" fill="url(#hxGoldRail)" />
            <path
              d="M 0 8 H 88 L 104 15 H 196 L 212 8 H 288 L 304 15 H 396 L 412 8 H 500"
              fill="none"
              stroke={goldMain}
              strokeWidth="1.9"
            />

            {/* Five Piltover Hextech Crystals */}
            {STEAMPUNK_LAMPS.map((c, idx) => (
              <g
                key={idx}
                className="sp-lamp-group"
                style={{ animationDelay: c.delay, animationDuration: c.dur }}
              >
                <circle cx={c.cx} cy={c.cy + 5} r="14" fill="url(#hxCrystalHalo)" />
                {/* Gold diamond filigree frame */}
                <polygon
                  points={`${c.cx},${c.cy - 5} ${c.cx + 6.5},${c.cy + 5} ${c.cx},${c.cy + 15} ${c.cx - 6.5},${c.cy + 5}`}
                  fill="#fcfaf4"
                  stroke={goldMain}
                  strokeWidth="1.6"
                />
                {/* Glowing blue Hextech crystal core */}
                <polygon
                  points={`${c.cx},${c.cy - 1.5} ${c.cx + 3.8},${c.cy + 5} ${c.cx},${c.cy + 11.5} ${c.cx - 3.8},${c.cy + 5}`}
                  fill={hexBlue}
                  stroke="#0369a1"
                  strokeWidth="0.9"
                />
                <circle cx={c.cx - 0.8} cy={c.cy + 3.5} r="1.1" fill="#ffffff" />
              </g>
            ))}
          </svg>
        </div>

        {/* Clickable Bottom-Corner Hextech / Piltover Props */}
        {!hideCornerProps && (
          <div className="theme-corner-shelf">
            {/* Bottom-Left: Piltover Hextech Armillary Sphere / Astrolabe */}
            <button
              type="button"
              className={`theme-prop-btn theme-prop-left ${leftBurst ? 'egg-burst' : ''}`}
              onClick={triggerLeftEasterEgg}
              aria-label="Hextech-Astrolabium aktivieren"
              title="Tippen für Arkan-Impuls!"
            >
              <svg width="66" height="64" viewBox="0 0 70 68" fill="none">
                {leftBurst && (
                  <circle cx="34" cy="34" r="28" stroke="#38bdf8" strokeWidth="2.4" fill="none" className="egg-ping-ring" />
                )}
                {/* Gold Base Pedestal */}
                <path d="M22 58 H46 L42 52 H26 Z" fill={goldMain} stroke={goldStroke} strokeWidth="1.8" strokeLinejoin="round" />
                <rect x="31.5" y="47" width="5" height="6" fill={goldBright} stroke={goldStroke} strokeWidth="1.4" />
                {/* Outer Rotating Gold Rings */}
                <g className={`hx-spin-cw ${leftBurst ? 'turbo' : ''}`}>
                  <circle cx="34" cy="31" r="20" stroke={goldMain} strokeWidth="2.6" />
                  <circle cx="34" cy="31" r="20" stroke={goldBright} strokeWidth="1.4" strokeDasharray="6 6" />
                  <ellipse cx="34" cy="31" rx="20" ry="8" transform="rotate(-28 34 31)" stroke={goldMain} strokeWidth="1.8" />
                </g>
                <g className={`hx-spin-ccw ${leftBurst ? 'turbo' : ''}`}>
                  <ellipse cx="34" cy="31" rx="16" ry="7" transform="rotate(32 34 31)" stroke={hexBlue} strokeWidth="1.6" opacity="0.85" />
                </g>
                {/* Floating Blue Hextech Crystal Core */}
                <circle cx="34" cy="31" r={leftBurst ? '11' : '8.5'} fill="#38bdf8" opacity="0.35" />
                <polygon points="34,21 41,31 34,41 27,31" fill={hexBlue} stroke="#0369a1" strokeWidth="1.4" strokeLinejoin="round" />
                <polygon points="34,24.5 37.5,31 34,37.5 30.5,31" fill={hexBright} />
              </svg>
            </button>

            {/* Bottom-Right: Piltover Hextech Crystal Pylon */}
            <button
              type="button"
              className={`theme-prop-btn theme-prop-right ${rightBurst ? 'egg-burst' : ''}`}
              onClick={triggerRightEasterEgg}
              aria-label="Hextech-Kristallpylon laden"
              title="Tippen für Hextech-Entladung!"
            >
              <svg width="64" height="64" viewBox="0 0 68 68" fill="none">
                {rightBurst && (
                  <g className="egg-puff-burst">
                    <path d="M18 24 L26 28 L22 35" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                    <path d="M52 22 L44 27 L49 34" stroke="#0ea5e9" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                    <circle cx="34" cy="26" r="22" fill="#38bdf8" opacity="0.22" />
                  </g>
                )}
                {/* Arcane Aura */}
                <circle cx="34" cy="30" r="19" fill="#38bdf8" opacity="0.2" className="sp-lantern-breathe" />
                {/* Tall Floating Crystal */}
                <polygon points="34,8 45,27 39,46 29,46 23,27" fill={hexBlue} stroke="#0369a1" strokeWidth="1.8" strokeLinejoin="round" />
                <polygon points="34,12 40.5,27 36,42 32,42 27.5,27" fill={hexBright} opacity="0.88" />
                {/* Art-Déco Gold Claws & Pedestal */}
                <path d="M20 44 L26 28 M48 44 L42 28" stroke={goldMain} strokeWidth="2.4" strokeLinecap="round" />
                <path d="M19 46 H49 L52 59 H16 Z" fill="#fcfaf4" stroke={goldMain} strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M23 52 H45" stroke={hexBlue} strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="34" cy="52" r="2.2" fill={goldBright} stroke={goldStroke} strokeWidth="1" />
              </svg>
            </button>
          </div>
        )}
      </>
    );
  }

  // =========================================================================
  // CYBERPUNK DARK: NIGHT-CITY NOIR
  // =========================================================================
  if (designStyle === 'cyberpunk' && isDark) {
    const neonCyan = '#22d3ee';
    const neonPink = '#ec4899';
    const neonYellow = '#facc15';
    const hudBody = '#0d1530';
    const hudDark = '#060a18';

    return (
      <>
        <div className="cp-ambient-bg dark" aria-hidden="true">
          <div className="cp-glow cp-glow-cyan" />
          <div className="cp-glow cp-glow-pink" />
          <div className="cp-scanlines" />
        </div>

        <div className="cp-foreground-sparks" aria-hidden="true">
          {CYBER_DARK_SPARKS.map((sp, idx) => (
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

        <ThemeVisitorsLayer
          designStyle="cyberpunk"
          resolvedTheme="dark"
          paused={hideCornerProps}
        />

        {!hideCornerProps && (
          <div className="cp-hud-frame" aria-hidden="true">
            <span className="cp-hud-corner tl" />
            <span className="cp-hud-corner tr" />
            <span className="cp-hud-corner bl" />
            <span className="cp-hud-corner br" />
          </div>
        )}

        {/* Top Night-City Neon Circuit Bar + Travelling Data Packet */}
        <div className="cp-top-bar" aria-hidden="true">
          <span className="cp-data-packet" />
          <svg viewBox="0 0 500 32" preserveAspectRatio="none" className="cp-top-bar-svg">
            <defs>
              <linearGradient id="cpTopNeonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={neonCyan} />
                <stop offset="50%" stopColor="#a855f7" />
                <stop offset="100%" stopColor={neonPink} />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="500" height="4.5" fill="url(#cpTopNeonGrad)" />
            <path
              d="M 0 10 H 95 L 106 18 H 176 L 185 10 H 315 L 324 18 H 394 L 405 10 H 500"
              fill="none"
              stroke="url(#cpTopNeonGrad)"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="95" cy="10" r="2.8" fill={neonCyan} className="cp-node-blink" />
            <circle cx="141" cy="18" r="2.6" fill={neonYellow} className="cp-node-blink cp-blink-2" />
            <circle cx="250" cy="10" r="3" fill="#a855f7" className="cp-node-blink" />
            <circle cx="359" cy="18" r="2.6" fill={neonCyan} className="cp-node-blink cp-blink-3" />
            <circle cx="405" cy="10" r="2.8" fill={neonPink} className="cp-node-blink cp-blink-2" />
            <rect x="220" y="13.5" width="16" height="2.4" rx="1" fill={neonCyan} opacity="0.85" />
            <rect x="242" y="13.5" width="16" height="2.4" rx="1" fill={neonPink} opacity="0.85" />
            <rect x="264" y="13.5" width="16" height="2.4" rx="1" fill={neonYellow} opacity="0.85" />
          </svg>
        </div>

        {/* Clickable Bottom-Corner Night-City Props */}
        {!hideCornerProps && (
          <div className="theme-corner-shelf">
            <button
              type="button"
              className={`theme-prop-btn theme-prop-left ${leftBurst ? 'egg-burst' : ''}`}
              onClick={triggerLeftEasterEgg}
              aria-label="Radar-Ping auslösen"
              title="Tippen für Radar-Ping!"
            >
              <svg width="66" height="62" viewBox="0 0 68 64" fill="none">
                {leftBurst && (
                  <circle cx="34" cy="30" r="26" stroke={neonCyan} strokeWidth="2.4" fill="none" className="egg-ping-ring" />
                )}
                <circle cx="34" cy="30" r="21" stroke={neonCyan} strokeWidth="1.6" strokeDasharray="7 4" opacity="0.65" className={`cp-holo-spin ${leftBurst ? 'turbo' : ''}`} />
                <circle cx="34" cy="30" r="14" stroke={neonPink} strokeWidth="1.4" opacity="0.55" />
                <rect x="8" y="28" width="14" height="32" rx="2" fill={hudBody} stroke={neonCyan} strokeWidth="1.9" />
                <rect x="24" y="16" width="18" height="44" rx="2" fill={hudBody} stroke={neonPink} strokeWidth="2" />
                <line x1="33" y1="8" x2="33" y2="16" stroke={neonCyan} strokeWidth="2" strokeLinecap="round" />
                <circle cx="33" cy="7.5" r={leftBurst ? '3.5' : '2.2'} fill={leftBurst ? neonYellow : neonPink} className="cp-node-blink" />
                <rect x="44" y="34" width="15" height="26" rx="2" fill={hudBody} stroke={neonCyan} strokeWidth="1.9" />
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
            </button>

            <button
              type="button"
              className={`theme-prop-btn theme-prop-right ${rightBurst ? 'egg-burst' : ''}`}
              onClick={triggerRightEasterEgg}
              aria-label="Cyber-Katze zwinkern lassen"
              title="Tippen für Cyber-Zwinkern!"
            >
              <svg width="66" height="62" viewBox="0 0 68 64" fill="none">
                <path
                  d="M12 16 L20 8 H58 V46 L50 54 H12 Z"
                  fill={hudBody}
                  stroke={rightBurst ? neonYellow : neonCyan}
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 20 L22 14 H53 V43 L47 49 H16 Z"
                  fill="none"
                  stroke={rightBurst ? neonCyan : neonPink}
                  strokeWidth="1.2"
                  opacity="0.8"
                />
                <path
                  d="M24 30 L23 20 L31 25 H39 L47 20 L46 30 C46 38 41 43 35 43 C29 43 24 38 24 30 Z"
                  fill={hudDark}
                  stroke={rightBurst ? neonYellow : neonPink}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {rightBurst ? (
                  <>
                    <rect x="26.5" y="29" width="7.5" height="4.8" rx="2" fill={neonYellow} />
                    <path d="M37 31.5 Q40 29 43 31.5" stroke={neonCyan} strokeWidth="2.2" strokeLinecap="round" fill="none" />
                  </>
                ) : (
                  <>
                    <rect x="26.5" y="29" width="17" height="4.8" rx="2" fill={neonCyan} className="cp-node-blink" />
                    <line x1="29" y1="31.4" x2="41" y2="31.4" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
                  </>
                )}
                <path d="M32 37.5 Q35 40 38 37.5" stroke={rightBurst ? neonPink : neonYellow} strokeWidth="1.6" strokeLinecap="round" fill="none" />
                <circle cx="20" cy="49" r="2" fill={neonCyan} className="cp-node-blink" />
                <circle cx="27" cy="49" r="2" fill={neonPink} className="cp-node-blink cp-blink-2" />
                <circle cx="34" cy="49" r="2" fill={neonYellow} className="cp-node-blink cp-blink-3" />
              </svg>
            </button>
          </div>
        )}
      </>
    );
  }

  // =========================================================================
  // CYBERPUNK LIGHT: DAYLIGHT-HUD / CLEAN-CORP (Glacier White, Cyan & Signal Coral)
  // =========================================================================
  const corpCyan = '#0891b2';
  const corpCoral = '#f43f5e';
  const corpSlate = '#0f172a';

  return (
    <>
      <div className="cp-ambient-bg light" aria-hidden="true">
        <div className="cp-glow cp-glow-day-cyan" />
        <div className="cp-glow cp-glow-day-coral" />
        <div className="cp-scanlines" />
      </div>

      <div className="cp-foreground-sparks" aria-hidden="true">
        {CYBER_LIGHT_SPARKS.map((sp, idx) => (
          <span
            key={idx}
            className="cp-spark"
            style={{
              left: sp.left,
              top: sp.top,
              width: sp.size,
              height: sp.size,
              backgroundColor: sp.color,
              boxShadow: `0 0 8px 1px ${sp.color}`,
              animationDelay: sp.delay,
              animationDuration: sp.dur,
            }}
          />
        ))}
      </div>

      <ThemeVisitorsLayer
        designStyle="cyberpunk"
        resolvedTheme="light"
        paused={hideCornerProps}
      />

      {!hideCornerProps && (
        <div className="cp-hud-frame daylight" aria-hidden="true">
          <span className="cp-hud-corner tl" />
          <span className="cp-hud-corner tr" />
          <span className="cp-hud-corner bl" />
          <span className="cp-hud-corner br" />
        </div>
      )}

      {/* Top Clean-Corp Daylight Telemetry Rail + Sliding Cyan Scanner */}
      <div className="cp-top-bar daylight" aria-hidden="true">
        <span className="cp-data-packet daylight" />
        <svg viewBox="0 0 500 28" preserveAspectRatio="none" className="cp-top-bar-svg">
          <rect x="0" y="0" width="500" height="3.5" fill={corpCyan} />
          <rect x="350" y="0" width="90" height="3.5" fill={corpCoral} />
          {/* Precision ruler tick marks */}
          {[30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390, 420, 450, 470].map((x, idx) => (
            <line
              key={x}
              x1={x}
              y1="4"
              x2={x}
              y2={idx % 3 === 0 ? '11' : '8'}
              stroke={idx % 3 === 0 ? corpCoral : corpCyan}
              strokeWidth={idx % 3 === 0 ? '1.6' : '1.1'}
              opacity="0.72"
            />
          ))}
          <path d="M 140 12 H 215 L 224 18 H 276 L 285 12 H 360" fill="none" stroke={corpCyan} strokeWidth="1.5" opacity="0.75" />
          <rect x="234" y="12.5" width="32" height="3" rx="1" fill={corpCoral} className="cp-node-blink" />
        </svg>
      </div>

      {/* Clickable Bottom-Corner Clean-Corp Daylight Props */}
      {!hideCornerProps && (
        <div className="theme-corner-shelf">
          {/* Bottom-Left: Minimalist Glass Daylight Skyline + Floating Holo-Satellite */}
          <button
            type="button"
            className={`theme-prop-btn theme-prop-left ${leftBurst ? 'egg-burst' : ''}`}
            onClick={triggerLeftEasterEgg}
            aria-label="Holo-Satellit scannen lassen"
            title="Tippen für Holo-Scan!"
          >
            <svg width="66" height="62" viewBox="0 0 68 64" fill="none">
              {leftBurst && (
                <circle cx="34" cy="24" r="24" stroke={corpCyan} strokeWidth="2.2" fill="none" className="egg-ping-ring" />
              )}
              {/* Floating White/Cyan Holo-Satellite */}
              <g className={leftBurst ? 'cp-holo-spin turbo' : undefined}>
                <rect x="27" y="10" width="14" height="8" rx="2" fill="#ffffff" stroke={corpCyan} strokeWidth="1.7" />
                <line x1="16" y1="14" x2="27" y2="14" stroke={corpCoral} strokeWidth="2.2" strokeLinecap="round" />
                <line x1="41" y1="14" x2="52" y2="14" stroke={corpCoral} strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="34" cy="14" r="2" fill={corpCyan} />
              </g>
              {/* Clean White Glass Towers */}
              <polygon points="10,60 10,32 22,26 22,60" fill="#ffffff" stroke={corpCyan} strokeWidth="1.8" strokeLinejoin="round" />
              <polygon points="24,60 24,22 40,22 40,60" fill="#f0f9ff" stroke={corpSlate} strokeWidth="1.8" strokeLinejoin="round" />
              <polygon points="42,60 42,34 56,28 56,60" fill="#ffffff" stroke={corpCyan} strokeWidth="1.8" strokeLinejoin="round" />
              {/* Coral & Cyan Accent Strips */}
              <rect x="28" y="27" width="8" height="2.4" rx="1" fill={corpCoral} />
              <rect x="28" y="34" width="8" height="2.4" rx="1" fill={corpCyan} />
              <rect x="28" y="41" width="8" height="2.4" rx="1" fill={corpCyan} />
              <rect x="46" y="38" width="6" height="2.2" rx="1" fill={corpCoral} />
            </svg>
          </button>

          {/* Bottom-Right: Clean-Corp Cyber-Origami Crane / Holo-Cube */}
          <button
            type="button"
            className={`theme-prop-btn theme-prop-right ${rightBurst ? 'egg-burst' : ''}`}
            onClick={triggerRightEasterEgg}
            aria-label="Holo-Origami drehen"
            title="Tippen für Glitch-Spin!"
          >
            <svg width="64" height="62" viewBox="0 0 68 64" fill="none">
              <g className={rightBurst ? 'egg-origami-spin' : undefined}>
                {/* Pedestal base */}
                <polygon points="18,54 34,48 50,54 34,60" fill="#ffffff" stroke={corpCyan} strokeWidth="1.8" strokeLinejoin="round" />
                {/* Hovering Geometric Origami Crane */}
                <polygon points="34,12 52,28 34,34 16,28" fill="#ffffff" stroke={corpCyan} strokeWidth="1.9" strokeLinejoin="round" />
                <polygon points="34,12 44,24 34,34" fill="#e0f2fe" stroke={corpCyan} strokeWidth="1.3" strokeLinejoin="round" />
                <polygon points="16,28 8,18 26,24" fill={corpCoral} fillOpacity="0.85" stroke={corpSlate} strokeWidth="1.3" strokeLinejoin="round" />
                <polygon points="52,28 60,20 46,24" fill={corpCyan} fillOpacity="0.85" stroke={corpSlate} strokeWidth="1.3" strokeLinejoin="round" />
                <circle cx="34" cy="40" r="2.2" fill={corpCoral} className="cp-node-blink" />
              </g>
            </svg>
          </button>
        </div>
      )}
    </>
  );
};
