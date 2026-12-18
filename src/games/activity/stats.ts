import { getPlayerColor, getPlayerName } from '../../core/stats';
import type {
  GameStatColumn,
  GameStatRow,
  Match,
  Player,
} from '../../core/types';
import { DISCIPLINE_META } from './engine';
import type {
  ActivityConfig,
  ActivityDifficulty,
  ActivityDiscipline,
  ActivityRoundData,
} from './types';

export const ACTIVITY_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'explainRate', label: 'Trefferquote Erklären', shortLabel: 'Erkl. %', align: 'right' },
  { key: 'pantomimeRate', label: 'Trefferquote Pantomime', shortLabel: 'Panto %', align: 'right' },
  { key: 'drawRate', label: 'Trefferquote Zeichnen', shortLabel: 'Zeich. %', align: 'right' },
  { key: 'fiveRate', label: '5-Punkte-Quote', shortLabel: '5er %', align: 'right' },
  { key: 'avgPts', label: 'Ø Punkte pro eigenem Zug', shortLabel: 'Ø/Zug', align: 'right' },
  { key: 'steals', label: 'Offene-Runde-Steals / Treffer', shortLabel: 'Steals', align: 'right' },
];

export interface ActivityAwardEntry {
  key: string;
  title: string;
  playerId: string;
  playerName: string;
  playerColor: string;
  valueLabel: string;
  subtitle: string;
}

export interface ActivityDisciplineStat {
  discipline: ActivityDiscipline;
  label: string;
  color: string;
  played: number;
  solved: number;
  pct: number;
}

export interface ActivityDifficultyStat {
  difficulty: ActivityDifficulty;
  label: string;
  played: number;
  solved: number;
  pct: number;
}

export interface ActivityExtraSummary {
  totalTurns: number;
  totalSolved: number;
  openRoundsPlayed: number;
  openRoundsStolen: number;
  disciplines: ActivityDisciplineStat[];
  difficulties: ActivityDifficultyStat[];
  awards: ActivityAwardEntry[];
}

interface PlayerAcc {
  playerId: string;
  name: string;
  color: string;
  played: number;
  finished: number;
  wins: number;
  actedTotal: number;
  actedPoints: number;
  explainPlayed: number;
  explainSolved: number;
  pantoPlayed: number;
  pantoSolved: number;
  drawPlayed: number;
  drawSolved: number;
  fivePlayed: number;
  fiveSolved: number;
  steals: number;
  ffaGuesses: number;
}

function fmtPct(solved: number, played: number): string {
  if (played <= 0) return '–';
  return `${Math.round((solved / played) * 100)}%`;
}

function buildAccumulators(
  matches: Match<ActivityConfig, ActivityRoundData>[],
  players: Player[]
): PlayerAcc[] {
  const map = new Map<string, PlayerAcc>();

  const ensure = (
    pid: string,
    m: Match<ActivityConfig, ActivityRoundData>,
    idx: number
  ): PlayerAcc => {
    let acc = map.get(pid);
    if (!acc) {
      acc = {
        playerId: pid,
        name: getPlayerName(pid, players, m),
        color: getPlayerColor(pid, players, idx),
        played: 0,
        finished: 0,
        wins: 0,
        actedTotal: 0,
        actedPoints: 0,
        explainPlayed: 0,
        explainSolved: 0,
        pantoPlayed: 0,
        pantoSolved: 0,
        drawPlayed: 0,
        drawSolved: 0,
        fivePlayed: 0,
        fiveSolved: 0,
        steals: 0,
        ffaGuesses: 0,
      };
      map.set(pid, acc);
    }
    return acc;
  };

  for (const m of matches) {
    const st = m.config?.liveState;
    m.playerIds.forEach((pid, idx) => {
      const acc = ensure(pid, m, idx);
      acc.played += 1;
      if (m.status === 'finished') {
        acc.finished += 1;
        if (m.winnerIds.includes(pid)) acc.wins += 1;
      }
    });

    if (!st) continue;

    for (const h of st.history) {
      const actorAcc = ensure(
        h.actorPlayerId,
        m,
        Math.max(0, m.playerIds.indexOf(h.actorPlayerId))
      );
      actorAcc.actedTotal += 1;

      const ownSolved =
        h.solved &&
        (st.mode === 'ffa' || !h.teamId || h.solvedByTeamId === h.teamId);

      if (ownSolved) {
        actorAcc.actedPoints += h.pointsAwarded;
      }

      if (h.discipline === 'explain') {
        actorAcc.explainPlayed += 1;
        if (ownSolved) actorAcc.explainSolved += 1;
      } else if (h.discipline === 'pantomime') {
        actorAcc.pantoPlayed += 1;
        if (ownSolved) actorAcc.pantoSolved += 1;
      } else {
        actorAcc.drawPlayed += 1;
        if (ownSolved) actorAcc.drawSolved += 1;
      }

      if (h.difficulty === 5) {
        actorAcc.fivePlayed += 1;
        if (ownSolved) actorAcc.fiveSolved += 1;
      }

      // Open-Round steals (Teams mode: another team solved it!)
      if (
        st.mode === 'teams' &&
        h.isOpenRound &&
        h.solved &&
        h.solvedByTeamId &&
        h.teamId &&
        h.solvedByTeamId !== h.teamId
      ) {
        const stealingTeam = st.teams.find((t) => t.id === h.solvedByTeamId);
        if (stealingTeam) {
          for (const pid of stealingTeam.playerIds) {
            ensure(pid, m, Math.max(0, m.playerIds.indexOf(pid))).steals += 1;
          }
        }
      }

      // FFA successful guess credit
      if (
        st.mode === 'ffa' &&
        h.solved &&
        h.solvedByPlayerId &&
        h.solvedByPlayerId !== h.actorPlayerId
      ) {
        const gAcc = ensure(
          h.solvedByPlayerId,
          m,
          Math.max(0, m.playerIds.indexOf(h.solvedByPlayerId))
        );
        gAcc.ffaGuesses += 1;
        if (h.isOpenRound) {
          gAcc.steals += 1;
        }
      }
    }
  }

  return Array.from(map.values());
}

