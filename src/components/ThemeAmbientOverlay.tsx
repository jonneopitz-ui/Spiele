import React from 'react';
import type { DesignStyle } from '../core/cozyTheme';
import { CozyLightsOverlay } from './CozyLightsOverlay';

interface ThemeAmbientOverlayProps {
  designStyle: DesignStyle;
  resolvedTheme: 'dark' | 'light';
  hideCornerProps?: boolean;
}

const STEAMPUNK_EMBERS = [
  { left: '9%', top: '34%', delay: '0s', dur: '6.5s', size: 4 },
  { left: '22%', top: '70%', delay: '1.8s', dur: '7.4s', size: 3.5 },
  { left: '78%', top: '28%', delay: '0.9s', dur: '6.2s', size: 4.5 },
  { left: '88%', top: '62%', delay: '2.6s', dur: '8.1s', size: 3.5 },
  { left: '48%', top: '82%', delay: '1.3s', dur: '7s', size: 4 },
];

const CYBER_SPARKS = [
  { left: '8%', top: '26%', delay: '0s', dur: '5.8s', color: '#22d3ee' },
  { left: '19%', top: '66%', delay: '1.5s', dur: '6.8s', color: '#ec4899' },
  { left: '81%', top: '32%', delay: '0.7s', dur: '5.5s', color: '#22d3ee' },
  { left: '91%', top: '68%', delay: '2.1s', dur: '7.1s', color: '#a855f7' },
  { left: '54%', top: '80%', delay: '1.1s', dur: '6.2s', color: '#facc15' },
];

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

  if (designStyle === 'steampunk') {
    const gearFill = isDark ? '#c6883a' : '#8a5223';
    const gearInner = isDark ? '#3a2416' : '#f3e5c8';
    const brassStroke = isDark ? '#f3c677' : '#5c3317';

    return (
      <div
        className={`steampunk-ambient-layer ${isDark ? 'dark' : 'light'}`}
        aria-hidden="true"
      >
        {/* Top brass pipe + warm gaslamp rail */}
        <div className="steampunk-top-rail">
          <span className="steampunk-rivet" />
          <span className="steampunk-lamp" />
          <span className="steampunk-rivet" />
          <span className="steampunk-lamp" />
          <span className="steampunk-rivet" />
          <span className="steampunk-lamp" />
          <span className="steampunk-rivet" />
        </div>

        {/* Floating warm furnace embers */}
        {STEAMPUNK_EMBERS.map((em, idx) => (
          <span
            key={idx}
            className="steampunk-ember"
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

        {/* Slowly turning corner brass clockwork gears */}
        {!hideCornerProps && (
          <>
            <svg
              className="steampunk-corner-gear left"
              viewBox="0 0 120 120"
              fill="none"
            >
              <g className="sp-gear-spin-cw">
                <circle
                  cx="60"
                  cy="60"
                  r="42"
                  stroke={gearFill}
                  strokeWidth="12"
                  strokeDasharray="11 11"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="33"
                  fill={gearInner}
                  stroke={brassStroke}
                  strokeWidth="3.2"
                />
                <line x1="60" y1="27" x2="60" y2="93" stroke={gearFill} strokeWidth="5" />
                <line x1="27" y1="60" x2="93" y2="60" stroke={gearFill} strokeWidth="5" />
                <circle cx="60" cy="60" r="10" fill={gearFill} stroke={brassStroke} strokeWidth="2.4" />
              </g>
            </svg>

            <svg
              className="steampunk-corner-gear right"
              viewBox="0 0 120 120"
              fill="none"
            >
              <g className="sp-gear-spin-ccw">
                <circle
                  cx="60"
                  cy="60"
                  r="38"
                  stroke={gearFill}
                  strokeWidth="11"
                  strokeDasharray="10 10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="29"
                  fill={gearInner}
                  stroke={brassStroke}
                  strokeWidth="3"
                />
                <line x1="39" y1="39" x2="81" y2="81" stroke={gearFill} strokeWidth="4.5" />
                <line x1="81" y1="39" x2="39" y2="81" stroke={gearFill} strokeWidth="4.5" />
                <circle cx="60" cy="60" r="9" fill={gearFill} stroke={brassStroke} strokeWidth="2.2" />
              </g>
            </svg>
          </>
        )}
      </div>
    );
  }

  // Cyberpunk ambient overlay
  return (
    <div
      className={`cyberpunk-ambient-layer ${isDark ? 'dark' : 'light'}`}
      aria-hidden="true"
    >
      <div className="cyberpunk-top-neon-bar" />
      <div className="cyberpunk-scanlines" />

      {CYBER_SPARKS.map((sp, idx) => (
        <span
          key={idx}
          className="cyberpunk-spark"
          style={{
            left: sp.left,
            top: sp.top,
            backgroundColor: sp.color,
            boxShadow: `0 0 10px ${sp.color}`,
            animationDelay: sp.delay,
            animationDuration: sp.dur,
          }}
        />
      ))}

      {!hideCornerProps && (
        <>
          <div className="cyberpunk-hud-corner tl" />
          <div className="cyberpunk-hud-corner tr" />
          <div className="cyberpunk-hud-corner bl" />
          <div className="cyberpunk-hud-corner br" />
        </>
      )}
    </div>
  );
};
