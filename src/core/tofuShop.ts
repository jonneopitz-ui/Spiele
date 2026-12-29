import type { Player } from './types';

export type TofuDesignId = 'steampunk' | 'cyberpunk';

export type AvatarFrameId =
  | 'gold'
  | 'moss'
  | 'rose'
  | 'steampunk_gear'
  | 'cyber_neon'
  | 'prism'
  | 'tofu_crown'
  | 'frog_hat';

export type NameColorId =
  | 'amber'
  | 'emerald'
  | 'berry'
  | 'lavender'
  | 'brass'
  | 'cyber_cyan'
  | 'cyber_pink'
  | 'rainbow';

export interface PlayerTofuCosmetics {
  /** Current Black Forest Tofu balance awarded by Admin */
  balance: number;
  /** Unlocked premium avatar IDs (e.g. einhorn, sp_eule, cp_katze) */
  unlockedAvatars?: string[];
  /** Unlocked avatar frame IDs */
  unlockedFrames?: AvatarFrameId[];
  /** Unlocked name color IDs */
  unlockedNameColors?: NameColorId[];
  /** Currently equipped avatar frame */
  activeFrame?: AvatarFrameId;
  /** Currently equipped name color */
  activeNameColor?: NameColorId;
  /** Optional salted hash of a 4-digit profile PIN protecting this player's Tofu balance */
  pinHash?: string;
}

export interface AvatarFrameDef {
  id: AvatarFrameId;
  label: string;
  description: string;
  cost: number;
  accent: string;
  badge?: string;
}

export interface NameColorDef {
  id: NameColorId;
  label: string;
  description: string;
  cost: number;
  swatch: string;
  badge?: string;
}

export interface TofuDesignDef {
  id: TofuDesignId;
  label: string;
  subtitle: string;
  description: string;
  cost: number;
  previewGradient: string;
  accent: string;
}

export const AVATAR_FRAMES: readonly AvatarFrameDef[] = [
  {
    id: 'gold',
    label: 'Sonnengold',
    description: 'Edler Doppelring in warmem Gold mit kleinen Funkeln.',
    cost: 1,
    accent: '#eab308',
  },
  {
    id: 'moss',
    label: 'Waldfarn',
    description: 'Cozy-Blätterkranz mit kleinen roten Waldbeeren.',
    cost: 1,
    accent: '#22c55e',
  },
  {
    id: 'rose',
    label: 'Kirschblüte',
    description: 'Zarter Pastell-Rahmen mit kleinen Blütenblättern.',
    cost: 1,
    accent: '#f472b6',
  },
  {
    id: 'steampunk_gear',
    label: 'Messing-Zahnrad',
    description: 'Uhrwerk-Ring aus poliertem Messing mit Kupfernieten.',
    cost: 2,
    accent: '#c27834',
    badge: 'Steampunk',
  },
  {
    id: 'cyber_neon',
    label: 'Neon-Halo',
    description: 'Leuchtender Cyan-Magenta-Cyberring mit HUD-Markern.',
    cost: 2,
    accent: '#06b6d4',
    badge: 'Cyberpunk',
  },
  {
    id: 'prism',
    label: 'Einhorn-Prisma',
    description: 'Schillernder Regenbogen-Rahmen mit Sternenstaub.',
    cost: 2,
    accent: '#a855f7',
    badge: 'Spezial',
  },
  {
    id: 'tofu_crown',
    label: 'Tofu-Kaiser:in',
    description: 'Goldener Ehrenrahmen mit kleiner Krone für echte Tofu-Legenden.',
    cost: 3,
    accent: '#f59e0b',
    badge: 'Legendär',
  },
  {
    id: 'frog_hat',
    label: 'Froschhut',
    description: 'Grüner Frosch-Anglerhut mit Äuglein & gesticktem Lächeln – perfekt auf dem Frosch!',
    cost: 2,
    accent: '#4ade80',
    badge: 'Spezial',
  },
];

export const AVATAR_FRAME_MAP = new Map<AvatarFrameId, AvatarFrameDef>(
  AVATAR_FRAMES.map((f) => [f.id, f])
);

