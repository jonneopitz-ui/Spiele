import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { GameStatColumn, GameStatRow, Match, Player } from '../../core/types';
import { getActiveSpecialPointRules } from './specialPoints';
import type { DokoConfig, DokoRoundData } from './types';

export const DOKO_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'totalPoints', label: 'Gesamtpunkte', shortLabel: 'Pkt.', align: 'right' },
  { key: 'reRate', label: 'Re-Quote (Gew./Gesp.)', shortLabel: 'Re%', align: 'right' },
  { key: 'kontraRate', label: 'Kontra-Quote', shortLabel: 'Kontra%', align: 'right' },
  { key: 'soloRate', label: 'Solo-Quote', shortLabel: 'Solo%', align: 'right' },
  { key: 'avgGameValue', label: 'Ø Spielwert', shortLabel: 'Ø Wert', align: 'right' },
  { key: 'bestGame', label: 'Höchster Gewinn', shortLabel: 'Max', align: 'right' },
  { key: 'worstGame', label: 'Höchster Verlust', shortLabel: 'Min', align: 'right' },
  { key: 'specialsTotal', label: 'Sonderpunkte (Rechner)', shortLabel: 'Sonder', align: 'right' },
];

export interface DokoPlayerDetailRow {
  playerId: string;
  playerName: string;
  playerColor: string;
  rePlayed: number;
  reWon: number;
  kontraPlayed: number;
  kontraWon: number;
  soloPlayed: number;
  soloWon: number;
  specialsByRule: Record<string, number>;
}

interface DokoAcc {
  playerId: string;
  name: string;
  color: string;
  matchesPlayed: number;
  finishedMatches: number;
  wins: number;
  totalPoints: number;
  roundsPlayed: number;
  gameValueSum: number;
  rePlayed: number;
  reWon: number;
  kontraPlayed: number;
  kontraWon: number;
  soloPlayed: number;
  soloWon: number;
  bestGame: number;
  worstGame: number;
  specialsTotal: number;
  specialsByRule: Record<string, number>;
}

function buildDokoAccumulators(
  matches: Match<DokoConfig, DokoRoundData>[],
  players: Player[]
): DokoAcc[] {
  const map = new Map<string, DokoAcc>();
  const activeRules = getActiveSpecialPointRules();

  const ensure = (
    pid: string,
    match: Match<DokoConfig, DokoRoundData>,
    idx: number
  ): DokoAcc => {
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
        roundsPlayed: 0,
        gameValueSum: 0,
        rePlayed: 0,
        reWon: 0,
        kontraPlayed: 0,
        kontraWon: 0,
        soloPlayed: 0,
        soloWon: 0,
        bestGame: -Infinity,
        worstGame: Infinity,
        specialsTotal: 0,
        specialsByRule: {},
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
      const d = round.data;
      const activeIds = d?.seats?.activeTableIds ?? match.playerIds;

      for (const pid of activeIds) {
        const acc = ensure(pid, match, match.playerIds.indexOf(pid));
        const pts = round.scores[pid] ?? 0;
        acc.totalPoints += pts;
        acc.roundsPlayed += 1;
        acc.gameValueSum += Math.abs(pts);
        if (pts > 0 && pts > acc.bestGame) acc.bestGame = pts;
        if (pts < 0 && pts < acc.worstGame) acc.worstGame = pts;
      }

      if (!d) continue;

      if (d.isSolo) {
        for (const rid of d.rePlayerIds) {
          const acc = ensure(rid, match, match.playerIds.indexOf(rid));
          acc.soloPlayed += 1;
          if (d.winnerParty === 're') acc.soloWon += 1;
        }
        for (const kid of d.kontraPlayerIds) {
          const acc = ensure(kid, match, match.playerIds.indexOf(kid));
          acc.kontraPlayed += 1;
          if (d.winnerParty === 'kontra') acc.kontraWon += 1;
        }
      } else {
        for (const rid of d.rePlayerIds) {
          const acc = ensure(rid, match, match.playerIds.indexOf(rid));
          acc.rePlayed += 1;
          if (d.winnerParty === 're') acc.reWon += 1;
        }
        for (const kid of d.kontraPlayerIds) {
          const acc = ensure(kid, match, match.playerIds.indexOf(kid));
          acc.kontraPlayed += 1;
          if (d.winnerParty === 'kontra') acc.kontraWon += 1;
        }
      }

      // Attribute calculator special points to the party members
      if (d.calculator && !d.isSolo && d.winnerParty) {
        const winnerIds =
          d.winnerParty === 're' ? d.rePlayerIds : d.kontraPlayerIds;
        const loserIds =
          d.winnerParty === 're' ? d.kontraPlayerIds : d.rePlayerIds;

        for (const rule of activeRules) {
          const winCnt = d.calculator.winnerSpecials?.[rule.id] ?? 0;
          if (winCnt > 0) {
            for (const wid of winnerIds) {
              const acc = ensure(wid, match, match.playerIds.indexOf(wid));
              acc.specialsTotal += winCnt * rule.pointsPerCount;
              acc.specialsByRule[rule.id] =
                (acc.specialsByRule[rule.id] ?? 0) + winCnt;
            }
          }
          const loseCnt = d.calculator.loserSpecials?.[rule.id] ?? 0;
          if (loseCnt > 0) {
            for (const lid of loserIds) {
              const acc = ensure(lid, match, match.playerIds.indexOf(lid));
              acc.specialsTotal += loseCnt * rule.pointsPerCount;
              acc.specialsByRule[rule.id] =
                (acc.specialsByRule[rule.id] ?? 0) + loseCnt;
            }
          }
        }
      }
    }
  }

  return Array.from(map.values());
}

