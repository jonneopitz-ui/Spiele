import type { DesignStyle } from '../cozyTheme';

export interface CardShellPalette {
  /** Outer card stock background */
  paperBg: string;
  /** Subtle inner inset panel fill */
  innerBg: string;
  /** Primary ink / text color on card face */
  ink: string;
  /** Muted secondary label ink */
  mutedInk: string;
  /** Main card border stroke */
  border: string;
  /** Decorative inner hairline stroke */
  ornament: string;
  /** Highlight / selection glow accent */
  accent: string;
  /** Card back primary surface */
  backBg: string;
  /** Card back secondary pattern / medallion fill */
  backAccent: string;
  /** Card back ink / emblem stroke */
  backInk: string;
  /** Corner radius in SVG coordinates (viewBox 120x172) */
  radius: number;
  /** Outer stroke width */
  borderWidth: number;
  /** Visual decoration style */
  ornamentStyle: 'minimal' | 'cozy' | 'steampunk' | 'hextech' | 'cyberpunk';
}

export function getCardShellPalette(
  designStyle: DesignStyle,
  resolvedTheme: 'dark' | 'light'
): CardShellPalette {
  const isDark = resolvedTheme === 'dark';

  if (designStyle === 'cozy') {
    if (isDark) {
      return {
        paperBg: '#32262f',
        innerBg: '#3d2e38',
        ink: '#fff6e8',
        mutedInk: '#d6c3b6',
        border: '#f3d8a8',
        ornament: '#c9a67d',
        accent: '#f7da7c',
        backBg: '#4a313c',
        backAccent: '#694452',
        backInk: '#fde6b6',
        radius: 14,
        borderWidth: 3,
        ornamentStyle: 'cozy',
      };
    }
    return {
      paperBg: '#fffaf0',
      innerBg: '#fdf3df',
      ink: '#4d2622',
      mutedInk: '#875c50',
      border: '#582b27',
      ornament: '#d6b48a',
      accent: '#e07a5f',
      backBg: '#582b27',
      backAccent: '#7c4138',
      backInk: '#fff4dc',
      radius: 14,
      borderWidth: 3,
      ornamentStyle: 'cozy',
    };
  }

  if (designStyle === 'steampunk') {
    if (isDark) {
      // Werkstatt: poliertes Messing, dunkles Holz & warmes Pergament
      return {
        paperBg: '#2b1e15',
        innerBg: '#38271b',
        ink: '#faecd2',
        mutedInk: '#cfb58e',
        border: '#d99b43',
        ornament: '#9e6828',
        accent: '#f5be58',
        backBg: '#1f140d',
        backAccent: '#4b311d',
        backInk: '#e6ad4e',
        radius: 10,
        borderWidth: 2.8,
        ornamentStyle: 'steampunk',
      };
    }
    // Hextech (Light): Piltover Elfenbein, Gold & arkanes Blau
    return {
      paperBg: '#fcf9f0',
      innerBg: '#f2ecdb',
      ink: '#1d2b44',
      mutedInk: '#5c6c84',
      border: '#c59b3e',
      ornament: '#38bdf8',
      accent: '#0284c7',
      backBg: '#182742',
      backAccent: '#253c63',
      backInk: '#e6be63',
      radius: 9,
      borderWidth: 2.6,
      ornamentStyle: 'hextech',
    };
  }

  if (designStyle === 'cyberpunk') {
    if (isDark) {
      // Night-City Neon HUD
      return {
        paperBg: '#0c132b',
        innerBg: '#121d3d',
        ink: '#f0f9ff',
        mutedInk: '#93c5fd',
        border: '#22d3ee',
        ornament: '#ec4899',
        accent: '#facc15',
        backBg: '#070b1a',
        backAccent: '#1b1138',
        backInk: '#22d3ee',
        radius: 7,
        borderWidth: 2.4,
        ornamentStyle: 'cyberpunk',
      };
    }
    // Daylight-HUD
    return {
      paperBg: '#f2faff',
      innerBg: '#e2f4ff',
      ink: '#0f172a',
      mutedInk: '#475569',
      border: '#0891b2',
      ornament: '#db2777',
      accent: '#0284c7',
      backBg: '#0f172a',
      backAccent: '#164e63',
      backInk: '#38bdf8',
      radius: 7,
      borderWidth: 2.4,
      ornamentStyle: 'cyberpunk',
    };
  }

  // Minimalist (default)
  if (isDark) {
    return {
      paperBg: '#162033',
      innerBg: '#1e2c45',
      ink: '#f8fafc',
      mutedInk: '#94a3b8',
      border: '#475569',
      ornament: '#334155',
      accent: '#38bdf8',
      backBg: '#0f172a',
      backAccent: '#1e293b',
      backInk: '#94a3b8',
      radius: 11,
      borderWidth: 2.2,
      ornamentStyle: 'minimal',
    };
  }

  return {
    paperBg: '#ffffff',
    innerBg: '#f8fafc',
    ink: '#0f172a',
    mutedInk: '#64748b',
    border: '#cbd5e1',
    ornament: '#e2e8f0',
    accent: '#0284c7',
    backBg: '#1e293b',
    backAccent: '#334155',
    backInk: '#e2e8f0',
    radius: 11,
    borderWidth: 2.2,
    ornamentStyle: 'minimal',
  };
}
