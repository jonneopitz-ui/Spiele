import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Unsubscribe,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import {
  deleteMatch as deleteLocalMatch,
  deletePlayer as deleteLocalPlayer,
  getAllMatches,
  getAllPlayers,
  saveMatch as saveLocalMatch,
  savePlayer as saveLocalPlayer,
} from './db';
import {
  GROUP_DOC_ID,
  GROUP_EMAIL,
  firebaseAuth,
  firestoreDb,
} from './firebase';
import type { Match, Player } from './types';

export type CloudConnectionState =
  | 'disconnected'
  | 'syncing'
  | 'connected'
  | 'error';

export interface CloudSyncStatus {
  state: CloudConnectionState;
  connectedEmail: string | null;
  lastSyncedAt: number | null;
  errorMessage: string | null;
}

const playersCol = () =>
  collection(firestoreDb, 'groups', GROUP_DOC_ID, 'players');
const matchesCol = () =>
  collection(firestoreDb, 'groups', GROUP_DOC_ID, 'matches');
const tombstonesCol = () =>
  collection(firestoreDb, 'groups', GROUP_DOC_ID, 'tombstones');

const playerDocRef = (id: string) =>
  doc(firestoreDb, 'groups', GROUP_DOC_ID, 'players', id);
const matchDocRef = (id: string) =>
  doc(firestoreDb, 'groups', GROUP_DOC_ID, 'matches', id);
const tombstoneDocRef = (id: string) =>
  doc(firestoreDb, 'groups', GROUP_DOC_ID, 'tombstones', id);

/**
 * Recursively removes keys with `undefined` values because Firestore rejects `undefined`.
 */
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

export function isGroupSignedIn(): boolean {
  const email = firebaseAuth.currentUser?.email;
  return Boolean(email && email.toLowerCase() === GROUP_EMAIL.toLowerCase());
}

export function translateAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Falsches Gruppen-Passwort. Bitte erneut versuchen.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Zu viele Fehlversuche. Bitte kurz warten und erneut versuchen.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Keine Internetverbindung für die Anmeldung.';
  }
  if (code === 'permission-denied') {
    return 'Zugriff verweigert – bitte Firestore-Regeln prüfen.';
  }
  return err instanceof Error
    ? err.message
    : 'Anmeldung fehlgeschlagen.';
}

export async function loginToCloudGroup(password: string): Promise<void> {
  const trimmed = password.trim();
  if (!trimmed) {
    throw new Error('Bitte das Gruppen-Passwort eingeben.');
  }
  try {
    await signInWithEmailAndPassword(firebaseAuth, GROUP_EMAIL, trimmed);
  } catch (err) {
    throw new Error(translateAuthError(err));
  }
}

export async function logoutFromCloudGroup(): Promise<void> {
  await signOut(firebaseAuth);
}

export function subscribeCloudAuth(
  onChange: (signedIn: boolean, email: string | null) => void
): Unsubscribe {
  return onAuthStateChanged(firebaseAuth, (user) => {
    const ok = Boolean(
      user?.email && user.email.toLowerCase() === GROUP_EMAIL.toLowerCase()
    );
    onChange(ok, ok ? user?.email ?? GROUP_EMAIL : null);
  });
}

/**
 * Push a single local player create/update to Firestore (no-op if signed out).
 */
export async function pushPlayerToCloud(player: Player): Promise<void> {
  if (!isGroupSignedIn()) return;
  await setDoc(playerDocRef(player.id), stripUndefined(player));
}

/**
 * Remove a player from Firestore and record a tombstone so offline devices won't resurrect it.
 */
export async function deletePlayerFromCloud(playerId: string): Promise<void> {
  if (!isGroupSignedIn()) return;
  await Promise.all([
    deleteDoc(playerDocRef(playerId)),
    setDoc(tombstoneDocRef(`player_${playerId}`), {
      kind: 'player',
      targetId: playerId,
      deletedAt: Date.now(),
    }),
  ]);
}

/**
 * Push a single local match create/update to Firestore (no-op if signed out).
 */
export async function pushMatchToCloud(match: Match): Promise<void> {
  if (!isGroupSignedIn()) return;
  await setDoc(matchDocRef(match.id), stripUndefined(match));
}

/**
 * Remove a match from Firestore and record a tombstone so offline devices won't resurrect it.
 */
export async function deleteMatchFromCloud(matchId: string): Promise<void> {
  if (!isGroupSignedIn()) return;
  await Promise.all([
    deleteDoc(matchDocRef(matchId)),
    setDoc(tombstoneDocRef(`match_${matchId}`), {
      kind: 'match',
      targetId: matchId,
      deletedAt: Date.now(),
    }),
  ]);
}

/**
 * Full bidirectional merge between local IndexedDB and Firestore:
 * - Respects tombstones so deleted items don't reappear
 * - Pulls remote-only or newer matches/players into local IndexedDB
 * - Uploads local-only or newer matches/players to Firestore
 */
