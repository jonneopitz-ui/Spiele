import { normalizePlayerVaultKey } from './playerVault';
import { getPlayerTofu } from './tofuShop';
import type { Player } from './types';

const MY_PROFILE_STORAGE_KEY = 'spieleblock_my_profile_v1';
const PIN_UNLOCK_STORAGE_KEY = 'spieleblock_pin_unlocks_v1';

export interface MyProfileRef {
  playerId: string;
  nameKey: string;
}

export function loadMyProfileRef(): MyProfileRef | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(MY_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MyProfileRef>;
    if (typeof parsed.playerId === 'string' && typeof parsed.nameKey === 'string') {
      return { playerId: parsed.playerId, nameKey: parsed.nameKey };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveMyProfileRef(player: Player | null): MyProfileRef | null {
  if (typeof window === 'undefined') return null;
  if (!player) {
    localStorage.removeItem(MY_PROFILE_STORAGE_KEY);
    return null;
  }
  const ref: MyProfileRef = {
    playerId: player.id,
    nameKey: normalizePlayerVaultKey(player.name),
  };
  try {
    localStorage.setItem(MY_PROFILE_STORAGE_KEY, JSON.stringify(ref));
  } catch {
    // Ignore storage errors
  }
  return ref;
}

export function resolveMyProfilePlayer(
  players: Player[],
  ref: MyProfileRef | null
): Player | undefined {
  if (!ref) return undefined;
  const active = players.filter((p) => !p.archived);
  const byId = active.find((p) => p.id === ref.playerId);
  if (byId) return byId;
  if (ref.nameKey) {
    return active.find((p) => normalizePlayerVaultKey(p.name) === ref.nameKey);
  }
  return undefined;
}

function loadUnlockMap(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PIN_UNLOCK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

function saveUnlockMap(map: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PIN_UNLOCK_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function isProfilePinUnlockedOnDevice(
  player: Player | undefined
): boolean {
  if (!player) return true;
  const pinHash = getPlayerTofu(player).pinHash;
  if (!pinHash) return true;
  const key = normalizePlayerVaultKey(player.name);
  const map = loadUnlockMap();
  return map[key] === pinHash;
}

export function markProfilePinUnlockedOnDevice(player: Player): void {
  const pinHash = getPlayerTofu(player).pinHash;
  if (!pinHash) return;
  const key = normalizePlayerVaultKey(player.name);
  const map = loadUnlockMap();
  map[key] = pinHash;
  saveUnlockMap(map);
}

export function clearProfilePinUnlockOnDevice(player: Player): void {
  const key = normalizePlayerVaultKey(player.name);
  const map = loadUnlockMap();
  if (key in map) {
    delete map[key];
    saveUnlockMap(map);
  }
}
