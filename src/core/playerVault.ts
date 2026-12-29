import {
  getPlayerTofu,
  isValidAvatarFrameId,
  isValidNameColorId,
  type AvatarFrameId,
  type NameColorId,
  type PlayerTofuCosmetics,
} from './tofuShop';
import type { Player } from './types';

const VAULT_STORAGE_KEY = 'spieleblock_global_player_vault_v1';

export interface GlobalPlayerProfile {
  key: string;
  name: string;
  color: string;
  cozyAvatar?: string;
  tofu: PlayerTofuCosmetics;
  updatedAt: number;
}

export function normalizePlayerVaultKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function loadVaultMap(): Record<string, GlobalPlayerProfile> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, GlobalPlayerProfile>;
  } catch {
    return {};
  }
}

function saveVaultMap(map: Record<string, GlobalPlayerProfile>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function hasAnyCosmetics(player: Player): boolean {
  const t = getPlayerTofu(player);
  return Boolean(
    player.cozyAvatar ||
      t.balance > 0 ||
      (t.unlockedAvatars && t.unlockedAvatars.length > 0) ||
      (t.unlockedFrames && t.unlockedFrames.length > 0) ||
      (t.unlockedNameColors && t.unlockedNameColors.length > 0) ||
      t.activeFrame ||
      t.activeNameColor ||
      t.pinHash
  );
}

function mergeTofuCosmetics(
  older: PlayerTofuCosmetics,
  newer: PlayerTofuCosmetics
): PlayerTofuCosmetics {
  const unlockedAvatars = Array.from(
    new Set([...(older.unlockedAvatars ?? []), ...(newer.unlockedAvatars ?? [])])
  );
  const unlockedFrames = Array.from(
    new Set([...(older.unlockedFrames ?? []), ...(newer.unlockedFrames ?? [])])
  ).filter(isValidAvatarFrameId);
  const unlockedNameColors = Array.from(
    new Set([
      ...(older.unlockedNameColors ?? []),
      ...(newer.unlockedNameColors ?? []),
    ])
  ).filter(isValidNameColorId);

  const activeFrame: AvatarFrameId | undefined =
    newer.activeFrame && unlockedFrames.includes(newer.activeFrame)
      ? newer.activeFrame
      : !newer.activeFrame && older.activeFrame && unlockedFrames.includes(older.activeFrame)
      ? older.activeFrame
      : undefined;

  const activeNameColor: NameColorId | undefined =
    newer.activeNameColor && unlockedNameColors.includes(newer.activeNameColor)
      ? newer.activeNameColor
      : !newer.activeNameColor &&
        older.activeNameColor &&
        unlockedNameColors.includes(older.activeNameColor)
      ? older.activeNameColor
      : undefined;

  const merged: PlayerTofuCosmetics = {
    balance: newer.balance,
    unlockedAvatars,
    unlockedFrames,
    unlockedNameColors,
  };
  if (activeFrame) merged.activeFrame = activeFrame;
  if (activeNameColor) merged.activeNameColor = activeNameColor;
  if (newer.pinHash) merged.pinHash = newer.pinHash;
  return merged;
}

function areTofuEqual(a: PlayerTofuCosmetics, b: PlayerTofuCosmetics): boolean {
  return (
    a.balance === b.balance &&
    a.activeFrame === b.activeFrame &&
    a.activeNameColor === b.activeNameColor &&
    a.pinHash === b.pinHash &&
    (a.unlockedAvatars ?? []).join('|') === (b.unlockedAvatars ?? []).join('|') &&
    (a.unlockedFrames ?? []).join('|') === (b.unlockedFrames ?? []).join('|') &&
    (a.unlockedNameColors ?? []).join('|') === (b.unlockedNameColors ?? []).join('|')
  );
}

/**
 * Records a player's latest avatar, color, cosmetics & Tofu balance into the device-wide vault.
 */
export function recordPlayerInVault(player: Player): void {
  const key = normalizePlayerVaultKey(player.name);
  if (!key) return;
  const vault = loadVaultMap();
  const prev = vault[key];
  const pTofu = getPlayerTofu(player);
  const pTime = player.updatedAt ?? player.createdAt ?? Date.now();

  if (!prev) {
    vault[key] = {
      key,
      name: player.name.trim(),
      color: player.color,
      ...(player.cozyAvatar ? { cozyAvatar: player.cozyAvatar } : {}),
      tofu: pTofu,
      updatedAt: pTime,
    };
    saveVaultMap(vault);
    return;
  }

  // Since recordPlayerInVault is called on explicit local edits/saves, treat player as newest!
  const mergedTofu = mergeTofuCosmetics(prev.tofu, pTofu);
  // Respect intentional unequip when saving explicitly
  if (!pTofu.activeFrame) delete mergedTofu.activeFrame;
  if (!pTofu.activeNameColor) delete mergedTofu.activeNameColor;

  vault[key] = {
    key,
    name: player.name.trim(),
    color: player.color,
    ...(player.cozyAvatar ? { cozyAvatar: player.cozyAvatar } : {}),
    tofu: mergedTofu,
    updatedAt: Math.max(Date.now(), pTime),
  };
  saveVaultMap(vault);
}

/**
 * Enriches a newly created player with their saved profile (avatar, base color, cosmetics & Tofu balance)
 * if they already exist in another group on this device.
 */
export function enrichNewPlayerFromVault(player: Player): Player {
  const key = normalizePlayerVaultKey(player.name);
  if (!key) return player;
  const vault = loadVaultMap();
  const saved = vault[key];
  if (!saved) return player;

  return {
    ...player,
    color: saved.color || player.color,
    ...(saved.cozyAvatar ? { cozyAvatar: saved.cozyAvatar } : {}),
    tofu: structuredClone(saved.tofu),
    updatedAt: Math.max(player.updatedAt ?? player.createdAt, saved.updatedAt),
  };
}

/**
 * Reconciles all players in the currently active workspace against the global cross-group vault.
 * - Unlocks (avatars, frames, name colors) are merged as a union so nothing is ever lost.
 * - Newer profile changes (or vault data when workspace player has none yet) carry over seamlessly.
 * - Also updates the vault whenever the active cloud group has newer changes (e.g. Admin Tofu grant!).
 */
export function reconcileWorkspacePlayersWithVault(players: Player[]): {
  mergedPlayers: Player[];
  changedPlayers: Player[];
} {
  const vault = loadVaultMap();
  let vaultDirty = false;
  const mergedPlayers: Player[] = [];
  const changedPlayers: Player[] = [];

  for (const p of players) {
    const key = normalizePlayerVaultKey(p.name);
    if (!key) {
      mergedPlayers.push(p);
      continue;
    }

    const pTofu = getPlayerTofu(p);
    const pTime = p.updatedAt ?? p.createdAt ?? 0;
    const saved = vault[key];

    if (!saved) {
      vault[key] = {
        key,
        name: p.name.trim(),
        color: p.color,
        ...(p.cozyAvatar ? { cozyAvatar: p.cozyAvatar } : {}),
        tofu: pTofu,
        updatedAt: pTime,
      };
      vaultDirty = true;
      mergedPlayers.push(p);
      continue;
    }

    const pEmptyLook = !hasAnyCosmetics(p);
    const vaultHasLook = Boolean(
      saved.cozyAvatar ||
        saved.tofu.balance > 0 ||
        (saved.tofu.unlockedAvatars?.length ?? 0) > 0 ||
        (saved.tofu.unlockedFrames?.length ?? 0) > 0 ||
        (saved.tofu.unlockedNameColors?.length ?? 0) > 0
    );

    const vaultIsNewer =
      saved.updatedAt > pTime || (pEmptyLook && vaultHasLook);

    const olderTofu = vaultIsNewer ? pTofu : saved.tofu;
    const newerTofu = vaultIsNewer ? saved.tofu : pTofu;
    const mergedTofu = mergeTofuCosmetics(olderTofu, newerTofu);

    // Preserve explicit unequip on whichever side is strictly newer
    if (vaultIsNewer) {
      if (!saved.tofu.activeFrame) delete mergedTofu.activeFrame;
      if (!saved.tofu.activeNameColor) delete mergedTofu.activeNameColor;
    } else {
      if (!pTofu.activeFrame) delete mergedTofu.activeFrame;
      if (!pTofu.activeNameColor) delete mergedTofu.activeNameColor;
    }

    const finalColor = vaultIsNewer ? saved.color || p.color : p.color;
    const finalAvatar = vaultIsNewer ? saved.cozyAvatar : p.cozyAvatar;
    const finalUpdatedAt = Math.max(pTime, saved.updatedAt);

    // Check if the workspace player needs updating
    const playerChanged =
      finalColor !== p.color ||
      (finalAvatar ?? undefined) !== (p.cozyAvatar ?? undefined) ||
      !areTofuEqual(pTofu, mergedTofu);

    if (playerChanged) {
      const updated: Player = {
        ...p,
        color: finalColor,
        tofu: mergedTofu,
        updatedAt: finalUpdatedAt,
      };
      if (finalAvatar) {
        updated.cozyAvatar = finalAvatar;
      } else {
        delete updated.cozyAvatar;
      }
      mergedPlayers.push(updated);
      changedPlayers.push(updated);
    } else {
      mergedPlayers.push(p);
    }

    // Also update the global vault if workspace player brought newer data or additional unlocks
    const vaultChanged =
      finalColor !== saved.color ||
      (finalAvatar ?? undefined) !== (saved.cozyAvatar ?? undefined) ||
      !areTofuEqual(saved.tofu, mergedTofu) ||
      finalUpdatedAt > saved.updatedAt;

    if (vaultChanged) {
      vault[key] = {
        key,
        name: p.name.trim(),
        color: finalColor,
        ...(finalAvatar ? { cozyAvatar: finalAvatar } : {}),
        tofu: mergedTofu,
        updatedAt: finalUpdatedAt,
      };
      vaultDirty = true;
    }
  }

  if (vaultDirty) {
    saveVaultMap(vault);
  }

  return { mergedPlayers, changedPlayers };
}

/**
 * Lists saved profiles from other groups that are not yet present in `existingPlayers`
 * so the user can import friends (with avatars, colors, cosmetics & Tofu) in 1 tap!
 */
export function getImportableVaultProfiles(
  existingPlayers: Player[]
): GlobalPlayerProfile[] {
  const existingKeys = new Set(
    existingPlayers.map((p) => normalizePlayerVaultKey(p.name))
  );
  const vault = loadVaultMap();
  return Object.values(vault)
    .filter((prof) => !existingKeys.has(prof.key))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}
