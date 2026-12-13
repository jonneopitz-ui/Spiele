import type { BackupPayload, Match, Player } from './types';

const DB_NAME = 'spieleblock_db';
const DB_VERSION = 1;
const STORE_PLAYERS = 'players';
const STORE_MATCHES = 'matches';

export const PLAYER_COLORS = [
  '#0ea5e9', // sky
  '#10b981', // emerald
  '#f59e0b', // amber
  '#e11d48', // rose
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
  '#6366f1', // indigo
  '#84cc16', // lime
];

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function pickNextColor(existingPlayers: Player[]): string {
  const usedCounts = new Map<string, number>();
  for (const c of PLAYER_COLORS) usedCounts.set(c, 0);
  for (const p of existingPlayers) {
    usedCounts.set(p.color, (usedCounts.get(p.color) ?? 0) + 1);
  }
  let bestColor = PLAYER_COLORS[0];
  let bestCount = Infinity;
  for (const c of PLAYER_COLORS) {
    const count = usedCounts.get(c) ?? 0;
    if (count < bestCount) {
      bestCount = count;
      bestColor = c;
    }
  }
  return bestColor;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PLAYERS)) {
        db.createObjectStore(STORE_PLAYERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_MATCHES)) {
        const matchStore = db.createObjectStore(STORE_MATCHES, { keyPath: 'id' });
        matchStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        matchStore.createIndex('gameId', 'gameId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB konnte nicht geöffnet werden.'));
  });
}

async function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = operation(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getAllPlayers(): Promise<Player[]> {
  const list = await runTx<Player[]>(STORE_PLAYERS, 'readonly', (s) => s.getAll());
  return list.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

export async function savePlayer(player: Player): Promise<void> {
  await runTx(STORE_PLAYERS, 'readwrite', (s) => s.put(player));
}

export async function deletePlayer(id: string): Promise<void> {
  await runTx(STORE_PLAYERS, 'readwrite', (s) => s.delete(id));
}

export async function getAllMatches(): Promise<Match[]> {
  const list = await runTx<Match[]>(STORE_MATCHES, 'readonly', (s) => s.getAll());
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveMatch(match: Match): Promise<void> {
  await runTx(STORE_MATCHES, 'readwrite', (s) => s.put(match));
}

export async function deleteMatch(id: string): Promise<void> {
  await runTx(STORE_MATCHES, 'readwrite', (s) => s.delete(id));
}

export async function exportBackup(): Promise<BackupPayload> {
  const [players, matches] = await Promise.all([getAllPlayers(), getAllMatches()]);
  return {
    schemaVersion: 1,
    app: 'spieleblock',
    exportedAt: new Date().toISOString(),
    players,
    matches,
  };
}

export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Ungültige JSON-Datei.');
  }
  const obj = raw as Record<string, unknown>;
  if (obj.app !== 'spieleblock' || !Array.isArray(obj.players) || !Array.isArray(obj.matches)) {
    throw new Error('Diese Datei ist kein gültiges Spieleblock-Backup.');
  }
  return obj as unknown as BackupPayload;
}

export async function importBackup(
  payload: BackupPayload,
  mode: 'merge' | 'replace'
): Promise<{ playersCount: number; matchesCount: number }> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_PLAYERS, STORE_MATCHES], 'readwrite');
    const pStore = tx.objectStore(STORE_PLAYERS);
    const mStore = tx.objectStore(STORE_MATCHES);

    if (mode === 'replace') {
      pStore.clear();
      mStore.clear();
    }

    for (const p of payload.players) {
      if (p && typeof p.id === 'string' && typeof p.name === 'string') {
        pStore.put(p);
      }
    }
    for (const m of payload.matches) {
      if (m && typeof m.id === 'string' && typeof m.gameId === 'string') {
        mStore.put(m);
      }
    }

    tx.oncomplete = () => {
      db.close();
      resolve({
        playersCount: payload.players.length,
        matchesCount: payload.matches.length,
      });
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Fehler beim Importieren des Backups.'));
    };
  });
}
