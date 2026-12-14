import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  LOCAL_WORKSPACE_ID,
  clearWorkspaceData,
  createId,
  deleteMatch as deleteLocalMatch,
  deletePlayer as deleteLocalPlayer,
  getAllMatches,
  getAllPlayers,
  saveMatch as saveLocalMatch,
  savePlayer as saveLocalPlayer,
} from './db';
import {
  LEGACY_GROUP_DOC_ID,
  LEGACY_GROUP_EMAIL,
  firebaseAuth,
  firestoreDb,
} from './firebase';
import { isValidTofuDesignId, type TofuDesignId } from './tofuShop';
import type { Match, Player } from './types';

export type CloudConnectionState = 'local' | 'syncing' | 'connected' | 'error';

export interface CloudSyncStatus {
  state: CloudConnectionState;
  activeGroupId: string | null;
  activeGroupName: string | null;
  lastSyncedAt: number | null;
  errorMessage: string | null;
}

export interface SavedGroupEntry {
  id: string;
  name: string;
  inviteCode?: string;
  joinedAt: number;
}

export interface CloudGroupInfo {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: number;
  createdByUid: string;
  createdByName: string;
  codeRotatedAt?: number;
}

export interface GroupMemberInfo {
  uid: string;
  displayName: string;
  inviteCode?: string;
  joinedAt: number;
  lastSeenAt?: number;
  unlockedDesigns?: TofuDesignId[];
}

const SAVED_GROUPS_KEY = 'spieleblock_saved_groups_v2';
const ACTIVE_WORKSPACE_KEY = 'spieleblock_active_workspace_v2';
const DEVICE_NAME_KEY = 'spieleblock_device_display_name';
const FALLBACK_APP_URL = 'https://jonneopitz-ui.github.io/Spiele/';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// ---- LocalStorage helpers for multi-group switcher ----

export function loadSavedGroups(): SavedGroupEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_GROUPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is SavedGroupEntry =>
        g && typeof g.id === 'string' && typeof g.name === 'string'
    );
  } catch {
    return [];
  }
}

export function saveSavedGroups(groups: SavedGroupEntry[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SAVED_GROUPS_KEY, JSON.stringify(groups));
}

export function upsertSavedGroup(entry: SavedGroupEntry): SavedGroupEntry[] {
  const existing = loadSavedGroups();
  const idx = existing.findIndex((g) => g.id === entry.id);
  const next = [...existing];
  if (idx >= 0) {
    next[idx] = { ...next[idx], ...entry };
  } else {
    next.push(entry);
  }
  saveSavedGroups(next);
  return next;
}

export function removeSavedGroup(groupId: string): SavedGroupEntry[] {
  const next = loadSavedGroups().filter((g) => g.id !== groupId);
  saveSavedGroups(next);
  return next;
}

export function loadPersistedWorkspaceId(): string {
  if (typeof window === 'undefined') return LOCAL_WORKSPACE_ID;
  const saved = localStorage.getItem(ACTIVE_WORKSPACE_KEY);
  if (!saved || saved === LOCAL_WORKSPACE_ID) return LOCAL_WORKSPACE_ID;
  const groups = loadSavedGroups();
  return groups.some((g) => g.id === saved) ? saved : LOCAL_WORKSPACE_ID;
}

export function persistActiveWorkspaceId(workspaceId: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACTIVE_WORKSPACE_KEY, workspaceId || LOCAL_WORKSPACE_ID);
}

export function loadDeviceDisplayName(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(DEVICE_NAME_KEY) ?? '';
}

export function saveDeviceDisplayName(name: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DEVICE_NAME_KEY, name.trim());
}

// ---- Invite code & URL helpers ----

export function generateInviteCode(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let raw = '';
  for (let i = 0; i < 12; i++) {
    raw += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export function normalizeInviteCode(input: string): string {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length === 12) {
    return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 12)}`;
  }
  return input.trim().toUpperCase();
}

export function buildGroupInviteUrl(inviteCode: string): string {
  const code = normalizeInviteCode(inviteCode);
  if (typeof window === 'undefined') {
    return `${FALLBACK_APP_URL}#join=${encodeURIComponent(code)}`;
  }
  const { origin, pathname, hostname } = window.location;
  const base =
    hostname === 'localhost' || hostname === '127.0.0.1'
      ? FALLBACK_APP_URL
      : `${origin}${pathname}`;
  return `${base}#join=${encodeURIComponent(code)}`;
}

