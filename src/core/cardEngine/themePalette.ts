import type { DesignStyle } from '../cozyTheme';

export interface CardShellPalette {
  /** Card stock background — stays authentic warm/light paper, gently dimmed in Dark mode */
  paperBg: string;
  /** Subtle inner inset panel fill */
  innerBg: string;
  /** Primary dark ink on card face */
  ink: string;
  /** Secondary muted label ink on card face */
  mutedInk: string;
  /** Theme-styled outer card frame stroke */
  border: string;
  /** Decorative theme corner / filigree accent */
  ornament: string;
  /** Selection / highlight glow accent */
  accent: string;
  /** Subtle paper texture stroke color */
  textureInk: string;
  /** Texture opacity (kept low so card readability stays 100% crisp) */
  textureOpacity: number;
  /** Card back primary surface */
  backBg: string;
  /** Card back inner medallion / frame fill */
  backAccent: string;
  /** Card back emblem ink */
  backInk: string;
  /** Corner radius in SVG coordinates (viewBox 120x172) */
  radius: number;
  /** Outer stroke width */
  borderWidth: number;
  /** Dimming wash overlay opacity in dark mode (0 in light mode) */
  darkDimOpacity: number;
  /** Visual frame decoration style */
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
        paperBg: '#dfd3be',
        innerBg: '#d6c7ae',
        ink: '#3f1e1a',
        mutedInk: '#6e493e',
        border: '#f0cfa0',
        ornament: '#9e6b54',
        accent: '#f7da7c',
        textureInk: '#6d4736',
        textureOpacity: 0.065,
        backBg: '#4a313c',
        backAccent: '#694452',
        backInk: '#fde6b6',
        radius: 14,
        borderWidth: 3.1,
        darkDimOpacity: 0.08,
        ornamentStyle: 'cozy',
      };
    }
    return {
      paperBg: '#fffaf0',
      innerBg: '#f9efdc',
      ink: '#47221e',
      mutedInk: '#7d5346',
      border: '#582b27',
      ornament: '#caa37b',
      accent: '#e07a5f',
      textureInk: '#8b5e3c',
      textureOpacity: 0.055,
      backBg: '#582b27',
      backAccent: '#7c4138',
      backInk: '#fff4dc',
      radius: 14,
      borderWidth: 3.1,
      darkDimOpacity: 0,
      ornamentStyle: 'cozy',
    };
  }

  if (designStyle === 'steampunk') {
    if (isDark) {
      // Werkstatt: warm dimmed parchment paper framed in polished brass & copper rivets
      return {
        paperBg: '#dad0ba',
        innerBg: '#cfc2a6',
        ink: '#2d1c10',
        mutedInk: '#634832',
        border: '#d99b43',
        ornament: '#9e6828',
        accent: '#f5be58',
        textureInk: '#5c3a1e',
        textureOpacity: 0.075,
        backBg: '#23160e',
        backAccent: '#4b311d',
        backInk: '#e6ad4e',
        radius: 10,
        borderWidth: 3,
        darkDimOpacity: 0.09,
        ornamentStyle: 'steampunk',
      };
    }
    // Hextech (Light): Piltover ivory stock framed in gold & arcane cyan chevrons
    return {
      paperBg: '#fcf9f0',
      innerBg: '#f2ebda',
      ink: '#1a2840',
      mutedInk: '#52637d',
      border: '#c59b3e',
      ornament: '#0ea5e9',
      accent: '#0284c7',
      textureInk: '#3b4e6b',
      textureOpacity: 0.05,
      backBg: '#162540',
      backAccent: '#22385e',
      backInk: '#e6be63',
      radius: 9,
      borderWidth: 2.8,
      darkDimOpacity: 0,
      ornamentStyle: 'hextech',
    };
  }

  if (designStyle === 'cyberpunk') {
    if (isDark) {
      // Night-City: subtly dimmed cool-ivory stock inside crisp Cyan/Magenta HUD frame
      return {
        paperBg: '#d8dee9',
        innerBg: '#ccd4e2',
        ink: '#0f172a',
        mutedInk: '#3d4c63',
        border: '#22d3ee',
        ornament: '#ec4899',
        accent: '#facc15',
        textureInk: '#0e7490',
        textureOpacity: 0.06,
        backBg: '#070b1a',
        backAccent: '#1b1138',
        backInk: '#22d3ee',
        radius: 7,
        borderWidth: 2.6,
        darkDimOpacity: 0.08,
        ornamentStyle: 'cyberpunk',
      };
    }
    // Daylight-HUD: crisp light stock inside sharp Cyan/Pink telemetry frame
    return {
      paperBg: '#f5fbff',
      innerBg: '#e9f5fc',
      ink: '#0f172a',
      mutedInk: '#475569',
      border: '#0891b2',
      ornament: '#db2777',
      accent: '#0284c7',
      textureInk: '#0891b2',
      textureOpacity: 0.05,
      backBg: '#0f172a',
      backAccent: '#164e63',
      backInk: '#38bdf8',
      radius: 7,
      borderWidth: 2.6,
      darkDimOpacity: 0,
      ornamentStyle: 'cyberpunk',
    };
  }

  // Minimalist (default)
  if (isDark) {
    // Gently dimmed warm-neutral card stock — authentic & easy on the eyes at night
    return {
      paperBg: '#ddd8ce',
      innerBg: '#d3cdc0',
      ink: '#171d29',
      mutedInk: '#4c566a',
      border: '#64748b',
      ornament: '#94a3b8',
      accent: '#38bdf8',
      textureInk: '#334155',
      textureOpacity: 0.05,
      backBg: '#0f172a',
      backAccent: '#1e293b',
      backInk: '#cbd5e1',
      radius: 11,
      borderWidth: 2.4,
      darkDimOpacity: 0.07,
      ornamentStyle: 'minimal',
    };
  }

  return {
    paperBg: '#fffdf8',
    innerBg: '#f6f2e8',
    ink: '#141a24',
    mutedInk: '#5c6678',
    border: '#cbd5e1',
    ornament: '#94a3b8',
    accent: '#0284c7',
    textureInk: '#64748b',
    textureOpacity: 0.045,
    backBg: '#1e293b',
    backAccent: '#334155',
    backInk: '#e2e8f0',
    radius: 11,
    borderWidth: 2.4,
    darkDimOpacity: 0,
    ornamentStyle: 'minimal',
  };
}