export async function reconcileLocalAndCloud(): Promise<{
  uploadedPlayers: number;
  uploadedMatches: number;
  pulledPlayers: number;
  pulledMatches: number;
}> {
  if (!isGroupSignedIn()) {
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
    getAllPlayers(),
    getAllMatches(),
    getDocs(playersCol()),
    getDocs(matchesCol()),
    getDocs(tombstonesCol()),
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

  // Compare players present in remote (including optional cozyAvatar)
  for (const [id, remotePlayer] of remotePlayerMap.entries()) {
    const local = localPlayerMap.get(id);
    const localExt = local as (Player & { cozyAvatar?: string; updatedAt?: number }) | undefined;
    const remoteExt = remotePlayer as Player & { cozyAvatar?: string; updatedAt?: number };
    const localTs = localExt?.updatedAt ?? 0;
    const remoteTs = remoteExt.updatedAt ?? 0;

    if (local && localTs > remoteTs) {
      await setDoc(playerDocRef(id), stripUndefined(local));
      uploadedPlayers++;
    } else if (
      !local ||
      remoteTs > localTs ||
      local.name !== remotePlayer.name ||
      local.color !== remotePlayer.color ||
      Boolean(local.archived) !== Boolean(remotePlayer.archived) ||
      localExt?.cozyAvatar !== remoteExt.cozyAvatar
    ) {
      await saveLocalPlayer(remotePlayer);
      pulledPlayers++;
    }
  }

  // Push local-only players to cloud (or delete locally if tombstoned)
  for (const [id, localPlayer] of localPlayerMap.entries()) {
    if (remotePlayerMap.has(id)) continue;
    if (deletedPlayerIds.has(id)) {
      await deleteLocalPlayer(id);
    } else {
      await setDoc(playerDocRef(id), stripUndefined(localPlayer));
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

  // Compare matches present in remote
  for (const [id, remoteMatch] of remoteMatchMap.entries()) {
    const local = localMatchMap.get(id);
    const remoteTs = remoteMatch.updatedAt ?? remoteMatch.createdAt ?? 0;
    const localTs = local ? local.updatedAt ?? local.createdAt ?? 0 : -1;

    if (!local || remoteTs > localTs) {
      await saveLocalMatch(remoteMatch);
      pulledMatches++;
    } else if (localTs > remoteTs) {
      await setDoc(matchDocRef(id), stripUndefined(local));
      uploadedMatches++;
    }
  }

  // Push local-only matches to cloud (or delete locally if tombstoned)
  for (const [id, localMatch] of localMatchMap.entries()) {
    if (remoteMatchMap.has(id)) continue;
    if (deletedMatchIds.has(id)) {
      await deleteLocalMatch(id);
    } else {
      await setDoc(matchDocRef(id), stripUndefined(localMatch));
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
 * Starts live Firestore subscriptions for both players and matches.
 * Automatically updates local IndexedDB and triggers UI reload whenever any device saves changes.
 */
export function startCloudRealtimeSync(options: {
  onDataChanged: () => Promise<void>;
  onSynced: (timestamp: number) => void;
  onError: (message: string) => void;
}): Unsubscribe {
  let active = true;
  let unsubPlayers: Unsubscribe | null = null;
  let unsubMatches: Unsubscribe | null = null;

  const init = async () => {
    try {
      await reconcileLocalAndCloud();
      if (!active) return;
      await options.onDataChanged();
      options.onSynced(Date.now());
    } catch (err) {
      if (!active) return;
      options.onError(translateAuthError(err));
      return;
    }

    let firstPlayersSnap = true;
    unsubPlayers = onSnapshot(
      playersCol(),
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
              await saveLocalPlayer(change.doc.data() as Player);
              changed = true;
            } else if (change.type === 'removed') {
              await deleteLocalPlayer(change.doc.id);
              changed = true;
            }
          }
          if (changed && active) {
            await options.onDataChanged();
            options.onSynced(Date.now());
          }
        } catch (err) {
          if (active) options.onError(translateAuthError(err));
        }
      },
      (err) => {
        if (active) options.onError(translateAuthError(err));
      }
    );

    let firstMatchesSnap = true;
    unsubMatches = onSnapshot(
      matchesCol(),
      async (snapshot) => {
        if (!active) return;
        if (firstMatchesSnap) {
          firstMatchesSnap = false;
          return;
        }
        try {
          const localMatches = await getAllMatches();
          const localById = new Map(localMatches.map((m) => [m.id, m]));
          let changed = false;

          for (const change of snapshot.docChanges()) {
            if (change.type === 'added' || change.type === 'modified') {
              const remote = change.doc.data() as Match;
              const local = localById.get(remote.id);
              const remoteTs = remote.updatedAt ?? remote.createdAt ?? 0;
              const localTs = local ? local.updatedAt ?? local.createdAt ?? 0 : -1;
              if (!local || remoteTs >= localTs) {
                await saveLocalMatch(remote);
                changed = true;
              }
            } else if (change.type === 'removed') {
              await deleteLocalMatch(change.doc.id);
              changed = true;
            }
          }
          if (changed && active) {
            await options.onDataChanged();
            options.onSynced(Date.now());
          }
        } catch (err) {
          if (active) options.onError(translateAuthError(err));
        }
      },
      (err) => {
        if (active) options.onError(translateAuthError(err));
      }
    );
  };

  void init();

  return () => {
    active = false;
    if (unsubPlayers) unsubPlayers();
    if (unsubMatches) unsubMatches();
  };
}
