import React from 'react';
import type { DesignStyle } from '../core/cozyTheme';
import type { NavTab } from './Layout';

interface ThemeNavIconProps {
  tab: NavTab;
  designStyle: DesignStyle;
  resolvedTheme: 'dark' | 'light';
  active: boolean;
  /** Monotonic counter incremented on each tap to trigger a seamless 360-deg one-shot burst */
  burstKey?: number;
}

export const ThemeNavIcon: React.FC<ThemeNavIconProps> = ({
  tab,
  designStyle,
  resolvedTheme,
  active,
  burstKey = 0,
}) => {
  const isDark = resolvedTheme === 'dark';

  // ==================== STEAMPUNK (Dark: Messing-Werkstatt / Light: Hextech Piltover) ====================
  if (designStyle === 'steampunk') {
    const brass = isDark ? '#e6ad4e' : '#b88628';
    const brassSoft = isDark ? '#a8702e' : '#d6b05c';
    const core = isDark ? '#fef08a' : '#0ea5e9';
    const coreGlow = isDark ? '#f59e0b' : '#38bdf8';
    const stroke = active ? brass : 'currentColor';
    const innerFill = isDark ? '#2a1a10' : '#fcfaf4';

    if (tab === 'home') {
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke={stroke} strokeWidth="1.9" fill={active ? innerFill : 'none'} />
          <circle cx="12" cy="12" r="6.5" stroke={brassSoft} strokeWidth="1" strokeDasharray="2 2" opacity="0.8" />
          <g key={burstKey} className={burstKey > 0 ? 'sp-compass-needle-twitch' : undefined}>
            <polygon points="12,5.5 14.3,12 12,13.2 9.7,12" fill={active ? coreGlow : stroke} />
            <polygon points="12,18.5 14.3,12 12,10.8 9.7,12" fill={brassSoft} opacity="0.85" />
          </g>
          <circle cx="12" cy="12" r="1.5" fill={active ? core : stroke} />
        </svg>
      );
    }

    if (tab === 'matches') {
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
          <path d="M9.5 3 H14.5 M12 3 V5.5" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="13.5" r="7.5" stroke={stroke} strokeWidth="1.9" fill={active ? innerFill : 'none'} />
          <path d="M12 9.5 V13.5 L15 15.2" stroke={active ? coreGlow : stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="13.5" r="1.3" fill={active ? core : stroke} />
        </svg>
      );
    }

    if (tab === 'players') {
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
          <path d="M6.5 16 L7.5 6.5 C7.6 5.6 16.4 5.6 16.5 6.5 L17.5 16" stroke={stroke} strokeWidth="1.9" strokeLinejoin="round" fill={active ? innerFill : 'none'} />
          <path d="M3.5 16.5 H20.5" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="9.8" cy="13" r="2.1" stroke={active ? coreGlow : stroke} strokeWidth="1.5" fill={active ? core : 'none'} fillOpacity={active ? 0.32 : 0} />
          <circle cx="14.2" cy="13" r="2.1" stroke={active ? coreGlow : stroke} strokeWidth="1.5" fill={active ? core : 'none'} fillOpacity={active ? 0.32 : 0} />
        </svg>
      );
    }

    if (tab === 'stats') {
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
          <circle cx="12" cy="12.5" r="8.2" stroke={stroke} strokeWidth="1.9" fill={active ? innerFill : 'none'} />
          <path d="M7.2 14.5 A5.4 5.4 0 0 1 16.8 14.5" stroke={active ? coreGlow : brassSoft} strokeWidth="1.7" strokeLinecap="round" />
          <line x1="12" y1="13" x2="15.8" y2="9.2" stroke={active ? core : stroke} strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="13" r="1.6" fill={stroke} />
          <path d="M9.5 21 H14.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }

    // Settings: Outer <g> spins at constant speed forever; inner <g> runs seamless 0->360 deg burst on tap!
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
        <g className="sp-nav-gear">
          <g key={burstKey} className={burstKey > 0 ? 'sp-nav-gear-burst' : undefined}>
            <circle cx="12" cy="12" r="7.4" stroke={stroke} strokeWidth="3.2" strokeDasharray="2.8 2.35" />
            <circle cx="12" cy="12" r="5.2" fill={innerFill} stroke={stroke} strokeWidth="1.7" />
            {!isDark ? (
              <polygon points="12,8.4 14.8,12 12,15.6 9.2,12" fill={core} stroke="#0369a1" strokeWidth="0.9" />
            ) : (
              <circle cx="12" cy="12" r="2.2" fill={active ? core : stroke} />
            )}
          </g>
        </g>
      </svg>
    );
  }

  // ==================== CYBERPUNK (Dark: Night-City Noir / Light: Daylight-HUD Clean-Corp) ====================
  const primary = isDark ? '#22d3ee' : '#0891b2';
  const accent = isDark ? '#ec4899' : '#f43f5e';
  const stroke = active ? primary : 'currentColor';

  if (tab === 'home') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
        <polygon points="12,3 20.5,12 12,21 3.5,12" stroke={stroke} strokeWidth="1.9" strokeLinejoin="round" />
        <polygon points="12,7.5 16.5,12 12,16.5 7.5,12" fill={active ? accent : 'none'} fillOpacity={active ? 0.3 : 0} stroke={active ? accent : stroke} strokeWidth="1.4" />
        <circle cx="12" cy="12" r="1.4" fill={active ? primary : stroke} />
      </svg>
    );
  }

  if (tab === 'matches') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
        <path d="M5 6.5 L8 3.5 H19 V17.5 L16 20.5 H5 Z" stroke={stroke} strokeWidth="1.9" strokeLinejoin="round" />
        <line x1="8.5" y1="9" x2="15.5" y2="9" stroke={active ? accent : stroke} strokeWidth="1.8" strokeLinecap="round" />
        <line x1="8.5" y1="12.5" x2="15.5" y2="12.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        <line x1="8.5" y1="16" x2="12.5" y2="16" stroke={active ? primary : stroke} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (tab === 'players') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
        <path d="M5.5 11.5 C5.5 7 8.4 4.5 12 4.5 C15.6 4.5 18.5 7 18.5 11.5 L17.5 17.5 L12 20 L6.5 17.5 Z" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
        <rect x="7" y="9.5" width="10" height="4.2" rx="1.4" fill={active ? primary : 'none'} fillOpacity={active ? 0.35 : 0} stroke={active ? accent : stroke} strokeWidth="1.6" />
        <line x1="9" y1="11.6" x2="15" y2="11.6" stroke={active ? primary : stroke} strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (tab === 'stats') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
        <rect x="4" y="12" width="3.5" height="8" rx="1" fill={active ? primary : stroke} className={active ? 'cp-eq-bar eq-1' : undefined} />
        <rect x="10.2" y="6" width="3.5" height="14" rx="1" fill={active ? accent : stroke} className={active ? 'cp-eq-bar eq-2' : undefined} />
        <rect x="16.5" y="9" width="3.5" height="11" rx="1" fill={active ? primary : stroke} className={active ? 'cp-eq-bar eq-3' : undefined} />
      </svg>
    );
  }

  // Settings: Outer <g> breathes smoothly when active; inner <g> runs seamless 0->180 deg hex turn on tap!
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" overflow="visible" className="theme-nav-svg" aria-hidden="true">
      <g className={`cp-nav-hex ${active ? 'active' : ''}`}>
        <g key={burstKey} className={burstKey > 0 ? 'cp-nav-hex-burst' : undefined}>
          <polygon points="12,3 19.5,7.5 19.5,16.5 12,21 4.5,16.5 4.5,7.5" stroke={stroke} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="12,7.5 15.8,9.8 15.8,14.2 12,16.5 8.2,14.2 8.2,9.8" fill={active ? accent : 'none'} fillOpacity={active ? 0.38 : 0} stroke={active ? accent : stroke} strokeWidth="1.5" />
          <circle cx="12" cy="12" r="1.8" fill={active ? primary : stroke} />
        </g>
      </g>
    </svg>
  );
};