export const NAME_COLORS: readonly NameColorDef[] = [
  {
    id: 'amber',
    label: 'Honiggold',
    description: 'Warmes, sattes Gold für deinen Namen.',
    cost: 1,
    swatch: '#d97706',
  },
  {
    id: 'emerald',
    label: 'Waldgrün',
    description: 'Frisches Schwarzwald-Smaragdgrün.',
    cost: 1,
    swatch: '#10b981',
  },
  {
    id: 'berry',
    label: 'Kirschrot',
    description: 'Kräftiges Beerenrot mit guter Lesbarkeit.',
    cost: 1,
    swatch: '#e11d48',
  },
  {
    id: 'lavender',
    label: 'Lavendel',
    description: 'Sanftes Violett für entspannte Runden.',
    cost: 1,
    swatch: '#8b5cf6',
  },
  {
    id: 'brass',
    label: 'Messing-Glanz',
    description: 'Metallischer Kupfer-Gold-Verlauf im Steampunk-Stil.',
    cost: 1,
    swatch: 'linear-gradient(90deg, #b45309, #eab308, #92400e)',
    badge: 'Steampunk',
  },
  {
    id: 'cyber_cyan',
    label: 'Neon-Cyan',
    description: 'Elektrisches Cyan-Blau mit leichtem Cyber-Schimmer.',
    cost: 1,
    swatch: 'linear-gradient(90deg, #06b6d4, #3b82f6)',
    badge: 'Cyberpunk',
  },
  {
    id: 'cyber_pink',
    label: 'Laser-Pink',
    description: 'Leuchtender Magenta-Violett-Verlauf.',
    cost: 1,
    swatch: 'linear-gradient(90deg, #ec4899, #a855f7)',
    badge: 'Cyberpunk',
  },
  {
    id: 'rainbow',
    label: 'Einhorn-Regenbogen',
    description: 'Schillernder Pastell-Regenbogen-Verlauf für deinen Namen.',
    cost: 2,
    swatch: 'linear-gradient(90deg, #ec4899, #f59e0b, #10b981, #3b82f6, #8b5cf6)',
    badge: 'Spezial',
  },
];

export const NAME_COLOR_MAP = new Map<NameColorId, NameColorDef>(
  NAME_COLORS.map((c) => [c.id, c])
);

export const TOFU_DESIGNS: readonly TofuDesignDef[] = [
  {
    id: 'steampunk',
    label: 'Steampunk-Design',
    subtitle: 'Messing, Zahnräder & warmes Gaslicht',
    description:
      'Verwandelt die gesamte App in eine viktorianische Uhrwerk-Werkstatt mit Messingrahmen, drehenden Zahnrädern, warmem Gaslicht & eigenen Spiel-Symbolen.',
    cost: 2,
    previewGradient: 'linear-gradient(135deg, #2b1d14 0%, #5c3a21 52%, #c98a3b 100%)',
    accent: '#d99b43',
  },
  {
    id: 'cyberpunk',
    label: 'Cyberpunk-Design',
    subtitle: 'Neon-Glow, Scanlines & Night-City-Vibe',
    description:
      'Taucht Spieleblock in tiefes Nachtblau mit leuchtendem Cyan- & Magenta-Neon, Scanlines, HUD-Karten & Cyber-Spiel-Symbolen.',
    cost: 3,
    previewGradient: 'linear-gradient(135deg, #090d1f 0%, #1c103b 52%, #e11d74 100%)',
    accent: '#06b6d4',
  },
];

const UNLOCKED_DESIGNS_STORAGE_KEY = 'spieleblock_unlocked_designs_v1';

export function isValidAvatarFrameId(value: unknown): value is AvatarFrameId {
  return typeof value === 'string' && AVATAR_FRAME_MAP.has(value as AvatarFrameId);
}

export function isValidNameColorId(value: unknown): value is NameColorId {
  return typeof value === 'string' && NAME_COLOR_MAP.has(value as NameColorId);
}

export function isValidTofuDesignId(value: unknown): value is TofuDesignId {
  return value === 'steampunk' || value === 'cyberpunk';
}

export function formatTofuAmount(amount: number): string {
  return `${amount} Black Forest Tofu`;
}

// ---- Player cosmetics helpers ----

export function getPlayerTofu(player: Player | undefined): PlayerTofuCosmetics {
  const raw = player?.tofu;
  return {
    balance: typeof raw?.balance === 'number' && Number.isFinite(raw.balance)
      ? Math.max(0, Math.floor(raw.balance))
      : 0,
    unlockedAvatars: Array.isArray(raw?.unlockedAvatars)
      ? raw.unlockedAvatars.filter((x): x is string => typeof x === 'string')
      : [],
    unlockedFrames: Array.isArray(raw?.unlockedFrames)
      ? raw.unlockedFrames.filter(isValidAvatarFrameId)
      : [],
    unlockedNameColors: Array.isArray(raw?.unlockedNameColors)
      ? raw.unlockedNameColors.filter(isValidNameColorId)
      : [],
    activeFrame: isValidAvatarFrameId(raw?.activeFrame) ? raw.activeFrame : undefined,
    activeNameColor: isValidNameColorId(raw?.activeNameColor)
      ? raw.activeNameColor
      : undefined,
    pinHash:
      typeof raw?.pinHash === 'string' && raw.pinHash.length > 0
        ? raw.pinHash
        : undefined,
  };
}