export function extractInviteCodeFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  let found: string | null = null;

  const hash = window.location.hash;
  if (hash && hash.includes('join=')) {
    const match = hash.match(/join=([^&]+)/i);
    if (match?.[1]) {
      found = normalizeInviteCode(decodeURIComponent(match[1]));
    }
  }

  if (!found && window.location.search) {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('join');
    if (q) {
      found = normalizeInviteCode(q);
    }
  }

  if (found) {
    try {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState(null, '', cleanUrl);
    } catch {
      // Ignore history API restrictions
    }
  }

  return found;
}

// ---- Firestore references ----

const groupDocRef = (groupId: string) => doc(firestoreDb, 'groups', groupId);
const inviteDocRef = (code: string) => doc(firestoreDb, 'invites', code);
const membersCol = (groupId: string) =>
  collection(firestoreDb, 'groups', groupId, 'members');
const memberDocRef = (groupId: string, uid: string) =>
  doc(firestoreDb, 'groups', groupId, 'members', uid);
const playersCol = (groupId: string) =>
  collection(firestoreDb, 'groups', groupId, 'players');
const matchesCol = (groupId: string) =>
  collection(firestoreDb, 'groups', groupId, 'matches');
const tombstonesCol = (groupId: string) =>
  collection(firestoreDb, 'groups', groupId, 'tombstones');
const playerDocRef = (groupId: string, id: string) =>
  doc(firestoreDb, 'groups', groupId, 'players', id);
const matchDocRef = (groupId: string, id: string) =>
  doc(firestoreDb, 'groups', groupId, 'matches', id);
const tombstoneDocRef = (groupId: string, id: string) =>
  doc(firestoreDb, 'groups', groupId, 'tombstones', id);

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

export function getFirestoreErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code?: unknown }).code);
  }
  return '';
}

export function translateFirebaseError(err: unknown): string {
  const code = getFirestoreErrorCode(err);

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-email'
  ) {
    return 'E-Mail oder Passwort nicht korrekt. Bitte erneut versuchen.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Anonyme Anmeldung ist in Firebase noch nicht aktiviert (Authentication → Sign-in method → Anonym aktivieren).';
  }
  if (code === 'auth/too-many-requests') {
    return 'Zu viele Fehlversuche. Bitte kurz warten und erneut versuchen.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Keine Internetverbindung für die Cloud-Anmeldung.';
  }
  if (code === 'permission-denied') {
    return 'Zugriff verweigert – entweder wurde das Gerät entfernt oder die Firestore-Regeln wurden noch nicht aktualisiert.';
  }
  return err instanceof Error ? err.message : 'Cloud-Vorgang fehlgeschlagen.';
}

// ---- Auth & Super-Admin session ----

export function subscribeAuthState(
  onChange: (user: User | null) => void
): Unsubscribe {
  return onAuthStateChanged(firebaseAuth, onChange);
}

/**
 * Ensures the device has a valid Firebase session (keeps Super Admin session if active,
 * otherwise signs in silently via Anonymous Auth). Replaces legacy shared login automatically.
 */
