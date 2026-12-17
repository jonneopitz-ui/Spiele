import { getPlayerColor, getPlayerName } from '../../core/stats';
import type {
  GameStatColumn,
  GameStatRow,
  Match,
  Player,
} from '../../core/types';
import { getTeamPlayerIds } from './engine';
import type {
  CodenamesConfig,
  CodenamesRoundData,
} from './types';

export const CODENAMES_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'spymasterRate', label: 'Siegquote als Erklärer:in', shortLabel: 'Erkl. %', align: 'right' },
  { key: 'operativeRate', label: 'Siegquote als Ermittler:in', shortLabel: 'Erm. %', align: 'right' },
  { key: 'duetRate', label: 'Duett-Koop-Erfolgsquote', shortLabel: 'Duett %', align: 'right' },
  { key: 'bestClue', label: 'Beste Trefferserie in 1 Zug', shortLabel: 'Max-Serie', align: 'right' },
  { key: 'avgTurnsWin', label: 'Ø Züge bis zum Sieg', shortLabel: 'Ø Züge', align: 'right' },
  { key: 'assassins', label: 'Attentäter-Niederlagen', shortLabel: 'Attent.', align: 'right' },
];

export interface CodenamesAwardEntry {
  key: string;
  title: string;
  playerId?: string;
  playerName: string;
  playerColor: string;
  valueLabel: string;
  subtitle: string;
}

export interface CodenamesExtraSummary {
  classicFinishedCount: number;
  redWins: number;
  blueWins: number;
  classicAssassinEndings: number;
  avgClassicTurns: string;
  duetFinishedCount: number;
  duetWins: number;
  duetLosses: number;
  avgDuetTokensLeft: string;
  awards: CodenamesAwardEntry[];
}

interface PlayerAcc {
  playerId: string;
  name: string;
  color: string;
  played: number;
  finished: number;
  wins: number;
  spymasterGames: number;
  spymasterWins: number;
  operativeGames: number;
  operativeWins: number;
  duetGames: number;
  duetWins: number;
  bestClueHits: number;
  bestClueWord: string;
  winTurnsSum: number;
  winTurnsCount: number;
  assassins: number;
}

function fmtPct(wins: number, games: number): string {
  if (games <= 0) return '–';
  return `${Math.round((wins / games) * 100)}%`;
}

