import type { Match, Player } from './types';

export function getPlayerName(
  playerId: string,
  players: Player[],
  match?: Match
): string {
  const found = players.find((p) => p.id === playerId);
  if (found) return found.name;
  if (match?.playerNamesSnapshot?.[playerId]) {
    return match.playerNamesSnapshot[playerId];
  }
  return 'Unbekannt';
}

export function getPlayerColor(playerId: string, players: Player[], indexFallback = 0): string {
  const found = players.find((p) => p.id === playerId);
  if (found) return found.color;
  const palette = ['#0ea5e9', '#10b981', '#f59e0b', '#e11d48', '#8b5cf6', '#ec4899'];
  return palette[indexFallback % palette.length];
}

export function computeCumulativeTotals(match: Match): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const pid of match.playerIds) {
    totals[pid] = match.initialScores?.[pid] ?? 0;
  }
  for (const round of match.rounds) {
    for (const pid of match.playerIds) {
      totals[pid] = (totals[pid] ?? 0) + (round.scores[pid] ?? 0);
    }
  }
  return totals;
}

export function formatDateShort(timestamp: number): string {
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}