export async function ensureSignedInForGroups(): Promise<User> {
  const current = firebaseAuth.currentUser;
  if (current) {
    const isLegacy =
      Boolean(current.email) &&
      current.email?.toLowerCase() === LEGACY_GROUP_EMAIL.toLowerCase();
    if (!isLegacy) {
      return current;
    }
    await signOut(firebaseAuth);
  }
  try {
    const cred = await signInAnonymously(firebaseAuth);
    return cred.user;
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

/**
 * Checks against Firestore Rules whether the currently signed-in non-anonymous user
 * actually holds Super-Admin privileges (listing /groups is exclusively allowed for Super Admin).
 */
export async function verifySuperAdminStatus(): Promise<boolean> {
  const user = firebaseAuth.currentUser;
  if (!user || user.isAnonymous) return false;
  if (user.email?.toLowerCase() === LEGACY_GROUP_EMAIL.toLowerCase()) {
    return false;
  }
  try {
    await getDocs(collection(firestoreDb, 'groups'));
    return true;
  } catch {
    return false;
  }
}

export async function loginAsSuperAdmin(
  email: string,
  password: string
): Promise<User> {
  const trimmedEmail = email.trim();
  const trimmedPw = password.trim();
  if (!trimmedEmail || !trimmedPw) {
    throw new Error('Bitte Admin-E-Mail und Passwort eingeben.');
  }
  try {
    const cred = await signInWithEmailAndPassword(
      firebaseAuth,
      trimmedEmail,
      trimmedPw
    );
    const hasAdmin = await verifySuperAdminStatus();
    if (!hasAdmin) {
      await signOut(firebaseAuth);
      throw new Error(
        'Anmeldung erfolgreich, aber dieses Konto hat noch keine Super-Admin-Rechte. Prüfe deine UID in den Firestore-Regeln.'
      );
    }
    return cred.user;
  } catch (err) {
    if (
      err instanceof Error &&
      err.message.includes('keine Super-Admin-Rechte')
    ) {
      throw err;
    }
    throw new Error(translateFirebaseError(err));
  }
}

/**
 * Re-verifies the currently signed-in Super-Admin's password directly against Firebase Auth
 * before unlocking the in-app Admin Mode toggle. Zero secrets stored on the client.
 */
export async function verifyAdminPasswordForMode(password: string): Promise<void> {
  const trimmed = password.trim();
  if (!trimmed) {
    throw new Error('Bitte dein Admin-Passwort eingeben.');
  }
  const user = firebaseAuth.currentUser;
  if (!user || !user.email || user.isAnonymous) {
    throw new Error('Kein Admin-Konto angemeldet.');
  }
  try {
    const credential = EmailAuthProvider.credential(user.email, trimmed);
    await reauthenticateWithCredential(user, credential);
    const hasAdmin = await verifySuperAdminStatus();
    if (!hasAdmin) {
      throw new Error('Dieses Konto besitzt keine Super-Admin-Rechte.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('keine Super-Admin-Rechte')) {
      throw err;
    }
    throw new Error(translateFirebaseError(err));
  }
}

export async function logoutSuperAdmin(): Promise<void> {
  await signOut(firebaseAuth);
}

// ---- Friend Group Creation, Joining & Leaving ----

export async function createFriendGroup(
  groupName: string,
  displayName: string
): Promise<SavedGroupEntry> {
  const cleanGroupName = groupName.trim();
  const cleanDisplayName = displayName.trim();
  if (!cleanGroupName) {
    throw new Error('Bitte einen Namen für die Spielgruppe eingeben.');
  }
  if (!cleanDisplayName) {
    throw new Error('Bitte gib kurz deinen Namen für dieses Gerät an.');
  }

  const user = await ensureSignedInForGroups();
  saveDeviceDisplayName(cleanDisplayName);

  const groupId = `grp_${createId().replace(/-/g, '').slice(0, 14)}`;
  const inviteCode = generateInviteCode();
  const now = Date.now();

  const groupPayload: CloudGroupInfo = {
    id: groupId,
    name: cleanGroupName,
    inviteCode,
    createdAt: now,
    createdByUid: user.uid,
    createdByName: cleanDisplayName,
  };

  try {
    // 1. Create group document first so Firestore rules can validate inviteCode on member creation
    await setDoc(groupDocRef(groupId), stripUndefined(groupPayload));

    // 2. Create invite lookup and own membership entry
    await Promise.all([
      setDoc(inviteDocRef(inviteCode), {
        groupId,
        groupName: cleanGroupName,
        inviteCode,
        createdAt: now,
        createdByUid: user.uid,
      }),
      setDoc(memberDocRef(groupId, user.uid), {
        uid: user.uid,
        displayName: cleanDisplayName,
        inviteCode,
        joinedAt: now,
        lastSeenAt: now,
      }),
    ]);

    const savedEntry: SavedGroupEntry = {
      id: groupId,
      name: cleanGroupName,
      inviteCode,
      joinedAt: now,
    };
    upsertSavedGroup(savedEntry);
    return savedEntry;
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function joinFriendGroupByCode(
  rawCode: string,
  displayName: string
): Promise<SavedGroupEntry> {
  const code = normalizeInviteCode(rawCode);
  const cleanDisplayName = displayName.trim();
  if (!code || code.length < 6) {
    throw new Error('Bitte einen gültigen Gruppen-Code eingeben.');
  }
  if (!cleanDisplayName) {
    throw new Error('Bitte gib kurz deinen Namen an (für die Gruppenliste).');
  }

  const user = await ensureSignedInForGroups();
  saveDeviceDisplayName(cleanDisplayName);

  try {
    const invSnap = await getDoc(inviteDocRef(code));
    if (!invSnap.exists()) {
      throw new Error(
        'Dieser Gruppen-Code existiert nicht oder ist nicht mehr gültig.'
      );
    }

    const invData = invSnap.data() as {
      groupId?: string;
      groupName?: string;
      inviteCode?: string;
    };
    if (!invData.groupId) {
      throw new Error('Ungültige Gruppeneinladung.');
    }

    const groupId = invData.groupId;
    const now = Date.now();

    await setDoc(memberDocRef(groupId, user.uid), {
      uid: user.uid,
      displayName: cleanDisplayName,
      inviteCode: code,
      joinedAt: now,
      lastSeenAt: now,
    });

    // Fetch latest group name from the group document
    let resolvedName = invData.groupName ?? 'Spielgruppe';
    try {
      const gSnap = await getDoc(groupDocRef(groupId));
      if (gSnap.exists()) {
        const gData = gSnap.data() as Partial<CloudGroupInfo>;
        if (gData.name) resolvedName = gData.name;
      }
    } catch {
      // Fallback to invite name
    }

    const savedEntry: SavedGroupEntry = {
      id: groupId,
      name: resolvedName,
      inviteCode: code,
      joinedAt: now,
    };
    upsertSavedGroup(savedEntry);
    return savedEntry;
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('existiert nicht') ||
        err.message.includes('Ungültige Gruppeneinladung'))
    ) {
      throw err;
    }
    throw new Error(translateFirebaseError(err));
  }
}

export async function leaveFriendGroup(
  groupId: string,
  isSuperAdmin: boolean
): Promise<void> {
  const user = firebaseAuth.currentUser;
  if (user && !isSuperAdmin) {
    try {
      await deleteDoc(memberDocRef(groupId, user.uid));
    } catch {
      // Ignore if already removed or offline
    }
  }
  removeSavedGroup(groupId);
  await clearWorkspaceData(groupId);
}

// ---- Super-Admin Management Operations ----

export async function adminListAllGroups(): Promise<CloudGroupInfo[]> {
  const snap = await getDocs(collection(firestoreDb, 'groups'));
  const list: CloudGroupInfo[] = [];
  snap.forEach((d) => {
    const data = d.data() as Partial<CloudGroupInfo>;
    list.push({
      id: d.id,
      name: data.name ?? d.id,
      inviteCode: data.inviteCode ?? '',
      createdAt: data.createdAt ?? 0,
      createdByUid: data.createdByUid ?? '',
      createdByName: data.createdByName ?? 'Unbekannt',
      codeRotatedAt: data.codeRotatedAt,
    });
  });
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

export async function adminListGroupMembers(
  groupId: string
): Promise<GroupMemberInfo[]> {
  const snap = await getDocs(membersCol(groupId));
  const list: GroupMemberInfo[] = [];
  snap.forEach((d) => {
    const data = d.data() as Partial<GroupMemberInfo>;
    list.push({
      uid: d.id,
      displayName: data.displayName ?? 'Gerät ohne Namen',
      inviteCode: data.inviteCode,
      joinedAt: data.joinedAt ?? 0,
      lastSeenAt: data.lastSeenAt,
      unlockedDesigns: Array.isArray(data.unlockedDesigns)
        ? data.unlockedDesigns.filter(isValidTofuDesignId)
        : [],
    });
  });
  return list.sort((a, b) => (b.lastSeenAt ?? b.joinedAt) - (a.lastSeenAt ?? a.joinedAt));
}

export async function adminSetMemberUnlockedDesigns(
  groupId: string,
  memberUid: string,
  designs: TofuDesignId[]
): Promise<void> {
  const unique = Array.from(new Set(designs.filter(isValidTofuDesignId)));
  await updateDoc(memberDocRef(groupId, memberUid), {
    unlockedDesigns: unique,
  });
}

export async function syncOwnUnlockedDesignsToGroup(
  groupId: string,
  designs: TofuDesignId[]
): Promise<void> {
  const user = firebaseAuth.currentUser;
  if (!user || !groupId || groupId === LOCAL_WORKSPACE_ID) return;
  const unique = Array.from(new Set(designs.filter(isValidTofuDesignId)));
  try {
    await updateDoc(memberDocRef(groupId, user.uid), {
      uid: user.uid,
      unlockedDesigns: unique,
      lastSeenAt: Date.now(),
    });
  } catch {
    // Ignore if admin has no member doc in this group or offline
  }
}

export async function adminRotateGroupInviteCode(
  groupId: string
): Promise<string> {
  const user = firebaseAuth.currentUser;
  if (!user) throw new Error('Nicht als Admin angemeldet.');

  const gSnap = await getDoc(groupDocRef(groupId));
  if (!gSnap.exists()) {
    throw new Error('Gruppe nicht gefunden.');
  }
  const gData = gSnap.data() as Partial<CloudGroupInfo>;
  const oldCode = gData.inviteCode;
  const newCode = generateInviteCode();
  const now = Date.now();

  await setDoc(inviteDocRef(newCode), {
    groupId,
    groupName: gData.name ?? groupId,
    inviteCode: newCode,
    createdAt: now,
    createdByUid: user.uid,
  });

  await updateDoc(groupDocRef(groupId), {
    inviteCode: newCode,
    codeRotatedAt: now,
  });

  if (oldCode && oldCode !== newCode) {
    try {
      await deleteDoc(inviteDocRef(oldCode));
    } catch {
      // Ignore if old invite already removed
    }
  }

  return newCode;
}

export async function adminKickMember(
  groupId: string,
  memberUid: string,
  rotateCode: boolean
): Promise<string | null> {
  await deleteDoc(memberDocRef(groupId, memberUid));
  if (rotateCode) {
    return adminRotateGroupInviteCode(groupId);
  }
  return null;
}

export async function adminRenameGroup(
  groupId: string,
  newName: string
): Promise<void> {
  const clean = newName.trim();
  if (!clean) throw new Error('Bitte einen neuen Gruppennamen eingeben.');
  const gSnap = await getDoc(groupDocRef(groupId));
  if (!gSnap.exists()) throw new Error('Gruppe nicht gefunden.');
  const gData = gSnap.data() as Partial<CloudGroupInfo>;

  await updateDoc(groupDocRef(groupId), { name: clean });
  if (gData.inviteCode) {
    try {
      await updateDoc(inviteDocRef(gData.inviteCode), { groupName: clean });
    } catch {
      // Ignore if invite doc missing
    }
  }
}

export async function adminDeleteGroup(groupId: string): Promise<void> {
  const gSnap = await getDoc(groupDocRef(groupId));
  const oldCode = gSnap.exists()
    ? (gSnap.data() as Partial<CloudGroupInfo>).inviteCode
    : undefined;

  const [mSnap, pSnap, matchSnap, tombSnap] = await Promise.all([
    getDocs(membersCol(groupId)),
    getDocs(playersCol(groupId)),
    getDocs(matchesCol(groupId)),
    getDocs(tombstonesCol(groupId)),
  ]);

  const deletions: Promise<void>[] = [];
  mSnap.forEach((d) => deletions.push(deleteDoc(d.ref)));
  pSnap.forEach((d) => deletions.push(deleteDoc(d.ref)));
  matchSnap.forEach((d) => deletions.push(deleteDoc(d.ref)));
  tombSnap.forEach((d) => deletions.push(deleteDoc(d.ref)));

  await Promise.all(deletions);

  if (oldCode) {
    try {
      await deleteDoc(inviteDocRef(oldCode));
    } catch {
      // Ignore
    }
  }

  await deleteDoc(groupDocRef(groupId));
  removeSavedGroup(groupId);
  await clearWorkspaceData(groupId);
}

/**
 * Adopts the existing legacy Firestore group (`groups/main`) into the new Multi-Group
 * structure without touching any existing players or matches stored underneath it.
 */
export async function adminAdoptLegacyMainGroup(
  groupName: string
): Promise<SavedGroupEntry> {
  const user = firebaseAuth.currentUser;
  if (!user) throw new Error('Nicht als Admin angemeldet.');

  const cleanName = groupName.trim() || 'Stammrunde';
  const now = Date.now();

  const existingSnap = await getDoc(groupDocRef(LEGACY_GROUP_DOC_ID));
  const existingData = existingSnap.exists()
    ? (existingSnap.data() as Partial<CloudGroupInfo>)
    : undefined;

  const inviteCode = existingData?.inviteCode || generateInviteCode();

  await setDoc(
    groupDocRef(LEGACY_GROUP_DOC_ID),
    stripUndefined({
      id: LEGACY_GROUP_DOC_ID,
      name: cleanName,
      inviteCode,
      createdAt: existingData?.createdAt ?? now,
      createdByUid: user.uid,
      createdByName: 'Admin',
    })
  );

  await Promise.all([
    setDoc(inviteDocRef(inviteCode), {
      groupId: LEGACY_GROUP_DOC_ID,
      groupName: cleanName,
      inviteCode,
      createdAt: now,
      createdByUid: user.uid,
    }),
    setDoc(memberDocRef(LEGACY_GROUP_DOC_ID, user.uid), {
      uid: user.uid,
      displayName: loadDeviceDisplayName() || 'Admin',
      inviteCode,
      joinedAt: now,
      lastSeenAt: now,
    }),
  ]);

  const savedEntry: SavedGroupEntry = {
    id: LEGACY_GROUP_DOC_ID,
    name: cleanName,
    inviteCode,
    joinedAt: now,
  };
  upsertSavedGroup(savedEntry);
  return savedEntry;
}

// ---- Per-Group Cloud Data Push / Delete / Reconcile ----

export async function pushPlayerToGroup(
  groupId: string,
  player: Player
): Promise<void> {
  if (!groupId || groupId === LOCAL_WORKSPACE_ID || !firebaseAuth.currentUser) {
    return;
  }
  await setDoc(playerDocRef(groupId, player.id), stripUndefined(player));
}

export async function deletePlayerFromGroup(
  groupId: string,
  playerId: string
): Promise<void> {
  if (!groupId || groupId === LOCAL_WORKSPACE_ID || !firebaseAuth.currentUser) {
    return;
  }
  await Promise.all([
    deleteDoc(playerDocRef(groupId, playerId)),
    setDoc(tombstoneDocRef(groupId, `player_${playerId}`), {
      kind: 'player',
      targetId: playerId,
      deletedAt: Date.now(),
    }),
  ]);
}

export async function pushMatchToGroup(
  groupId: string,
  match: Match
): Promise<void> {
  if (!groupId || groupId === LOCAL_WORKSPACE_ID || !firebaseAuth.currentUser) {
    return;
  }
  await setDoc(matchDocRef(groupId, match.id), stripUndefined(match));
}

export async function deleteMatchFromGroup(
  groupId: string,
  matchId: string
): Promise<void> {
  if (!groupId || groupId === LOCAL_WORKSPACE_ID || !firebaseAuth.currentUser) {
    return;
  }
  // Delete match first so server-side host write-protection blocks before any tombstone is written
  await deleteDoc(matchDocRef(groupId, matchId));
  await setDoc(tombstoneDocRef(groupId, `match_${matchId}`), {
    kind: 'match',
    targetId: matchId,
    deletedAt: Date.now(),
  });
}

export async function reconcileGroupWithCloud(groupId: string): Promise<{
  uploadedPlayers: number;
  uploadedMatches: number;
  pulledPlayers: number;
  pulledMatches: number;
}> {
  if (!groupId || groupId === LOCAL_WORKSPACE_ID || !firebaseAuth.currentUser) {
    return {
      uploadedPlayers: 0,
      uploadedMatches: 0,
      pulledPlayers: 0,
      pulledMatches: 0,
    };
  }

  const [
    localPlayers,
    localMatches,
    remotePlayersSnap,
    remoteMatchesSnap,
    tombstonesSnap,
  ] = await Promise.all([
    getAllPlayers(groupId),
    getAllMatches(groupId),
    getDocs(playersCol(groupId)),
    getDocs(matchesCol(groupId)),
    getDocs(tombstonesCol(groupId)),
  ]);

  const deletedPlayerIds = new Set<string>();
  const deletedMatchIds = new Set<string>();
  tombstonesSnap.forEach((d) => {
    const data = d.data() as { kind?: string; targetId?: string };
    if (data.kind === 'player' && data.targetId) {
      deletedPlayerIds.add(data.targetId);
    } else if (data.kind === 'match' && data.targetId) {
      deletedMatchIds.add(data.targetId);
    }
  });

  const localPlayerMap = new Map(localPlayers.map((p) => [p.id, p]));
  const remotePlayerMap = new Map<string, Player>();
  remotePlayersSnap.forEach((d) => {
    remotePlayerMap.set(d.id, d.data() as Player);
  });

  let uploadedPlayers = 0;
  let pulledPlayers = 0;

  for (const [id, remotePlayer] of remotePlayerMap.entries()) {
    const local = localPlayerMap.get(id);
    const localTs = local?.updatedAt ?? 0;
    const remoteTs = remotePlayer.updatedAt ?? 0;

    if (local && localTs > remoteTs) {
      await setDoc(playerDocRef(groupId, id), stripUndefined(local));
      uploadedPlayers++;
    } else if (
      !local ||
      remoteTs > localTs ||
      local.name !== remotePlayer.name ||
      local.color !== remotePlayer.color ||
      Boolean(local.archived) !== Boolean(remotePlayer.archived) ||
      local.cozyAvatar !== remotePlayer.cozyAvatar ||
      JSON.stringify(local.tofu ?? null) !== JSON.stringify(remotePlayer.tofu ?? null)
    ) {
      await saveLocalPlayer(remotePlayer, groupId);
      pulledPlayers++;
    }
  }

  for (const [id, localPlayer] of localPlayerMap.entries()) {
    if (remotePlayerMap.has(id)) continue;
    if (deletedPlayerIds.has(id)) {
      await deleteLocalPlayer(id, groupId);
    } else {
      await setDoc(playerDocRef(groupId, id), stripUndefined(localPlayer));
      uploadedPlayers++;
    }
  }

  const localMatchMap = new Map(localMatches.map((m) => [m.id, m]));
  const remoteMatchMap = new Map<string, Match>();
  remoteMatchesSnap.forEach((d) => {
    remoteMatchMap.set(d.id, d.data() as Match);
  });

  let uploadedMatches = 0;
  let pulledMatches = 0;

  const currentUid = firebaseAuth.currentUser?.uid ?? null;
  for (const [id, remoteMatch] of remoteMatchMap.entries()) {
    const local = localMatchMap.get(id);
    const remoteTs = remoteMatch.updatedAt ?? remoteMatch.createdAt ?? 0;
    const localTs = local ? local.updatedAt ?? local.createdAt ?? 0 : -1;
    const remoteLockedForMe =
      Boolean(remoteMatch.writeProtected) &&
      Boolean(remoteMatch.hostUid) &&
      remoteMatch.hostUid !== currentUid;

    if (!local || remoteTs > localTs || remoteLockedForMe) {
      await saveLocalMatch(remoteMatch, groupId);
      pulledMatches++;
    } else if (localTs > remoteTs) {
      try {
        await setDoc(matchDocRef(groupId, id), stripUndefined(local));
        uploadedMatches++;
      } catch {
        // Fallback to remote state if host locked the match while offline
        await saveLocalMatch(remoteMatch, groupId);
        pulledMatches++;
      }
    }
  }

  for (const [id, localMatch] of localMatchMap.entries()) {
    if (remoteMatchMap.has(id)) continue;
    if (deletedMatchIds.has(id)) {
      await deleteLocalMatch(id, groupId);
    } else {
      await setDoc(matchDocRef(groupId, id), stripUndefined(localMatch));
      uploadedMatches++;
    }
  }

  return {
    uploadedPlayers,
    uploadedMatches,
    pulledPlayers,
    pulledMatches,
  };
}

/**
 * Live Firestore sync for a specific friend group.
 * Automatically detects server-side kick (member doc deletion or permission-denied).
 */
export function startGroupRealtimeSync(options: {
  groupId: string;
  isSuperAdmin: boolean;
  onDataChanged: () => Promise<void>;
  onGroupMetaUpdated: (meta: { name: string; inviteCode?: string }) => void;
  onSynced: (timestamp: number) => void;
  onError: (message: string) => void;
  onAccessRevoked: () => void;
  onMemberDesignsUpdated?: (designs: TofuDesignId[]) => void;
}): Unsubscribe {
  const { groupId, isSuperAdmin } = options;
  let active = true;
  let revoked = false;
  let unsubGroup: Unsubscribe | null = null;
  let unsubMember: Unsubscribe | null = null;
  let unsubPlayers: Unsubscribe | null = null;
  let unsubMatches: Unsubscribe | null = null;

  const triggerRevoked = () => {
    if (!active || revoked || isSuperAdmin) return;
    revoked = true;
    options.onAccessRevoked();
  };

  const handleErr = (err: unknown) => {
    if (!active) return;
    if (!isSuperAdmin && getFirestoreErrorCode(err) === 'permission-denied') {
      triggerRevoked();
      return;
    }
    options.onError(translateFirebaseError(err));
  };

  const init = async () => {
    const user = firebaseAuth.currentUser;
    if (!user) {
      if (active) options.onError('Nicht mit der Cloud verbunden.');
      return;
    }

    try {
      await reconcileGroupWithCloud(groupId);
      if (!active) return;
      await options.onDataChanged();
      options.onSynced(Date.now());
    } catch (err) {
      handleErr(err);
      return;
    }

    // Quietly refresh lastSeenAt so Super Admin sees recent activity
    if (!isSuperAdmin) {
      void updateDoc(memberDocRef(groupId, user.uid), {
        uid: user.uid,
        lastSeenAt: Date.now(),
      }).catch(() => {
        // Ignore offline/non-critical errors
      });
    }

    // Watch group metadata (name & rotated invite code)
    unsubGroup = onSnapshot(
      groupDocRef(groupId),
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          const data = snap.data() as Partial<CloudGroupInfo>;
          if (data.name) {
            options.onGroupMetaUpdated({
              name: data.name,
              inviteCode: data.inviteCode,
            });
          }
        } else if (!snap.metadata.fromCache && !isSuperAdmin) {
          triggerRevoked();
        }
      },
      handleErr
    );

    // Watch own membership doc for instant kick detection & Admin-granted Design unlocks
    if (!isSuperAdmin) {
      unsubMember = onSnapshot(
        memberDocRef(groupId, user.uid),
        (snap) => {
          if (!active) return;
          if (!snap.metadata.fromCache && !snap.exists()) {
            triggerRevoked();
            return;
          }
          if (snap.exists() && options.onMemberDesignsUpdated) {
            const data = snap.data() as Partial<GroupMemberInfo>;
            if (Array.isArray(data.unlockedDesigns)) {
              options.onMemberDesignsUpdated(
                data.unlockedDesigns.filter(isValidTofuDesignId)
              );
            }
          }
        },
        handleErr
      );
    }

    let firstPlayersSnap = true;
    unsubPlayers = onSnapshot(
      playersCol(groupId),
      async (snapshot) => {
        if (!active) return;
        if (firstPlayersSnap) {
          firstPlayersSnap = false;
          return;
        }
        try {
          let changed = false;
          for (const change of snapshot.docChanges()) {
            if (change.type === 'added' || change.type === 'modified') {
              await saveLocalPlayer(change.doc.data() as Player, groupId);
              changed = true;
            } else if (change.type === 'removed') {
              await deleteLocalPlayer(change.doc.id, groupId);
              changed = true;
            }
          }
          if (changed && active) {
            await options.onDataChanged();
            options.onSynced(Date.now());
          }
        } catch (err) {
          handleErr(err);
        }
      },
      handleErr
    );

    let firstMatchesSnap = true;
    unsubMatches = onSnapshot(
      matchesCol(groupId),
      async (snapshot) => {
        if (!active) return;
        if (firstMatchesSnap) {
          firstMatchesSnap = false;
          return;
        }
        try {
          const localMatches = await getAllMatches(groupId);
          const localById = new Map(localMatches.map((m) => [m.id, m]));
          let changed = false;

          for (const change of snapshot.docChanges()) {
            if (change.type === 'added' || change.type === 'modified') {
              const remote = change.doc.data() as Match;
              const local = localById.get(remote.id);
              const remoteTs = remote.updatedAt ?? remote.createdAt ?? 0;
              const localTs = local ? local.updatedAt ?? local.createdAt ?? 0 : -1;
              if (!local || remoteTs >= localTs) {
                await saveLocalMatch(remote, groupId);
                changed = true;
              }
            } else if (change.type === 'removed') {
              await deleteLocalMatch(change.doc.id, groupId);
              changed = true;
            }
          }
          if (changed && active) {
            await options.onDataChanged();
            options.onSynced(Date.now());
          }
        } catch (err) {
          handleErr(err);
        }
      },
      handleErr
    );
  };

  void init();

  return () => {
    active = false;
    if (unsubGroup) unsubGroup();
    if (unsubMember) unsubMember();
    if (unsubPlayers) unsubPlayers();
    if (unsubMatches) unsubMatches();
  };
}