function buildAccumulators(
  matches: Match<CodenamesConfig, CodenamesRoundData>[],
  players: Player[]
): {
  accs: PlayerAcc[];
  bestGlobalClue: {
    hits: number;
    word: string;
    spymasterId: string | null;
    spymasterName: string;
    spymasterColor: string;
    matchLabel: string;
  } | null;
} {
  const map = new Map<string, PlayerAcc>();

  const ensure = (
    pid: string,
    m: Match<CodenamesConfig, CodenamesRoundData>,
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
        spymasterGames: 0,
        spymasterWins: 0,
        operativeGames: 0,
        operativeWins: 0,
        duetGames: 0,
        duetWins: 0,
        bestClueHits: 0,
        bestClueWord: '',
        winTurnsSum: 0,
        winTurnsCount: 0,
        assassins: 0,
      };
      map.set(pid, acc);
    }
    return acc;
  };

  let bestGlobalClue: {
    hits: number;
    word: string;
    spymasterId: string | null;
    spymasterName: string;
    spymasterColor: string;
    matchLabel: string;
  } | null = null;

  for (const m of matches) {
    const st = m.config?.liveState;
    const isFinished = m.status === 'finished';

    // Track per-clue streaks from finished or running history
    if (st && st.clueHistory.length > 0) {
      for (const rec of st.clueHistory) {
        const hits = rec.guesses.filter((g) => g.outcome === 'hit').length;
        if (hits <= 0) continue;

        // Credit explicit spymaster or team spymasters in classic mode
        const creditedSpyIds: string[] = [];
        if (rec.spymasterId && m.playerIds.includes(rec.spymasterId)) {
          creditedSpyIds.push(rec.spymasterId);
        } else if (st.variant === 'classic') {
          const teamSpies =
            rec.actor === 'red'
              ? st.assignments.redSpymasterIds
              : st.assignments.blueSpymasterIds;
          creditedSpyIds.push(...teamSpies);
        } else if (st.variant === 'duet') {
          const sideIds =
            rec.actor === 'A'
              ? st.assignments.sideAIds
              : st.assignments.sideBIds;
          creditedSpyIds.push(...sideIds);
        }

        // Also credit any player who guessed hits in this turn
        const guesserIds = new Set<string>();
        for (const g of rec.guesses) {
          if (g.outcome === 'hit' && g.guesserId && m.playerIds.includes(g.guesserId)) {
            guesserIds.add(g.guesserId);
          }
        }

        const allCredited = new Set([...creditedSpyIds, ...guesserIds]);
        for (const pid of allCredited) {
          const acc = ensure(pid, m, m.playerIds.indexOf(pid));
          if (hits > acc.bestClueHits) {
            acc.bestClueHits = hits;
            acc.bestClueWord = rec.word;
          }
        }

        if (
          !bestGlobalClue ||
          hits > bestGlobalClue.hits ||
          (hits === bestGlobalClue.hits &&
            rec.word !== 'Mündlicher Hinweis' &&
            bestGlobalClue.word === 'Mündlicher Hinweis')
        ) {
          const leadSpyId = creditedSpyIds[0] ?? null;
          bestGlobalClue = {
            hits,
            word: rec.word,
            spymasterId: leadSpyId,
            spymasterName: leadSpyId
              ? getPlayerName(leadSpyId, players, m)
              : rec.actor === 'red'
              ? 'Team Rot'
              : rec.actor === 'blue'
              ? 'Team Blau'
              : `Seite ${rec.actor}`,
            spymasterColor: leadSpyId
              ? getPlayerColor(leadSpyId, players, Math.max(0, m.playerIds.indexOf(leadSpyId)))
              : rec.actor === 'red'
              ? '#ef4444'
              : rec.actor === 'blue'
              ? '#3b82f6'
              : '#10b981',
            matchLabel: st.variant === 'duet' ? 'Duett' : 'Klassisch',
          };
        }
      }
    }

    m.playerIds.forEach((pid, idx) => {
      const acc = ensure(pid, m, idx);
      acc.played += 1;

      if (!isFinished) return;
      acc.finished += 1;
      const won = m.winnerIds.includes(pid);
      if (won) {
        acc.wins += 1;
        if (st && st.turnNumber > 0) {
          acc.winTurnsSum += st.turnNumber;
          acc.winTurnsCount += 1;
        }
      }

      if (!st) return;

      if (st.variant === 'duet') {
        acc.duetGames += 1;
        if (won) acc.duetWins += 1;
        if (st.winner?.reason === 'assassin' && !won) {
          acc.assassins += 1;
        }
      } else {
        const isSpy =
          st.assignments.redSpymasterIds.includes(pid) ||
          st.assignments.blueSpymasterIds.includes(pid);
        const isOp =
          st.assignments.redOperativeIds.includes(pid) ||
          st.assignments.blueOperativeIds.includes(pid);

        if (isSpy) {
          acc.spymasterGames += 1;
          if (won) acc.spymasterWins += 1;
        } else if (isOp) {
          acc.operativeGames += 1;
          if (won) acc.operativeWins += 1;
        }

        if (
          st.winner?.reason === 'assassin' &&
          (st.winner.assassinTriggeredBy === 'red' ||
            st.winner.assassinTriggeredBy === 'blue')
        ) {
          const assassinTeamIds = getTeamPlayerIds(
            st.assignments,
            st.winner.assassinTriggeredBy
          );
          if (assassinTeamIds.includes(pid)) {
            acc.assassins += 1;
          }
        }
      }
    });
  }

  return { accs: Array.from(map.values()), bestGlobalClue };
}

export function computeCodenamesPlayerStats(
  matches: Match<CodenamesConfig, CodenamesRoundData>[],
  players: Player[]
): GameStatRow[] {
  const { accs } = buildAccumulators(matches, players);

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
        spymasterRate: fmtPct(acc.spymasterWins, acc.spymasterGames),
        operativeRate: fmtPct(acc.operativeWins, acc.operativeGames),
        duetRate: fmtPct(acc.duetWins, acc.duetGames),
        bestClue: acc.bestClueHits > 0 ? `${acc.bestClueHits}×` : '–',
        avgTurnsWin:
          acc.winTurnsCount > 0
            ? (acc.winTurnsSum / acc.winTurnsCount).toFixed(1)
            : '–',
        assassins: acc.assassins,
      },
    }))
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return b.matchesPlayed - a.matchesPlayed;
    });
}

