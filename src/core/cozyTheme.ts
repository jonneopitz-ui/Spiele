export type DesignStyle = 'minimal' | 'cozy';

export const DESIGN_STYLE_STORAGE_KEY = 'spieleblock_design_style';
export const COZY_LIGHTS_STORAGE_KEY = 'spieleblock_cozy_lights';

const COZY_FONT_LINK_ID = 'spieleblock-cozy-fonts-v2';
const COZY_FONT_PRECONNECT_A = 'spieleblock-fonts-preconnect-a';
const COZY_FONT_PRECONNECT_B = 'spieleblock-fonts-preconnect-b';
const COZY_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=DynaPuff:wght@500;600;700&family=Mali:wght@500;600;700&display=swap';

export function loadSavedDesignStyle(): DesignStyle {
  if (typeof window === 'undefined') return 'minimal';
  const saved = localStorage.getItem(DESIGN_STYLE_STORAGE_KEY);
  return saved === 'cozy' ? 'cozy' : 'minimal';
}

export function loadSavedCozyLights(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(COZY_LIGHTS_STORAGE_KEY);
  return saved !== 'off';
}

export function ensureCozyFontsLoaded(): void {
  if (typeof document === 'undefined') return;

  if (!document.getElementById(COZY_FONT_PRECONNECT_A)) {
    const preA = document.createElement('link');
    preA.id = COZY_FONT_PRECONNECT_A;
    preA.rel = 'preconnect';
    preA.href = 'https://fonts.googleapis.com';
    document.head.appendChild(preA);
  }

  if (!document.getElementById(COZY_FONT_PRECONNECT_B)) {
    const preB = document.createElement('link');
    preB.id = COZY_FONT_PRECONNECT_B;
    preB.rel = 'preconnect';
    preB.href = 'https://fonts.gstatic.com';
    preB.crossOrigin = 'anonymous';
    document.head.appendChild(preB);
  }

  if (!document.getElementById(COZY_FONT_LINK_ID)) {
    const link = document.createElement('link');
    link.id = COZY_FONT_LINK_ID;
    link.rel = 'stylesheet';
    link.href = COZY_FONT_HREF;
    document.head.appendChild(link);
  }
}

export function getThemeColorHex(
  style: DesignStyle,
  resolvedTheme: 'dark' | 'light'
): string {
  if (style === 'cozy') {
    return resolvedTheme === 'dark' ? '#1c141d' : '#d5f1f8';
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

  if (style === 'cozy') {
    ensureCozyFontsLoaded();
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', getThemeColorHex(style, resolvedTheme));
  }
}
