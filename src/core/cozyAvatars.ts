import { getPlayerTofu } from './tofuShop';
import type { Player } from './types';

export type CozyAvatarCategory =
  | 'all'
  | 'nature'
  | 'animals'
  | 'cozy'
  | 'steampunk'
  | 'cyberpunk'
  | 'special';

export type CozyAvatarId =
  | 'fliegenpilz'
  | 'mango'
  | 'kiwi'
  | 'birne'
  | 'stein'
  | 'otter'
  | 'erdbeere'
  | 'avocado'
  | 'kirschen'
  | 'zitrone'
  | 'kaktus'
  | 'eichel'
  | 'frosch'
  | 'fuchs'
  | 'katze'
  | 'ente'
  | 'biene'
  | 'axolotl'
  | 'bohne'
  | 'wolke'
  | 'teetasse'
  | 'geist'
  | 'sonne'
  | 'croissant'
  // Black-Forest-Tofu-Shop Premium Avatars (v2.0.2)
  | 'einhorn'
  | 'sp_eule'
  | 'sp_zylinder'
  | 'sp_zeppelin'
  | 'sp_kompass'
  | 'sp_roboter'
  | 'cp_katze'
  | 'cp_visor'
  | 'cp_shiba'
  | 'cp_ramen'
  | 'cp_drache';

export interface CozyAvatarDef {
  id: CozyAvatarId;
  label: string;
  category: Exclude<CozyAvatarCategory, 'all'>;
  bgLight: string;
  bgDark: string;
  /** 0 = free Cozy avatar, > 0 = Black Forest Tofu cost */
  tofuCost: number;
  badge?: string;
}

export const COZY_AVATAR_CATEGORIES: readonly {
  id: CozyAvatarCategory;
  label: string;
}[] = [
  { id: 'all', label: 'Alle (35)' },
  { id: 'nature', label: 'Obst & Natur' },
  { id: 'animals', label: 'Tiere & Wesen' },
  { id: 'cozy', label: 'Cozy & Kurios' },
  { id: 'steampunk', label: 'Steampunk' },
  { id: 'cyberpunk', label: 'Cyberpunk' },
  { id: 'special', label: 'Spezial' },
];

