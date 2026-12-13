import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { GameStatColumn, GameStatRow, Match, Player } from '../../core/types';
import type { Flip7Config, Flip7RoundData } from './types';

export const FLIP7_CLASSIC_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'avgRound', label: 'Ø / Runde', shortLabel: 'Ø/Rd', align: 'right' },
  { key: 'bestRound', label: 'Beste Rd.', shortLabel: 'Max', align: 'right' },
  { key: 'worstRound', label: 'Tiefste Rd.', shortLabel: 'Min', align: 'right' },
  { key: 'bustRate', label: 'Verzockt', shortLabel: 'Bust', align: 'right' },
  { key: 'flip7Count', label: 'Flip 7s', shortLabel: 'F7', align: 'right' },
];

export const FLIP7_VENGEANCE_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'avgRound', label: 'Ø / Runde', shortLabel: 'Ø/Rd', align: 'right' },
  { key: 'bestRound', label: 'Beste Rd.', shortLabel: 'Max', align: 'right' },
  { key: 'worstRound', label: 'Tiefste Rd.', shortLabel: 'Min', align: 'right' },
  { key: 'bustRate', label: 'Verzockt', shortLabel: 'Bust', align: 'right' },
  { key: 'flip7Count', label: 'Flip 7s', shortLabel: 'F7', align: 'right' },
  { key: 'attacksDealt', label: '−15 ausget.', shortLabel: '−15→', align: 'right' },
  { key: 'attacksReceived', label: '−15 kass.', shortLabel: '→−15', align: 'right' },
];

export function computeFlip7PlayerStats(
  matches: Match<Flip7Config, Flip7RoundData>[],
  players: Player[]
): GameStatRow[] {
  interface Acc {
    playerId: string;
    name: string;
    color: string;
    matchesPlayed: number;
    finishedMatches: number;
    wins: number;
    roundsPlayed: number;
    totalPoints: number;
    bestRound: number;
    worstRound: number;
    busts: number;
    flip7s: number;
    attacksDealt: number;
    attacksReceived: number;
  }

  const map = new Map<string, Acc>();

  const ensureAcc = (pid: string, match: Match<Flip7Config, Flip7RoundData>, idx: number): Acc => {
    let acc = map.get(pid);
    if (!acc) {
      acc = {
        playerId: pid,
        name: getPlayerName(pid, players, match),
        color: getPlayerColor(pid, players, idx),
        matchesPlayed: 0,
        finishedMatches: 0,
        wins: 0,
        roundsPlayed: 0,
        totalPoints: 0,
        bestRound: -Infinity,
        worstRound: Infinity,
        busts: 0,
        flip7s: 0,
        attacksDealt: 0,
        attacksReceived: 0,
      };
      map.set(pid, acc);
    }
    return acc;
  };

  for (const match of matches) {
    match.playerIds.forEach((pid, idx) => {
      const acc = ensureAcc(pid, match, idx);
      acc.matchesPlayed += 1;
      if (match.status === 'finished') {
        acc.finishedMatches += 1;
        if (match.winnerIds.includes(pid)) {
          acc.wins += 1;
        }
      }
    });

    for (const round of match.rounds) {
      const data = round.data;
      match.playerIds.forEach((pid, idx) => {
        const acc = ensureAcc(pid, match, idx);
        const pts = round.scores[pid] ?? 0;
        acc.roundsPlayed += 1;
        acc.totalPoints += pts;
        if (pts > acc.bestRound) acc.bestRound = pts;
        if (pts < acc.worstRound) acc.worstRound = pts;

        const res = data?.results?.[pid];
        if (res?.isBust) acc.busts += 1;
        if (res?.isFlip7) acc.flip7s += 1;
      });

      if (data?.attacks) {
        for (const atk of data.attacks) {
          const from = map.get(atk.fromPlayerId);
          const to = map.get(atk.toPlayerId);
          if (from) from.attacksDealt += 1;
          if (to) to.attacksReceived += 1;
        }
      }
    }
  }

  const rows: GameStatRow[] = [];
  for (const acc of map.values()) {
    const winRate =
      acc.finishedMatches > 0 ? Math.round((acc.wins / acc.finishedMatches) * 100) : 0;
    const avgRound =
      acc.roundsPlayed > 0 ? (acc.totalPoints / acc.roundsPlayed).toFixed(1) : '–';
    const bustRate =
      acc.roundsPlayed > 0 ? `${Math.round((acc.busts / acc.roundsPlayed) * 100)}%` : '–';

    rows.push({
      playerId: acc.playerId,
      playerName: acc.name,
      playerColor: acc.color,
      matchesPlayed: acc.matchesPlayed,
      wins: acc.wins,
      winRate,
      metrics: {
        avgRound,
        bestRound: acc.roundsPlayed > 0 ? acc.bestRound : '–',
        worstRound: acc.roundsPlayed > 0 ? acc.worstRound : '–',
        bustRate,
        flip7Count: acc.flip7s,
        attacksDealt: acc.attacksDealt,
        attacksReceived: acc.attacksReceived,
      },
    });
  }

  return rows.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.matchesPlayed - a.matchesPlayed;
  });
}
