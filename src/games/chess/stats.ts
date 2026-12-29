import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { GameStatColumn, GameStatRow, Match, Player } from '../../core/types';
import type { ChessConfig, ChessRoundData } from './types';

export const CHESS_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'wins', label: 'Siege', shortLabel: 'S', align: 'right' },
  { key: 'draws', label: 'Remis', shortLabel: 'R', align: 'right' },
  { key: 'losses', label: 'Niederlagen', shortLabel: 'N', align: 'right' },
  { key: 'winRate', label: 'Siegquote', shortLabel: 'Quote', align: 'right' },
  { key: 'mates', label: 'Matt-Siege', shortLabel: 'Matt', align: 'right' },
  { key: 'avgMoves', label: 'Ø Züge', shortLabel: 'Ø Züge', align: 'right' },
];

export function computeChessPlayerStats(
  matches: Match<ChessConfig, ChessRoundData>[],
  players: Player[]
): GameStatRow[] {
  const finished = matches.filter((m) => m.status === 'finished');
  const map = new Map<
    string,
    {
      played: number;
      wins: number;
      draws: number;
      losses: number;
      mates: number;
      totalMoves: number;
      sampleMatch?: Match<ChessConfig, ChessRoundData>;
    }
  >();

  for (const m of finished) {
    const rd = m.rounds[0]?.data;
    const live = m.config.liveState;
    const winnerColor = rd?.winnerColor ?? live?.winnerColor ?? null;
    const endReason = rd?.endReason ?? live?.endReason ?? null;
    const whiteId = rd?.whitePlayerId ?? live?.whitePlayerId ?? m.playerIds[0];
    const blackId = rd?.blackPlayerId ?? live?.blackPlayerId ?? m.playerIds[1];
    const moveCount = rd?.totalMoves ?? Math.ceil((live?.moves.length ?? 0) / 2);

    for (const pid of m.playerIds) {
      const rec = map.get(pid) ?? {
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        mates: 0,
        totalMoves: 0,
        sampleMatch: m,
      };
      rec.played += 1;
      rec.totalMoves += moveCount;
      rec.sampleMatch = m;

      if (winnerColor === 'draw') {
        rec.draws += 1;
      } else if (
        (winnerColor === 'w' && pid === whiteId) ||
        (winnerColor === 'b' && pid === blackId)
      ) {
        rec.wins += 1;
        if (endReason === 'checkmate') rec.mates += 1;
      } else if (winnerColor === 'w' || winnerColor === 'b') {
        rec.losses += 1;
      }

      map.set(pid, rec);
    }
  }

  const rows: GameStatRow[] = [];
  let idx = 0;
  for (const [pid, rec] of map.entries()) {
    const winRate = rec.played > 0 ? (rec.wins / rec.played) * 100 : 0;
    const avgMoves = rec.played > 0 ? rec.totalMoves / rec.played : 0;
    rows.push({
      playerId: pid,
      playerName: getPlayerName(pid, players, rec.sampleMatch),
      playerColor: getPlayerColor(pid, players, idx++),
      matchesPlayed: rec.played,
      wins: rec.wins,
      winRate,
      metrics: {
        wins: rec.wins,
        draws: rec.draws,
        losses: rec.losses,
        winRate: `${Math.round(winRate)}%`,
        mates: rec.mates,
        avgMoves: avgMoves > 0 ? avgMoves.toFixed(1) : '–',
      },
    });
  }

  return rows.sort(
    (a, b) =>
      b.wins - a.wins ||
      b.winRate - a.winRate ||
      b.matchesPlayed - a.matchesPlayed
  );
}