export function computeActivityPlayerStats(
  matches: Match<ActivityConfig, ActivityRoundData>[],
  players: Player[]
): GameStatRow[] {
  const accs = buildAccumulators(matches, players);

  return accs
    .map((acc) => ({
      playerId: acc.playerId,
      playerName: acc.name,
      playerColor: acc.color,
      matchesPlayed: acc.played,
      wins: acc.wins,
      winRate:
        acc.finished > 0 ? Math.round((acc.wins / acc.finished) * 100) : 0,
      metrics: {
        explainRate: fmtPct(acc.explainSolved, acc.explainPlayed),
        pantomimeRate: fmtPct(acc.pantoSolved, acc.pantoPlayed),
        drawRate: fmtPct(acc.drawSolved, acc.drawPlayed),
        fiveRate: fmtPct(acc.fiveSolved, acc.fivePlayed),
        avgPts:
          acc.actedTotal > 0
            ? (acc.actedPoints / acc.actedTotal).toFixed(1)
            : '–',
        steals: acc.steals,
      },
    }))
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return b.matchesPlayed - a.matchesPlayed;
    });
}

export function computeActivitySummary(
  matches: Match<ActivityConfig, ActivityRoundData>[],
  players: Player[]
): ActivityExtraSummary {
  const discTotals: Record<ActivityDiscipline, { played: number; solved: number }> = {
    explain: { played: 0, solved: 0 },
    pantomime: { played: 0, solved: 0 },
    draw: { played: 0, solved: 0 },
  };
  const diffTotals: Record<ActivityDifficulty, { played: number; solved: number }> = {
    3: { played: 0, solved: 0 },
    4: { played: 0, solved: 0 },
    5: { played: 0, solved: 0 },
  };

  let totalTurns = 0;
  let totalSolved = 0;
  let openRoundsPlayed = 0;
  let openRoundsStolen = 0;

  for (const m of matches) {
    const st = m.config?.liveState;
    if (!st) continue;
    for (const h of st.history) {
      totalTurns += 1;
      if (h.solved) totalSolved += 1;

      discTotals[h.discipline].played += 1;
      if (h.solved) discTotals[h.discipline].solved += 1;

      diffTotals[h.difficulty].played += 1;
      if (h.solved) diffTotals[h.difficulty].solved += 1;

      if (h.isOpenRound) {
        openRoundsPlayed += 1;
        if (
          st.mode === 'teams' &&
          h.solved &&
          h.solvedByTeamId &&
          h.teamId &&
          h.solvedByTeamId !== h.teamId
        ) {
          openRoundsStolen += 1;
        }
      }
    }
  }

  const disciplines: ActivityDisciplineStat[] = (
    ['explain', 'pantomime', 'draw'] as const
  ).map((d) => ({
    discipline: d,
    label: DISCIPLINE_META[d].label,
    color: DISCIPLINE_META[d].color,
    played: discTotals[d].played,
    solved: discTotals[d].solved,
    pct:
      discTotals[d].played > 0
        ? Math.round((discTotals[d].solved / discTotals[d].played) * 100)
        : 0,
  }));

  const difficulties: ActivityDifficultyStat[] = (
    [
      [3, 'Stufe 3 (Leicht)'],
      [4, 'Stufe 4 (Mittel)'],
      [5, 'Stufe 5 (Schwer)'],
    ] as const
  ).map(([lvl, label]) => ({
    difficulty: lvl,
    label,
    played: diffTotals[lvl].played,
    solved: diffTotals[lvl].solved,
    pct:
      diffTotals[lvl].played > 0
        ? Math.round((diffTotals[lvl].solved / diffTotals[lvl].played) * 100)
        : 0,
  }));

  const accs = buildAccumulators(matches, players);
  const awards: ActivityAwardEntry[] = [];

  // 1. Erklärbär
  const topExplain = [...accs]
    .filter((a) => a.explainSolved > 0)
    .sort((a, b) => {
      if (b.explainSolved !== a.explainSolved) return b.explainSolved - a.explainSolved;
      return b.explainSolved / b.explainPlayed - a.explainSolved / a.explainPlayed;
    })[0];
  if (topExplain) {
    awards.push({
      key: 'explain',
      title: 'Erklärbär',
      playerId: topExplain.playerId,
      playerName: topExplain.name,
      playerColor: topExplain.color,
      valueLabel: `${topExplain.explainSolved}×`,
      subtitle: `${fmtPct(topExplain.explainSolved, topExplain.explainPlayed)} beim Erklären`,
    });
  }

  // 2. Pantomime-Profi
  const topPanto = [...accs]
    .filter((a) => a.pantoSolved > 0)
    .sort((a, b) => {
      if (b.pantoSolved !== a.pantoSolved) return b.pantoSolved - a.pantoSolved;
      return b.pantoSolved / b.pantoPlayed - a.pantoSolved / a.pantoPlayed;
    })[0];
  if (topPanto) {
    awards.push({
      key: 'pantomime',
      title: 'Pantomime-Profi',
      playerId: topPanto.playerId,
      playerName: topPanto.name,
      playerColor: topPanto.color,
      valueLabel: `${topPanto.pantoSolved}×`,
      subtitle: `${fmtPct(topPanto.pantoSolved, topPanto.pantoPlayed)} stumm gemeistert`,
    });
  }

  // 3. Picasso
  const topDraw = [...accs]
    .filter((a) => a.drawSolved > 0)
    .sort((a, b) => {
      if (b.drawSolved !== a.drawSolved) return b.drawSolved - a.drawSolved;
      return b.drawSolved / b.drawPlayed - a.drawSolved / a.drawPlayed;
    })[0];
  if (topDraw) {
    awards.push({
      key: 'draw',
      title: 'Picasso',
      playerId: topDraw.playerId,
      playerName: topDraw.name,
      playerColor: topDraw.color,
      valueLabel: `${topDraw.drawSolved}×`,
      subtitle: `${fmtPct(topDraw.drawSolved, topDraw.drawPlayed)} am Zeichenbrett`,
    });
  }

  // 4. Risiko-Fan (meiste 5er geschafft)
  const topFive = [...accs]
    .filter((a) => a.fiveSolved > 0)
    .sort((a, b) => {
      if (b.fiveSolved !== a.fiveSolved) return b.fiveSolved - a.fiveSolved;
      return b.fiveSolved / b.fivePlayed - a.fiveSolved / a.fivePlayed;
    })[0];
  if (topFive) {
    awards.push({
      key: 'risk',
      title: 'Risiko-Fan',
      playerId: topFive.playerId,
      playerName: topFive.name,
      playerColor: topFive.color,
      valueLabel: `${topFive.fiveSolved}× 5er`,
      subtitle: `${fmtPct(topFive.fiveSolved, topFive.fivePlayed)} bei schweren Begriffen`,
    });
  }

  // 5. Abstauber:in (Steals in Offenen Runden oder FFA-Ratekönig:in)
  const topSteal = [...accs]
    .filter((a) => a.steals > 0)
    .sort((a, b) => b.steals - a.steals)[0];
  if (topSteal) {
    awards.push({
      key: 'steal',
      title: 'Abstauber:in',
      playerId: topSteal.playerId,
      playerName: topSteal.name,
      playerColor: topSteal.color,
      valueLabel: `${topSteal.steals}×`,
      subtitle: 'Meiste Offene-Runde-Steals abgestaubt',
    });
  } else {
    const topFfaGuess = [...accs]
      .filter((a) => a.ffaGuesses > 0)
      .sort((a, b) => b.ffaGuesses - a.ffaGuesses)[0];
    if (topFfaGuess) {
      awards.push({
        key: 'steal',
        title: 'Blitz-Rater:in',
        playerId: topFfaGuess.playerId,
        playerName: topFfaGuess.name,
        playerColor: topFfaGuess.color,
        valueLabel: `${topFfaGuess.ffaGuesses}×`,
        subtitle: 'Am häufigsten Begriffe im Jeder-gegen-jeden geknackt',
      });
    }
  }

  return {
    totalTurns,
    totalSolved,
    openRoundsPlayed,
    openRoundsStolen,
    disciplines,
    difficulties,
    awards,
  };
}