export function computeDokoPlayerStats(
  matches: Match<DokoConfig, DokoRoundData>[],
  players: Player[]
): GameStatRow[] {
  return buildDokoAccumulators(matches, players)
    .map((acc) => {
      const winRate =
        acc.finishedMatches > 0
          ? Math.round((acc.wins / acc.finishedMatches) * 100)
          : 0;
      const reRate =
        acc.rePlayed > 0
          ? `${Math.round((acc.reWon / acc.rePlayed) * 100)}%`
          : '–';
      const kontraRate =
        acc.kontraPlayed > 0
          ? `${Math.round((acc.kontraWon / acc.kontraPlayed) * 100)}%`
          : '–';
      const soloRate =
        acc.soloPlayed > 0
          ? `${Math.round((acc.soloWon / acc.soloPlayed) * 100)}%`
          : '–';
      const avgGameValue =
        acc.roundsPlayed > 0
          ? (acc.gameValueSum / acc.roundsPlayed).toFixed(1)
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
          reRate,
          kontraRate,
          soloRate,
          avgGameValue,
          bestGame: Number.isFinite(acc.bestGame) ? `+${acc.bestGame}` : '–',
          worstGame: Number.isFinite(acc.worstGame) ? acc.worstGame : '–',
          specialsTotal: acc.specialsTotal,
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

export function computeDokoDetailBreakdown(
  matches: Match<DokoConfig, DokoRoundData>[],
  players: Player[]
): DokoPlayerDetailRow[] {
  return buildDokoAccumulators(matches, players)
    .filter((acc) => acc.roundsPlayed > 0)
    .map((acc) => ({
      playerId: acc.playerId,
      playerName: acc.name,
      playerColor: acc.color,
      rePlayed: acc.rePlayed,
      reWon: acc.reWon,
      kontraPlayed: acc.kontraPlayed,
      kontraWon: acc.kontraWon,
      soloPlayed: acc.soloPlayed,
      soloWon: acc.soloWon,
      specialsByRule: acc.specialsByRule,
    }))
    .sort((a, b) => b.rePlayed + b.kontraPlayed + b.soloPlayed - (a.rePlayed + a.kontraPlayed + a.soloPlayed));
}