interface ThemeModeToggleIconProps {
  designStyle: DesignStyle;
  resolvedTheme: 'dark' | 'light';
}

export const ThemeModeToggleIcon: React.FC<ThemeModeToggleIconProps> = ({
  designStyle,
  resolvedTheme,
}) => {
  const isDark = resolvedTheme === 'dark';

  if (designStyle === 'steampunk') {
    if (isDark) {
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" overflow="visible" aria-hidden="true">
          <polygon points="12,2.5 18.5,12 12,21.5 5.5,12" fill="#38bdf8" fillOpacity="0.3" stroke="#38bdf8" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="12,6.5 15.2,12 12,17.5 8.8,12" fill="#7dd3fc" />
        </svg>
      );
    }
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" overflow="visible" aria-hidden="true">
        <path d="M7 9 L12 4.5 L17 9 Z" fill="#b88628" stroke="#5c3814" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M8.2 9 H15.8 L14.8 18 H9.2 Z" fill="#fef08a" stroke="#5c3814" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="7.5" y="18" width="9" height="2.6" rx="1.2" fill="#b88628" stroke="#5c3814" strokeWidth="1.4" />
      </svg>
    );
  }

  if (isDark) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" overflow="visible" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" stroke="#22d3ee" strokeWidth="1.8" fill="#22d3ee" fillOpacity="0.22" />
        <path d="M12 3 V5.5 M12 18.5 V21 M3 12 H5.5 M18.5 12 H21 M5.6 5.6 L7.4 7.4 M16.6 16.6 L18.4 18.4 M18.4 5.6 L16.6 7.4 M7.4 16.6 L5.6 18.4" stroke="#facc15" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" overflow="visible" aria-hidden="true">
      <path d="M19.5 14.5 A7.5 7.5 0 1 1 9.5 4.5 A6 6 0 0 0 19.5 14.5 Z" fill="#0891b2" fillOpacity="0.22" stroke="#0891b2" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="16.5" cy="7.5" r="1.4" fill="#f43f5e" />
    </svg>
  );
};
