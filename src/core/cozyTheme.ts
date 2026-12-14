export type DesignStyle = 'minimal' | 'cozy' | 'steampunk' | 'cyberpunk';

export const DESIGN_STYLE_STORAGE_KEY = 'spieleblock_design_style';
export const COZY_LIGHTS_STORAGE_KEY = 'spieleblock_cozy_lights';

const FONT_PRECONNECT_A = 'spieleblock-fonts-preconnect-a';
const FONT_PRECONNECT_B = 'spieleblock-fonts-preconnect-b';

const FONT_LINKS: Record<Exclude<DesignStyle, 'minimal'>, { id: string; href: string }> = {
  cozy: {
    id: 'spieleblock-cozy-fonts-v2',
    href: 'https://fonts.googleapis.com/css2?family=DynaPuff:wght@500;600;700&family=Mali:wght@500;600;700&display=swap',
  },
  steampunk: {
    id: 'spieleblock-steampunk-fonts-v1',
    href: 'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Crimson+Pro:wght@500;600;700&display=swap',
  },
  cyberpunk: {
    id: 'spieleblock-cyberpunk-fonts-v1',
    href: 'https://fonts.googleapis.com/css2?family=Orbitron:wght@600;700;800&family=Rajdhani:wght@500;600;700&display=swap',
  },
};

export function isValidDesignStyle(value: unknown): value is DesignStyle {
  return (
    value === 'minimal' ||
    value === 'cozy' ||
    value === 'steampunk' ||
    value === 'cyberpunk'
  );
}

/**
 * True for all themed/illustrated styles (Cozy, Steampunk, Cyberpunk).
 * Only Minimalistisch keeps simple color dots & clean system aesthetic.
 */
export function isIllustratedDesignStyle(style: DesignStyle): boolean {
  return style !== 'minimal';
}

export function getDesignStyleLabel(style: DesignStyle): string {
  switch (style) {
    case 'cozy':
      return 'Cozy';
    case 'steampunk':
      return 'Steampunk';
    case 'cyberpunk':
      return 'Cyberpunk';
    default:
      return 'Minimalistisch';
  }
}

export function loadSavedDesignStyle(): DesignStyle {
  if (typeof window === 'undefined') return 'minimal';
  const saved = localStorage.getItem(DESIGN_STYLE_STORAGE_KEY);
  return isValidDesignStyle(saved) ? saved : 'minimal';
}

export function loadSavedCozyLights(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(COZY_LIGHTS_STORAGE_KEY);
  return saved !== 'off';
}

function ensureFontPreconnect(): void {
  if (typeof document === 'undefined') return;
  if (!document.getElementById(FONT_PRECONNECT_A)) {
    const preA = document.createElement('link');
    preA.id = FONT_PRECONNECT_A;
    preA.rel = 'preconnect';
    preA.href = 'https://fonts.googleapis.com';
    document.head.appendChild(preA);
  }
  if (!document.getElementById(FONT_PRECONNECT_B)) {
    const preB = document.createElement('link');
    preB.id = FONT_PRECONNECT_B;
    preB.rel = 'preconnect';
    preB.href = 'https://fonts.gstatic.com';
    preB.crossOrigin = 'anonymous';
    document.head.appendChild(preB);
  }
}

export function ensureStyleFontsLoaded(style: DesignStyle): void {
  if (typeof document === 'undefined' || style === 'minimal') return;
  ensureFontPreconnect();
  const cfg = FONT_LINKS[style];
  if (!document.getElementById(cfg.id)) {
    const link = document.createElement('link');
    link.id = cfg.id;
    link.rel = 'stylesheet';
    link.href = cfg.href;
    document.head.appendChild(link);
  }
}

export function ensureCozyFontsLoaded(): void {
  ensureStyleFontsLoaded('cozy');
}

export function getThemeColorHex(
  style: DesignStyle,
  resolvedTheme: 'dark' | 'light'
): string {
  if (style === 'cozy') {
    return resolvedTheme === 'dark' ? '#1c141d' : '#d5f1f8';
  }
  if (style === 'steampunk') {
    return resolvedTheme === 'dark' ? '#18110c' : '#efe3cb';
  }
  if (style === 'cyberpunk') {
    return resolvedTheme === 'dark' ? '#070a18' : '#eaf5ff';
  }
  return resolvedTheme === 'dark' ? '#0f172a' : '#f8fafc';
}

export function applyDesignAttributes(
  style: DesignStyle,
  resolvedTheme: 'dark' | 'light',
  cozyLights: boolean
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', resolvedTheme);
  root.setAttribute('data-style', style);
  root.setAttribute('data-cozy-lights', cozyLights ? 'on' : 'off');

  if (style !== 'minimal') {
    ensureStyleFontsLoaded(style);
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', getThemeColorHex(style, resolvedTheme));
  }
}