export function getPlayerTofuBalance(player: Player | undefined): number {
  return getPlayerTofu(player).balance;
}

export function isFrameUnlockedForPlayer(
  player: Player | undefined,
  frameId: AvatarFrameId
): boolean {
  return (getPlayerTofu(player).unlockedFrames ?? []).includes(frameId);
}

export function isNameColorUnlockedForPlayer(
  player: Player | undefined,
  colorId: NameColorId
): boolean {
  return (getPlayerTofu(player).unlockedNameColors ?? []).includes(colorId);
}

export function getPlayerActiveFrame(
  player: Player | undefined
): AvatarFrameId | undefined {
  const tofu = getPlayerTofu(player);
  if (!tofu.activeFrame) return undefined;
  return (tofu.unlockedFrames ?? []).includes(tofu.activeFrame)
    ? tofu.activeFrame
    : undefined;
}

export function getPlayerActiveNameColor(
  player: Player | undefined
): NameColorId | undefined {
  const tofu = getPlayerTofu(player);
  if (!tofu.activeNameColor) return undefined;
  return (tofu.unlockedNameColors ?? []).includes(tofu.activeNameColor)
    ? tofu.activeNameColor
    : undefined;
}

export function getNameColorSolidHex(
  colorId: NameColorId,
  resolvedTheme: 'dark' | 'light' = 'dark'
): string {
  const dark = resolvedTheme === 'dark';
  switch (colorId) {
    case 'amber':
      return dark ? '#fbbf24' : '#b45309';
    case 'emerald':
      return dark ? '#34d399' : '#047857';
    case 'berry':
      return dark ? '#fb7185' : '#be123c';
    case 'lavender':
      return dark ? '#c4b5fd' : '#6d28d9';
    case 'brass':
      return dark ? '#f59e0b' : '#b45309';
    case 'cyber_cyan':
      return dark ? '#22d3ee' : '#0284c7';
    case 'cyber_pink':
      return dark ? '#f472b6' : '#db2777';
    case 'rainbow':
      return dark ? '#f472b6' : '#db2777';
  }
}

export function getNameColorGradientStops(
  colorId: NameColorId,
  resolvedTheme: 'dark' | 'light' = 'dark'
): string[] | null {
  const dark = resolvedTheme === 'dark';
  switch (colorId) {
    case 'brass':
      return dark
        ? ['#f59e0b', '#fef08a', '#d97706']
        : ['#92400e', '#d97706', '#b45309'];
    case 'cyber_cyan':
      return dark ? ['#22d3ee', '#60a5fa'] : ['#0284c7', '#0891b2'];
    case 'cyber_pink':
      return dark ? ['#f472b6', '#c084fc'] : ['#db2777', '#7c3aed'];
    case 'rainbow':
      return dark
        ? ['#f472b6', '#fde047', '#4ade80', '#60a5fa', '#c084fc']
        : ['#db2777', '#d97706', '#059669', '#2563eb', '#7c3aed'];
    default:
      return null;
  }
}

/**
 * Returns the effective display color for a player across ALL screens & charts:
 * uses their equipped Black-Forest-Tofu name color if active, otherwise their assigned base color.
 */
export function getPlayerEffectiveColor(
  player: Player | undefined,
  fallbackColor = '#0ea5e9',
  resolvedTheme: 'dark' | 'light' = 'dark'
): string {
  const activeColorId = getPlayerActiveNameColor(player);
  if (activeColorId) {
    return getNameColorSolidHex(activeColorId, resolvedTheme);
  }
  return player?.color || fallbackColor;
}

/**
 * Returns a CSS background value (solid hex or gradient swatch) for player dots & swatches.
 */
export function getPlayerColorSwatch(
  player: Player | undefined,
  fallbackColor = '#0ea5e9',
  resolvedTheme: 'dark' | 'light' = 'dark'
): string {
  const activeColorId = getPlayerActiveNameColor(player);
  if (activeColorId) {
    const def = NAME_COLOR_MAP.get(activeColorId);
    if (def?.swatch.startsWith('linear-gradient')) {
      return def.swatch;
    }
    return getNameColorSolidHex(activeColorId, resolvedTheme);
  }
  return player?.color || fallbackColor;
}