export function computeCodenamesSummary(
  matches: Match<CodenamesConfig, CodenamesRoundData>[],
  players: Player[]
): CodenamesExtraSummary {
  const finished = matches.filter(
    (m) => m.status === 'finished' && Boolean(m.config?.liveState?.winner)
  );

  let classicFinishedCount = 0;
  let redWins = 0;
  let blueWins = 0;
  let classicAssassinEndings = 0;
  let classicTurnsSum = 0;

  let duetFinishedCount = 0;
  let duetWins = 0;
  let duetLosses = 0;
  let duetTokensLeftSum = 0;

  for (const m of finished) {
    const st = m.config?.liveState;
    if (!st || !st.winner) continue;
    if (st.variant === 'classic') {
      classicFinishedCount += 1;
      classicTurnsSum += st.turnNumber;
      if (st.winner.outcome === 'red') redWins += 1;
      else if (st.winner.outcome === 'blue') blueWins += 1;
      if (st.winner.reason === 'assassin') classicAssassinEndings += 1;
    } else {
      duetFinishedCount += 1;
      if (st.winner.outcome === 'duet_win') {
        duetWins += 1;
        duetTokensLeftSum += st.duetTurnsLeft;
      } else {
        duetLosses += 1;
      }
    }
  }

  const { accs, bestGlobalClue } = buildAccumulators(matches, players);
  const awards: CodenamesAwardEntry[] = [];

  // 1. Meister-Erklärer:in
  const topSpy = [...accs]
    .filter((a) => a.spymasterWins > 0)
    .sort((a, b) => {
      const rA = a.spymasterWins / a.spymasterGames;
      const rB = b.spymasterWins / b.spymasterGames;
      if (b.spymasterWins !== a.spymasterWins) return b.spymasterWins - a.spymasterWins;
      return rB - rA;
    })[0];
  if (topSpy) {
    awards.push({
      key: 'spymaster',
      title: 'Meister-Erklärer:in',
      playerId: topSpy.playerId,
      playerName: topSpy.name,
      playerColor: topSpy.color,
      valueLabel: `${topSpy.spymasterWins} ${topSpy.spymasterWins === 1 ? 'Sieg' : 'Siege'}`,
      subtitle: `${fmtPct(topSpy.spymasterWins, topSpy.spymasterGames)} Quote am Schlüssel`,
    });
  }

  // 2. Spürnase (Ermittler:in)
  const topOp = [...accs]
    .filter((a) => a.operativeWins > 0)
    .sort((a, b) => {
      const rA = a.operativeWins / a.operativeGames;
      const rB = b.operativeWins / b.operativeGames;
      if (b.operativeWins !== a.operativeWins) return b.operativeWins - a.operativeWins;
      return rB - rA;
    })[0];
  if (topOp) {
    awards.push({
      key: 'operative',
      title: 'Spürnase',
      playerId: topOp.playerId,
      playerName: topOp.name,
      playerColor: topOp.color,
      valueLabel: `${topOp.operativeWins} ${topOp.operativeWins === 1 ? 'Sieg' : 'Siege'}`,
      subtitle: `${fmtPct(topOp.operativeWins, topOp.operativeGames)} als Ermittler:in`,
    });
  }

  // 3. Meister-Hinweis (best hit streak in a single turn!)
  if (bestGlobalClue && bestGlobalClue.hits >= 2) {
    awards.push({
      key: 'best_clue',
      title: 'Meister-Hinweis',
      playerId: bestGlobalClue.spymasterId ?? undefined,
      playerName: bestGlobalClue.spymasterName,
      playerColor: bestGlobalClue.spymasterColor,
      valueLabel: `${bestGlobalClue.hits} Treffer`,
      subtitle: `„${bestGlobalClue.word}“ (${bestGlobalClue.matchLabel})`,
    });
  }

  // 4. Attentäter-Magnet
  const topAss = [...accs]
    .filter((a) => a.assassins > 0)
    .sort((a, b) => b.assassins - a.assassins)[0];
  if (topAss) {
    awards.push({
      key: 'assassin',
      title: 'Attentäter-Magnet',
      playerId: topAss.playerId,
      playerName: topAss.name,
      playerColor: topAss.color,
      valueLabel: `${topAss.assassins}×`,
      subtitle: 'Am häufigsten durch die schwarze Karte verloren',
    });
  }

  // 5. Duett-Profi
  const topDuet = [...accs]
    .filter((a) => a.duetWins > 0)
    .sort((a, b) => {
      if (b.duetWins !== a.duetWins) return b.duetWins - a.duetWins;
      return b.duetWins / b.duetGames - a.duetWins / a.duetGames;
    })[0];
  if (topDuet) {
    awards.push({
      key: 'duet',
      title: 'Duett-Profi',
      playerId: topDuet.playerId,
      playerName: topDuet.name,
      playerColor: topDuet.color,
      valueLabel: `${topDuet.duetWins} ${topDuet.duetWins === 1 ? 'Mission' : 'Missionen'}`,
      subtitle: `${fmtPct(topDuet.duetWins, topDuet.duetGames)} Koop-Erfolgsquote`,
    });
  }

  return {
    classicFinishedCount,
    redWins,
    blueWins,
    classicAssassinEndings,
    avgClassicTurns:
      classicFinishedCount > 0
        ? (classicTurnsSum / classicFinishedCount).toFixed(1)
        : '–',
    duetFinishedCount,
    duetWins,
    duetLosses,
    avgDuetTokensLeft:
      duetWins > 0 ? (duetTokensLeftSum / duetWins).toFixed(1) : '–',
    awards,
  };
}
