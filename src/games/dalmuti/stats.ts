import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { GameStatColumn, GameStatRow, Match, Player } from '../../core/types';
import type { DalmutiConfig, DalmutiRoleId, DalmutiRoundData } from './types';

export interface DalmutiRoleSummaryRow {
  playerId: string;
  playerName: string;
  playerColor: string;
  roundsPlayed: number;
  maxStreak: number;
  roleCounts: Record<DalmutiRoleId, number>;
}

export const DALMUTI_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'totalPoints', label: 'Punkte (Runden)', shortLabel: 'Pkt.', align: 'right' },
  { key: 'avgPoints', label: 'Ø Punkte / Runde', shortLabel: 'Ø Pkt', align: 'right' },
  { key: 'avgRank', label: 'Ø Platzierung', shortLabel: 'Ø Rang', align: 'right' },
  { key: 'maxStreak', label: 'Längste Regentschaft (Platz 1 in Folge)', shortLabel: 'Serie #1', align: 'right' },
  { key: 'roleGD', label: 'Große:r Dalmuti', shortLabel: 'Gr.Dal.', align: 'right' },
  { key: 'roleKD', label: 'Kleine:r Dalmuti', shortLabel: 'Kl.Dal.', align: 'right' },
  { key: 'roleH', label: 'Händler:in', shortLabel: 'Händl.', align: 'right' },
  { key: 'roleKDi', label: 'Kleine:r Diener:in', shortLabel: 'Kl.Die.', align: 'right' },
  { key: 'roleGDi', label: 'Große:r Diener:in', shortLabel: 'Gr.Die.', align: 'right' },
];

interface PlayerAcc {
  playerId: string;
  name: string;
  color: string;
  matchesPlayed: number;
  finishedMatches: number;
  wins: number;
  roundsPlayed: number;
  pointsRoundsPlayed: number;
  totalRoundPoints: number;
  rankSum: number;
  maxStreak: number;
  roleCounts: Record<DalmutiRoleId, number>;
}

function buildDalmutiAccumulators(
  matches: Match<DalmutiConfig, DalmutiRoundData>[],
  players: Player[]
): PlayerAcc[] {
  const map = new Map<string, PlayerAcc>();

  const ensure = (
    pid: string,
    match: Match<DalmutiConfig, DalmutiRoundData>,
    idx: number
  ): PlayerAcc => {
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
        pointsRoundsPlayed: 0,
        totalRoundPoints: 0,
        rankSum: 0,
        maxStreak: 0,
        roleCounts: {
          grosser_dalmuti: 0,
          kleiner_dalmuti: 0,
          haendler: 0,
          kleiner_diener: 0,
          grosser_diener: 0,
        },
      };
      map.set(pid, acc);
    }
    return acc;
  };

  for (const match of matches) {
    const isPointsMatch = match.config?.scoringMode !== 'ranks';
    const currentStreak: Record<string, number> = {};

    match.playerIds.forEach((pid, idx) => {
      const acc = ensure(pid, match, idx);
      acc.matchesPlayed += 1;
      currentStreak[pid] = 0;
      if (match.status === 'finished') {
        acc.finishedMatches += 1;
        if (match.winnerIds.includes(pid)) {
          acc.wins += 1;
        }
      }
    });

    for (const round of match.rounds) {
      const ranking = round.data?.ranking ?? [];
      ranking.forEach((pid, rankIdx) => {
        const acc = ensure(pid, match, match.playerIds.indexOf(pid));
        acc.roundsPlayed += 1;
        acc.rankSum += rankIdx + 1;

        if (isPointsMatch) {
          acc.pointsRoundsPlayed += 1;
          acc.totalRoundPoints += round.scores[pid] ?? 0;
        }

        const role = round.data?.roles?.[pid];
        if (role) {
          acc.roleCounts[role] = (acc.roleCounts[role] ?? 0) + 1;
        }

        if (role === 'grosser_dalmuti') {
          currentStreak[pid] = (currentStreak[pid] ?? 0) + 1;
          if (currentStreak[pid] > acc.maxStreak) {
            acc.maxStreak = currentStreak[pid];
          }
        } else {
          currentStreak[pid] = 0;
        }
      });
    }
  }

  return Array.from(map.values());
}

export function computeDalmutiPlayerStats(
  matches: Match<DalmutiConfig, DalmutiRoundData>[],
  players: Player[]
): GameStatRow[] {
  const accs = buildDalmutiAccumulators(matches, players);

  return accs
    .map((acc) => {
      const winRate =
        acc.finishedMatches > 0
          ? Math.round((acc.wins / acc.finishedMatches) * 100)
          : 0;
      const avgPoints =
        acc.pointsRoundsPlayed > 0
          ? (acc.totalRoundPoints / acc.pointsRoundsPlayed).toFixed(1)
          : '–';
      const avgRank =
        acc.roundsPlayed > 0
          ? (acc.rankSum / acc.roundsPlayed).toFixed(2)
          : '–';

      return {
        playerId: acc.playerId,
        playerName: acc.name,
        playerColor: acc.color,
        matchesPlayed: acc.matchesPlayed,
        wins: acc.wins,
        winRate,
        metrics: {
          totalPoints: acc.pointsRoundsPlayed > 0 ? acc.totalRoundPoints : '–',
          avgPoints,
          avgRank,
          maxStreak: acc.maxStreak,
          roleGD: acc.roleCounts.grosser_dalmuti,
          roleKD: acc.roleCounts.kleiner_dalmuti,
          roleH: acc.roleCounts.haendler,
          roleKDi: acc.roleCounts.kleiner_diener,
          roleGDi: acc.roleCounts.grosser_diener,
        },
      };
    })
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      const ptsA = typeof a.metrics.totalPoints === 'number' ? a.metrics.totalPoints : -1;
      const ptsB = typeof b.metrics.totalPoints === 'number' ? b.metrics.totalPoints : -1;
      if (ptsB !== ptsA) return ptsB - ptsA;
      return b.matchesPlayed - a.matchesPlayed;
    });
}

export function computeDalmutiRoleBreakdown(
  matches: Match<DalmutiConfig, DalmutiRoundData>[],
  players: Player[]
): DalmutiRoleSummaryRow[] {
  return buildDalmutiAccumulators(matches, players)
    .filter((acc) => acc.roundsPlayed > 0)
    .map((acc) => ({
      playerId: acc.playerId,
      playerName: acc.name,
      playerColor: acc.color,
      roundsPlayed: acc.roundsPlayed,
      maxStreak: acc.maxStreak,
      roleCounts: acc.roleCounts,
    }))
    .sort((a, b) => {
      if (b.roleCounts.grosser_dalmuti !== a.roleCounts.grosser_dalmuti) {
        return b.roleCounts.grosser_dalmuti - a.roleCounts.grosser_dalmuti;
      }
      return b.roundsPlayed - a.roundsPlayed;
    });
}
