import type { Match } from './types';

export function isMatchHost(
  match: Match,
  currentUid: string | null
): boolean {
  return Boolean(match.hostUid && currentUid && match.hostUid === currentUid);
}

/**
 * True when the current device can view live scores but must NOT modify or delete the match.
 * Notice: In normal player mode (`adminModeActive === false`), even the Super-Admin respects
 * another host's write-protection until they explicitly unlock Admin Mode with their password.
 */
export function isDigitalPlayMatch(match: Match): boolean {
  const cfg = match.config as { playMode?: string } | undefined;
  return cfg?.playMode === 'digital';
}

export function isMatchReadOnly(
  match: Match,
  currentUid: string | null,
  adminModeActive: boolean,
  isCloudWorkspace: boolean
): boolean {
  if (!isCloudWorkspace) return false;
  // Digital multi-phone card games always let players play their own turns
  if (isDigitalPlayMatch(match)) return false;
  if (!match.writeProtected) return false;
  if (adminModeActive) return false;
  if (isMatchHost(match, currentUid)) return false;
  return true;
}

export function canToggleMatchWriteProtection(
  match: Match,
  currentUid: string | null,
  adminModeActive: boolean,
  isCloudWorkspace: boolean
): boolean {
  if (!isCloudWorkspace) return false;
  if (adminModeActive) return true;
  return isMatchHost(match, currentUid);
}

export function canClaimMatchHost(
  match: Match,
  currentUid: string | null,
  adminModeActive: boolean,
  isCloudWorkspace: boolean
): boolean {
  if (!isCloudWorkspace || !currentUid) return false;
  if (isMatchHost(match, currentUid)) return false;
  // Legacy matches without a host can be claimed by any member; hosted matches only in active Admin Mode
  if (!match.hostUid) return true;
  return adminModeActive;
}

export function canDeleteMatch(
  match: Match,
  currentUid: string | null,
  adminModeActive: boolean,
  isCloudWorkspace: boolean
): boolean {
  if (!isCloudWorkspace) return true;
  if (!match.writeProtected) return true;
  if (adminModeActive) return true;
  return isMatchHost(match, currentUid);
}