/**
 * Normalized identity key for duplicate-color detection in charts.
 */
export function getPlayerColorKey(
  player: Player | undefined,
  fallbackColor = '#0ea5e9'
): string {
  const activeColorId = getPlayerActiveNameColor(player);
  if (activeColorId) return `tofu:${activeColorId}`;
  return `base:${(player?.color || fallbackColor).trim().toLowerCase()}`;
}

function withUpdatedTofu(
  player: Player,
  nextTofu: PlayerTofuCosmetics,
  extraPatch?: Partial<Player>
): Player {
  return {
    ...player,
    ...extraPatch,
    tofu: nextTofu,
    updatedAt: Date.now(),
  };
}

export function grantPlayerTofu(player: Player, delta: number): Player {
  const current = getPlayerTofu(player);
  const nextBalance = Math.max(0, current.balance + Math.trunc(delta));
  return withUpdatedTofu(player, { ...current, balance: nextBalance });
}

export function spendPlayerTofuForDeviceDesign(
  player: Player,
  cost: number
): Player {
  const current = getPlayerTofu(player);
  if (current.balance < cost) {
    throw new Error(`Nicht genug Black Forest Tofu (benötigt: ${cost}).`);
  }
  return withUpdatedTofu(player, {
    ...current,
    balance: current.balance - cost,
  });
}

export function purchasePlayerAvatar(
  player: Player,
  avatarId: string,
  cost: number
): Player {
  const current = getPlayerTofu(player);
  const unlocked = new Set(current.unlockedAvatars ?? []);
  if (unlocked.has(avatarId)) {
    return withUpdatedTofu(player, current, { cozyAvatar: avatarId });
  }
  if (current.balance < cost) {
    throw new Error(`Nicht genug Black Forest Tofu (benötigt: ${cost}).`);
  }
  unlocked.add(avatarId);
  return withUpdatedTofu(
    player,
    {
      ...current,
      balance: current.balance - cost,
      unlockedAvatars: Array.from(unlocked),
    },
    { cozyAvatar: avatarId }
  );
}

export function purchasePlayerFrame(
  player: Player,
  frameId: AvatarFrameId,
  cost: number
): Player {
  const current = getPlayerTofu(player);
  const unlocked = new Set(current.unlockedFrames ?? []);
  if (unlocked.has(frameId)) {
    return withUpdatedTofu(player, { ...current, activeFrame: frameId });
  }
  if (current.balance < cost) {
    throw new Error(`Nicht genug Black Forest Tofu (benötigt: ${cost}).`);
  }
  unlocked.add(frameId);
  return withUpdatedTofu(player, {
    ...current,
    balance: current.balance - cost,
    unlockedFrames: Array.from(unlocked),
    activeFrame: frameId,
  });
}

export function purchasePlayerNameColor(
  player: Player,
  colorId: NameColorId,
  cost: number
): Player {
  const current = getPlayerTofu(player);
  const unlocked = new Set(current.unlockedNameColors ?? []);
  if (unlocked.has(colorId)) {
    return withUpdatedTofu(player, { ...current, activeNameColor: colorId });
  }
  if (current.balance < cost) {
    throw new Error(`Nicht genug Black Forest Tofu (benötigt: ${cost}).`);
  }
  unlocked.add(colorId);
  return withUpdatedTofu(player, {
    ...current,
    balance: current.balance - cost,
    unlockedNameColors: Array.from(unlocked),
    activeNameColor: colorId,
  });
}

export function equipPlayerFrame(
  player: Player,
  frameId: AvatarFrameId | undefined
): Player {
  const current = getPlayerTofu(player);
  if (frameId && !(current.unlockedFrames ?? []).includes(frameId)) {
    return player;
  }
  const next: PlayerTofuCosmetics = { ...current };
  if (frameId) {
    next.activeFrame = frameId;
  } else {
    delete next.activeFrame;
  }
  return withUpdatedTofu(player, next);
}

export function equipPlayerNameColor(
  player: Player,
  colorId: NameColorId | undefined
): Player {
  const current = getPlayerTofu(player);
  if (colorId && !(current.unlockedNameColors ?? []).includes(colorId)) {
    return player;
  }
  const next: PlayerTofuCosmetics = { ...current };
  if (colorId) {
    next.activeNameColor = colorId;
  } else {
    delete next.activeNameColor;
  }
  return withUpdatedTofu(player, next);
}

