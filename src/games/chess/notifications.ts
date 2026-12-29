import { squareToAlgebraic } from './engine';
import type { ChessMoveRecord } from './types';

const CHESS_NOTIFY_PREF_KEY = 'spieleblock_chess_notify_v1';

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function loadChessNotifyPref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(CHESS_NOTIFY_PREF_KEY) === 'on';
  } catch {
    return false;
  }
}

export function saveChessNotifyPref(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CHESS_NOTIFY_PREF_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage errors
  }
}

export async function requestChessNotificationPermission(): Promise<
  'granted' | 'denied' | 'unsupported'
> {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  if (Notification.permission === 'granted') {
    saveChessNotifyPref(true);
    return 'granted';
  }
  if (Notification.permission === 'denied') {
    saveChessNotifyPref(false);
    return 'denied';
  }
  try {
    const res = await Notification.requestPermission();
    const ok = res === 'granted';
    saveChessNotifyPref(ok);
    return ok ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export function isChessNotificationActive(): boolean {
  return (
    isBrowserNotificationSupported() &&
    Notification.permission === 'granted' &&
    loadChessNotifyPref()
  );
}

export function showChessTurnBrowserNotification(params: {
  matchId: string;
  opponentName: string;
  moveSan: string;
  onOpenMatch?: (matchId: string) => void;
}): void {
  if (!isChessNotificationActive()) return;
  try {
    const notif = new Notification('♟️ Schach: Du bist dran!', {
      body: `${params.opponentName} hat ${params.moveSan} gezogen.`,
      icon: 'pwa-192x192.png',
      tag: `spieleblock-chess-${params.matchId}`,
    });
    notif.onclick = () => {
      window.focus();
      if (params.onOpenMatch) {
        params.onOpenMatch(params.matchId);
      }
      notif.close();
    };
  } catch {
    // Ignore on platforms restricting direct Notification constructor
  }
}

export function buildChessMatchShareUrl(matchId: string): string {
  if (typeof window === 'undefined') return '';
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#match=${encodeURIComponent(matchId)}`;
}

export function extractMatchIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  const m = hash.match(/match=([^&]+)/);
  if (!m) return null;
  const id = decodeURIComponent(m[1]).trim();
  if (!id) return null;
  try {
    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', cleanUrl);
  } catch {
    // Ignore history API errors
  }
  return id;
}

export async function shareChessMove(params: {
  matchId: string;
  actorName: string;
  opponentName: string;
  move: ChessMoveRecord;
}): Promise<'shared' | 'copied' | 'failed'> {
  const fromSq = squareToAlgebraic(params.move.from);
  const toSq = squareToAlgebraic(params.move.to);
  const fullMove = Math.ceil(params.move.ply / 2);
  const url = buildChessMatchShareUrl(params.matchId);
  const text = `♟️ Schach (Zug ${fullMove}): ${params.actorName} hat ${params.move.san} (${fromSq}→${toSq}) gezogen – ${params.opponentName}, du bist dran!`;

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: 'Spieleblock · Schach',
        text,
        url,
      });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'failed';
    }
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      return 'copied';
    }
  } catch {
    // Fallback below
  }

  return 'failed';
}

export async function shareMultiChessMove(params: {
  matchId: string;
  actorName: string;
  actorColorLabel: string;
  nextName: string;
  notation: string;
  boardKind: '3p_hex' | '4p_cross';
}): Promise<'shared' | 'copied' | 'failed'> {
  const url = buildChessMatchShareUrl(params.matchId);
  const modeLbl = params.boardKind === '3p_hex' ? '3P-Schach' : '4P-Schach';
  const text = `♟️ ${modeLbl}: ${params.actorName} (${params.actorColorLabel}) hat ${params.notation} gezogen – ${params.nextName}, du bist dran!`;

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: `Spieleblock · ${modeLbl}`,
        text,
        url,
      });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'failed';
    }
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      return 'copied';
    }
  } catch {
    // Fallback below
  }

  return 'failed';
}