export const COZY_AVATARS: readonly CozyAvatarDef[] = [
  // User's must-have favorites right up front (free)
  { id: 'fliegenpilz', label: 'Fliegenpilz', category: 'nature', bgLight: '#fde8df', bgDark: '#472c30', tofuCost: 0 },
  { id: 'mango', label: 'Mango', category: 'nature', bgLight: '#fff0cc', bgDark: '#493725', tofuCost: 0 },
  { id: 'kiwi', label: 'Kiwi', category: 'nature', bgLight: '#e5f5ce', bgDark: '#2f3f2c', tofuCost: 0 },
  { id: 'birne', label: 'Birne', category: 'nature', bgLight: '#f2f5cc', bgDark: '#3d3f27', tofuCost: 0 },
  { id: 'stein', label: 'Stein', category: 'cozy', bgLight: '#e6ecee', bgDark: '#353540', tofuCost: 0 },
  { id: 'otter', label: 'Otter', category: 'animals', bgLight: '#dff2f7', bgDark: '#273a42', tofuCost: 0 },

  // More Obst, Pilze & Pflanzen (free)
  { id: 'erdbeere', label: 'Erdbeere', category: 'nature', bgLight: '#ffe3e6', bgDark: '#4a2a33', tofuCost: 0 },
  { id: 'avocado', label: 'Avocado', category: 'nature', bgLight: '#e7f4d7', bgDark: '#30402d', tofuCost: 0 },
  { id: 'kirschen', label: 'Kirschen', category: 'nature', bgLight: '#fde2e8', bgDark: '#482834', tofuCost: 0 },
  { id: 'zitrone', label: 'Zitrone', category: 'nature', bgLight: '#fff7c8', bgDark: '#474025', tofuCost: 0 },
  { id: 'kaktus', label: 'Kaktus', category: 'nature', bgLight: '#e1f4e5', bgDark: '#2a3e33', tofuCost: 0 },
  { id: 'eichel', label: 'Eichel', category: 'nature', bgLight: '#f6e8d5', bgDark: '#433329', tofuCost: 0 },

  // More Tiere & Wesen (free)
  { id: 'frosch', label: 'Frosch', category: 'animals', bgLight: '#e2f6d5', bgDark: '#2d412d', tofuCost: 0 },
  { id: 'fuchs', label: 'Fuchs', category: 'animals', bgLight: '#feead8', bgDark: '#493229', tofuCost: 0 },
  { id: 'katze', label: 'Katze', category: 'animals', bgLight: '#f7ecdf', bgDark: '#423338', tofuCost: 0 },
  { id: 'ente', label: 'Ente', category: 'animals', bgLight: '#dff3fa', bgDark: '#273b45', tofuCost: 0 },
  { id: 'biene', label: 'Biene', category: 'animals', bgLight: '#fff4cc', bgDark: '#473e24', tofuCost: 0 },
  { id: 'axolotl', label: 'Axolotl', category: 'animals', bgLight: '#ffe6f0', bgDark: '#472c3c', tofuCost: 0 },
  { id: 'bohne', label: 'Bohne', category: 'animals', bgLight: '#f5eadc', bgDark: '#42312d', tofuCost: 0 },

  // More Gemütliches & Kurioses (free)
  { id: 'wolke', label: 'Wolke', category: 'cozy', bgLight: '#dcf2fb', bgDark: '#2a3846', tofuCost: 0 },
  { id: 'teetasse', label: 'Teetasse', category: 'cozy', bgLight: '#e3f4f2', bgDark: '#293e40', tofuCost: 0 },
  { id: 'geist', label: 'Geist', category: 'cozy', bgLight: '#efe7fa', bgDark: '#3a2e4a', tofuCost: 0 },
  { id: 'sonne', label: 'Sonne', category: 'cozy', bgLight: '#fff3ca', bgDark: '#4a3d24', tofuCost: 0 },
  { id: 'croissant', label: 'Croissant', category: 'cozy', bgLight: '#fbebd4', bgDark: '#473628', tofuCost: 0 },

  // ============ BLACK-FOREST-TOFU-SHOP PREMIUM AVATARS (11) ============
  {
    id: 'einhorn',
    label: 'Einhorn',
    category: 'special',
    bgLight: '#fce7f9',
    bgDark: '#42284a',
    tofuCost: 3,
    badge: 'Legendär',
  },

  // Steampunk Avatars (5)
  {
    id: 'sp_eule',
    label: 'Uhrwerk-Eule',
    category: 'steampunk',
    bgLight: '#f5e4cc',
    bgDark: '#3d2c1e',
    tofuCost: 1,
    badge: 'Steampunk',
  },
  {
    id: 'sp_zylinder',
    label: 'Messing-Zylinder',
    category: 'steampunk',
    bgLight: '#efe1ce',
    bgDark: '#382920',
    tofuCost: 1,
    badge: 'Steampunk',
  },
  {
    id: 'sp_zeppelin',
    label: 'Luftschiff',
    category: 'steampunk',
    bgLight: '#f6e7d2',
    bgDark: '#3a2e22',
    tofuCost: 1,
    badge: 'Steampunk',
  },
  {
    id: 'sp_kompass',
    label: 'Äther-Kompass',
    category: 'steampunk',
    bgLight: '#f2e5cb',
    bgDark: '#3a3020',
    tofuCost: 1,
    badge: 'Steampunk',
  },
  {
    id: 'sp_roboter',
    label: 'Dampf-Bot',
    category: 'steampunk',
    bgLight: '#f1dfd0',
    bgDark: '#3e2920',
    tofuCost: 2,
    badge: 'Steampunk',
  },

  // Cyberpunk Avatars (5)
  {
    id: 'cp_katze',
    label: 'Neon-Katze',
    category: 'cyberpunk',
    bgLight: '#e3e8ff',
    bgDark: '#1b1736',
    tofuCost: 1,
    badge: 'Cyberpunk',
  },
  {
    id: 'cp_visor',
    label: 'Cyber-Visor',
    category: 'cyberpunk',
    bgLight: '#dff6ff',
    bgDark: '#142338',
    tofuCost: 1,
    badge: 'Cyberpunk',
  },
  {
    id: 'cp_shiba',
    label: 'Cyber-Shiba',
    category: 'cyberpunk',
    bgLight: '#f6e4ff',
    bgDark: '#26183b',
    tofuCost: 1,
    badge: 'Cyberpunk',
  },
  {
    id: 'cp_ramen',
    label: 'Neon-Ramen',
    category: 'cyberpunk',
    bgLight: '#ffe3f2',
    bgDark: '#2e162e',
    tofuCost: 1,
    badge: 'Cyberpunk',
  },
  {
    id: 'cp_drache',
    label: 'Holodrachen',
    category: 'cyberpunk',
    bgLight: '#e0f7fa',
    bgDark: '#132736',
    tofuCost: 2,
    badge: 'Cyberpunk',
  },
];

export const PREMIUM_AVATARS: readonly CozyAvatarDef[] = COZY_AVATARS.filter(
  (a) => a.tofuCost > 0
);

export const COZY_AVATAR_MAP = new Map<CozyAvatarId, CozyAvatarDef>(
  COZY_AVATARS.map((a) => [a.id, a])
);

export function isValidCozyAvatarId(value: unknown): value is CozyAvatarId {
  return typeof value === 'string' && COZY_AVATAR_MAP.has(value as CozyAvatarId);
}

export function isAvatarUnlockedForPlayer(
  player: Player | undefined,
  avatarId: CozyAvatarId
): boolean {
  const def = COZY_AVATAR_MAP.get(avatarId);
  if (!def) return false;
  if (def.tofuCost <= 0) return true;
  if (!player) return false;
  return (getPlayerTofu(player).unlockedAvatars ?? []).includes(avatarId);
}

export function getPlayerCozyAvatarId(
  player: Player | undefined
): CozyAvatarId | undefined {
  if (!player) return undefined;
  const raw = player.cozyAvatar;
  if (!isValidCozyAvatarId(raw)) return undefined;
  return isAvatarUnlockedForPlayer(player, raw) ? raw : undefined;
}

export function withPlayerCozyAvatar(
  player: Player,
  avatarId: CozyAvatarId | undefined
): Player {
  const next: Player = {
    ...player,
    updatedAt: Date.now(),
  };
  if (avatarId) {
    next.cozyAvatar = avatarId;
  } else {
    delete next.cozyAvatar;
  }
  return next;
}

export function pickRandomCozyAvatarId(
  exclude?: CozyAvatarId,
  player?: Player
): CozyAvatarId {
  const unlockedPool = COZY_AVATARS.filter(
    (a) => a.id !== exclude && isAvatarUnlockedForPlayer(player, a.id)
  );
  const chosen =
    unlockedPool[Math.floor(Math.random() * unlockedPool.length)] ??
    COZY_AVATARS[0];
  return chosen.id;
}
