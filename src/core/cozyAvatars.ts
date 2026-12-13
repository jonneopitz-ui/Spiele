import type { Player } from './types';

export type CozyAvatarCategory = 'all' | 'nature' | 'animals' | 'cozy';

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
  | 'croissant';

export interface CozyAvatarDef {
  id: CozyAvatarId;
  label: string;
  category: Exclude<CozyAvatarCategory, 'all'>;
  bgLight: string;
  bgDark: string;
}

export const COZY_AVATAR_CATEGORIES: readonly {
  id: CozyAvatarCategory;
  label: string;
}[] = [
  { id: 'all', label: 'Alle (24)' },
  { id: 'nature', label: 'Obst & Natur' },
  { id: 'animals', label: 'Tiere & Wesen' },
  { id: 'cozy', label: 'Cozy & Kurios' },
];

export const COZY_AVATARS: readonly CozyAvatarDef[] = [
  // User's must-have favorites right up front!
  { id: 'fliegenpilz', label: 'Fliegenpilz', category: 'nature', bgLight: '#fde8df', bgDark: '#472c30' },
  { id: 'mango', label: 'Mango', category: 'nature', bgLight: '#fff0cc', bgDark: '#493725' },
  { id: 'kiwi', label: 'Kiwi', category: 'nature', bgLight: '#e5f5ce', bgDark: '#2f3f2c' },
  { id: 'birne', label: 'Birne', category: 'nature', bgLight: '#f2f5cc', bgDark: '#3d3f27' },
  { id: 'stein', label: 'Stein', category: 'cozy', bgLight: '#e6ecee', bgDark: '#353540' },
  { id: 'otter', label: 'Otter', category: 'animals', bgLight: '#dff2f7', bgDark: '#273a42' },

  // More Obst, Pilze & Pflanzen
  { id: 'erdbeere', label: 'Erdbeere', category: 'nature', bgLight: '#ffe3e6', bgDark: '#4a2a33' },
  { id: 'avocado', label: 'Avocado', category: 'nature', bgLight: '#e7f4d7', bgDark: '#30402d' },
  { id: 'kirschen', label: 'Kirschen', category: 'nature', bgLight: '#fde2e8', bgDark: '#482834' },
  { id: 'zitrone', label: 'Zitrone', category: 'nature', bgLight: '#fff7c8', bgDark: '#474025' },
  { id: 'kaktus', label: 'Kaktus', category: 'nature', bgLight: '#e1f4e5', bgDark: '#2a3e33' },
  { id: 'eichel', label: 'Eichel', category: 'nature', bgLight: '#f6e8d5', bgDark: '#433329' },

  // More Tiere & Wesen
  { id: 'frosch', label: 'Frosch', category: 'animals', bgLight: '#e2f6d5', bgDark: '#2d412d' },
  { id: 'fuchs', label: 'Fuchs', category: 'animals', bgLight: '#feead8', bgDark: '#493229' },
  { id: 'katze', label: 'Katze', category: 'animals', bgLight: '#f7ecdf', bgDark: '#423338' },
  { id: 'ente', label: 'Ente', category: 'animals', bgLight: '#dff3fa', bgDark: '#273b45' },
  { id: 'biene', label: 'Biene', category: 'animals', bgLight: '#fff4cc', bgDark: '#473e24' },
  { id: 'axolotl', label: 'Axolotl', category: 'animals', bgLight: '#ffe6f0', bgDark: '#472c3c' },
  { id: 'bohne', label: 'Bohne', category: 'animals', bgLight: '#f5eadc', bgDark: '#42312d' },

  // More Gemütliches & Kurioses
  { id: 'wolke', label: 'Wolke', category: 'cozy', bgLight: '#dcf2fb', bgDark: '#2a3846' },
  { id: 'teetasse', label: 'Teetasse', category: 'cozy', bgLight: '#e3f4f2', bgDark: '#293e40' },
  { id: 'geist', label: 'Geist', category: 'cozy', bgLight: '#efe7fa', bgDark: '#3a2e4a' },
  { id: 'sonne', label: 'Sonne', category: 'cozy', bgLight: '#fff3ca', bgDark: '#4a3d24' },
  { id: 'croissant', label: 'Croissant', category: 'cozy', bgLight: '#fbebd4', bgDark: '#473628' },
];

export const COZY_AVATAR_MAP = new Map<CozyAvatarId, CozyAvatarDef>(
  COZY_AVATARS.map((a) => [a.id, a])
);

export type PlayerWithCozyAvatar = Player & {
  cozyAvatar?: CozyAvatarId;
  updatedAt?: number;
};

export function isValidCozyAvatarId(value: unknown): value is CozyAvatarId {
  return typeof value === 'string' && COZY_AVATAR_MAP.has(value as CozyAvatarId);
}

export function getPlayerCozyAvatarId(player: Player | undefined): CozyAvatarId | undefined {
  if (!player) return undefined;
  const raw = (player as PlayerWithCozyAvatar).cozyAvatar;
  return isValidCozyAvatarId(raw) ? raw : undefined;
}

export function withPlayerCozyAvatar(
  player: Player,
  avatarId: CozyAvatarId | undefined
): Player {
  const next: PlayerWithCozyAvatar = {
    ...(player as PlayerWithCozyAvatar),
    updatedAt: Date.now(),
  };
  if (avatarId) {
    next.cozyAvatar = avatarId;
  } else {
    delete next.cozyAvatar;
  }
  return next;
}

export function pickRandomCozyAvatarId(exclude?: CozyAvatarId): CozyAvatarId {
  const pool = COZY_AVATARS.filter((a) => a.id !== exclude);
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? COZY_AVATARS[0];
  return chosen.id;
}