/**
 * Admin direct unlock / revoke helper (no Tofu balance deducted).
 */
export function adminSetPlayerItemUnlocked(
  player: Player,
  kind: 'avatar' | 'frame' | 'nameColor',
  itemId: string,
  unlock: boolean
): Player {
  const current = getPlayerTofu(player);
  if (kind === 'avatar') {
    const set = new Set(current.unlockedAvatars ?? []);
    if (unlock) {
      set.add(itemId);
    } else {
      set.delete(itemId);
    }
    const clearActiveAvatar = !unlock && player.cozyAvatar === itemId;
    const nextPlayer = withUpdatedTofu(player, {
      ...current,
      unlockedAvatars: Array.from(set),
    });
    if (clearActiveAvatar) {
      delete nextPlayer.cozyAvatar;
    } else if (unlock) {
      nextPlayer.cozyAvatar = itemId;
    }
    return nextPlayer;
  }

  if (kind === 'frame' && isValidAvatarFrameId(itemId)) {
    const set = new Set(current.unlockedFrames ?? []);
    if (unlock) {
      set.add(itemId);
    } else {
      set.delete(itemId);
    }
    const next: PlayerTofuCosmetics = {
      ...current,
      unlockedFrames: Array.from(set),
      activeFrame: unlock
        ? itemId
        : current.activeFrame === itemId
        ? undefined
        : current.activeFrame,
    };
    if (!next.activeFrame) delete next.activeFrame;
    return withUpdatedTofu(player, next);
  }

  if (kind === 'nameColor' && isValidNameColorId(itemId)) {
    const set = new Set(current.unlockedNameColors ?? []);
    if (unlock) {
      set.add(itemId);
    } else {
      set.delete(itemId);
    }
    const next: PlayerTofuCosmetics = {
      ...current,
      unlockedNameColors: Array.from(set),
      activeNameColor: unlock
        ? itemId
        : current.activeNameColor === itemId
        ? undefined
        : current.activeNameColor,
    };
    if (!next.activeNameColor) delete next.activeNameColor;
    return withUpdatedTofu(player, next);
  }

  return player;
}

// ---- Device-level unlocked designs (Steampunk / Cyberpunk) ----

export function loadUnlockedDesigns(): TofuDesignId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(UNLOCKED_DESIGNS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter(isValidTofuDesignId)));
  } catch {
    return [];
  }
}

export function saveUnlockedDesigns(designs: TofuDesignId[]): TofuDesignId[] {
  const unique = Array.from(new Set(designs.filter(isValidTofuDesignId)));
  if (typeof window !== 'undefined') {
    localStorage.setItem(UNLOCKED_DESIGNS_STORAGE_KEY, JSON.stringify(unique));
  }
  return unique;
}

export function mergeUnlockedDesigns(
  remoteDesigns: TofuDesignId[]
): TofuDesignId[] {
  const combined = [...loadUnlockedDesigns(), ...remoteDesigns];
  return saveUnlockedDesigns(combined);
}

// ---- 4-Digit Profile PIN Helpers (Tofu Protection) ----

export function isValidProfilePin(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

/** Deterministic salted hash so the 4-digit PIN is never stored in plain text */
export function hashProfilePin(pin: string): string {
  const clean = pin.trim();
  const input = `spieleblock_pin_v1::${clean}::blackforesttofu`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + (i << 3);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `p1_${h1.toString(36)}_${h2.toString(36)}`;
}

export function hasPlayerProfilePin(player: Player | undefined): boolean {
  return Boolean(getPlayerTofu(player).pinHash);
}

export function verifyPlayerProfilePin(
  player: Player | undefined,
  pin: string
): boolean {
  const stored = getPlayerTofu(player).pinHash;
  if (!stored) return true;
  if (!isValidProfilePin(pin)) return false;
  return hashProfilePin(pin) === stored;
}

export function setPlayerProfilePin(player: Player, pin: string): Player {
  if (!isValidProfilePin(pin)) {
    throw new Error('Bitte gib genau 4 Ziffern als PIN ein.');
  }
  const current = getPlayerTofu(player);
  return withUpdatedTofu(player, {
    ...current,
    pinHash: hashProfilePin(pin),
  });
}

export function clearPlayerProfilePin(player: Player): Player {
  const current = getPlayerTofu(player);
  const next: PlayerTofuCosmetics = { ...current };
  delete next.pinHash;
  return withUpdatedTofu(player, next);
}
