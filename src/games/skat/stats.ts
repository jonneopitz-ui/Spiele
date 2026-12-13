import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { GameStatColumn, GameStatRow, Match, Player } from '../../core/types';
import type { SkatConfig, SkatGameType, SkatRoundData } from './types';

export const SKAT_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'totalPoints', label: 'Gesamtpunkte', shortLabel: 'Pkt.', align: 'right' },
  { key: 'soloPlayed', label: 'Alleinspiele', shortLabel: 'Solo', align: 'right' },
  { key: 'soloWinRate', label: 'Solo-Gewinnquote', shortLabel: 'Solo%', align: 'right' },
  { key: 'avgGameValue', label: 'Ø Spielwert (Basis)', shortLabel: 'Ø Wert', align: 'right' },
  { key: 'bestGame', label: 'Höchstes gewonnenes Spiel', shortLabel: 'Max', align: 'right' },
  { key: 'worstGame', label: 'Teuerstes verlorenes Spiel', shortLabel: 'Min', align: 'right' },
  { key: 'ramschLosses', label: 'Ramsch verloren', shortLabel: 'Ramsch', align: 'right' },
];

export interface SkatTypeBreakdownRow {
  playerId: string;
  playerName: string;
  playerColor: string;
  soloTotal: number;
  byType: Record<SkatGameType | 'untagged' | 'ramsch', { played: number; won: number }>;
}

interface SkatAcc {
  playerId: string;
  name: string;
  color: string;
  matchesPlayed: number;
  finishedMatches: number;
  wins: number;
  totalPoints: number;
  soloPlayed: number;
  soloWon: number;
  soloBaseSum: number;
  bestGame: number;
  worstGame: number;
  ramschLosses: number;
  byType: Record<SkatGameType | 'untagged' | 'ramsch', { played: number; won: number }>;
}

function buildSkatAccumulators(
  matches: Match<SkatConfig, SkatRoundData>[],
  players: Player[]
): SkatAcc[] {
  const map = new Map<string, SkatAcc>();

  const ensure = (
    pid: string,
    match: Match<SkatConfig, SkatRoundData>,
    idx: number
  ): SkatAcc => {
    let acc = map.get(pid);
    if (!acc) {
      acc = {
        playerId: pid,
        name: getPlayerName(pid, players, match),
        color: getPlayerColor(pid, players, idx),
        matchesPlayed: 0,
        finishedMatches: 0,
        wins: 0,
        totalPoints: 0,
        soloPlayed: 0,
        soloWon: 0,
        soloBaseSum: 0,
        bestGame: -Infinity,
        worstGame: Infinity,
        ramschLosses: 0,
        byType: {
          karo: { played: 0, won: 0 },
          herz: { played: 0, won: 0 },
          pik: { played: 0, won: 0 },
          kreuz: { played: 0, won: 0 },
          grand: { played: 0, won: 0 },
          null: { played: 0, won: 0 },
          untagged: { played: 0, won: 0 },
          ramsch: { played: 0, won: 0 },
        },
      };
      map.set(pid, acc);
    }
    return acc;
  };

  for (const match of matches) {
    match.playerIds.forEach((pid, idx) => {
      const acc = ensure(pid, match, idx);
      acc.matchesPlayed += 1;
      acc.totalPoints += match.initialScores?.[pid] ?? 0;
      if (match.status === 'finished') {
        acc.finishedMatches += 1;
        if (match.winnerIds.includes(pid)) {
          acc.wins += 1;
        }
      }
    });

    for (const round of match.rounds) {
      match.playerIds.forEach((pid, idx) => {
        const acc = ensure(pid, match, idx);
        const pts = round.scores[pid] ?? 0;
        acc.totalPoints += pts;
        if (pts > 0 && pts > acc.bestGame) acc.bestGame = pts;
        if (pts < 0 && pts < acc.worstGame) acc.worstGame = pts;
      });

      const d = round.data;
      if (d?.kind === 'solo' && d.soloPlayerId) {
        const acc = ensure(
          d.soloPlayerId,
          match,
          match.playerIds.indexOf(d.soloPlayerId)
        );
        acc.soloPlayed += 1;
        acc.soloBaseSum += d.baseValue ?? 0;
        if (d.won) acc.soloWon += 1;

        const key = d.gameType ?? 'untagged';
        acc.byType[key].played += 1;
        if (d.won) acc.byType[key].won += 1;
      } else if (d?.kind === 'ramsch') {
        if (d.ramschMode === 'loser' && d.ramschTargetIds) {
          for (const tid of d.ramschTargetIds) {
            const acc = ensure(tid, match, match.playerIds.indexOf(tid));
            acc.ramschLosses += 1;
            acc.byType.ramsch.played += 1;
          }
        } else if (d.ramschMode === 'durchmarsch' && d.ramschTargetIds?.[0]) {
          const wid = d.ramschTargetIds[0];
          const acc = ensure(wid, match, match.playerIds.indexOf(wid));
          acc.byType.ramsch.played += 1;
          acc.byType.ramsch.won += 1;
        }
      }
    }
  }

  return Array.from(map.values());
}

export function computeSkatPlayerStats(
  matches: Match<SkatConfig, SkatRoundData>[],
  players: Player[]
): GameStatRow[] {
  return buildSkatAccumulators(matches, players)
    .map((acc) => {
      const winRate =
        acc.finishedMatches > 0
          ? Math.round((acc.wins / acc.finishedMatches) * 100)
          : 0;
      const soloWinRate =
        acc.soloPlayed > 0
          ? `${Math.round((acc.soloWon / acc.soloPlayed) * 100)}%`
          : '–';
      const avgGameValue =
        acc.soloPlayed > 0
          ? (acc.soloBaseSum / acc.soloPlayed).toFixed(1)
          : '–';

      return {
        playerId: acc.playerId,
        playerName: acc.name,
        playerColor: acc.color,
        matchesPlayed: acc.matchesPlayed,
        wins: acc.wins,
        winRate,
        metrics: {
          totalPoints: acc.totalPoints,
          soloPlayed: acc.soloPlayed,
          soloWinRate,
          avgGameValue,
          bestGame: Number.isFinite(acc.bestGame) ? `+${acc.bestGame}` : '–',
          worstGame: Number.isFinite(acc.worstGame) ? acc.worstGame : '–',
          ramschLosses: acc.ramschLosses,
        },
      };
    })
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      const ptsA = typeof a.metrics.totalPoints === 'number' ? a.metrics.totalPoints : 0;
      const ptsB = typeof b.metrics.totalPoints === 'number' ? b.metrics.totalPoints : 0;
      return ptsB - ptsA;
    });
}

export function computeSkatTypeBreakdown(
  matches: Match<SkatConfig, SkatRoundData>[],
  players: Player[]
): SkatTypeBreakdownRow[] {
  return buildSkatAccumulators(matches, players)
    .filter((acc) => acc.soloPlayed > 0 || acc.byType.ramsch.played > 0)
    .map((acc) => ({
      playerId: acc.playerId,
      playerName: acc.name,
      playerColor: acc.color,
      soloTotal: acc.soloPlayed,
      byType: acc.byType,
    }))
    .sort((a, b) => b.soloTotal - a.soloTotal);
}
