import { getPlayerColor, getPlayerName } from '../../core/stats';
import type {
  GameStatColumn,
  GameStatRow,
  Match,
  Player,
} from '../../core/types';
import { getEffectiveBid } from './scoring';
import type { WizardConfig, WizardRoundData } from './types';

export const WIZARD_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'hitRate', label: 'Vorhersage-Trefferquote', shortLabel: 'Treffer %', align: 'right' },
  { key: 'zeroRate', label: 'Null-Stich-Trefferquote', shortLabel: 'Null %', align: 'right' },
  { key: 'avgRound', label: 'Ø Punkte pro Runde', shortLabel: 'Ø/Rd.', align: 'right' },
  { key: 'maxStreak', label: 'Längste Trefferserie', shortLabel: 'Serie', align: 'right' },
  { key: 'maxHitBid', label: 'Höchste exakte Vorhersage', shortLabel: 'Max-Stich', align: 'right' },
  { key: 'bestRound', label: 'Höchste Rundenpunktzahl', shortLabel: 'Best', align: 'right' },
];

export interface WizardAwardEntry {
  key: string;
  title: string;
  playerId: string;
  playerName: string;
  playerColor: string;
  valueLabel: string;
  subtitle: string;
}

export interface WizardExtraSummary {
  totalRoundsPlayed: number;
  overallHitPct: number;
  bombeCount: number;
  wolkeCount: number;
  awards: WizardAwardEntry[];
}

interface PlayerAcc {
  playerId: string;
  name: string;
  color: string;
  played: number;
  finished: number;
  wins: number;
  rounds: number;
  hits: number;
  zeroBids: number;
  zeroHits: number;
  totalPoints: number;
  maxStreak: number;
  maxHitBid: number;
  bestRound: number;
  worstRound: number;
}

function fmtPct(hits: number, total: number): string {
  if (total <= 0) return '–';
  return `${Math.round((hits / total) * 100)}%`;
}

function buildAccumulators(
  matches: Match<WizardConfig, WizardRoundData>[],
  players: Player[]
): {
  accs: PlayerAcc[];
  totalRoundsPlayed: number;
  totalEntries: number;
  totalHits: number;
  bombeCount: number;
  wolkeCount: number;
} {
  const map = new Map<string, PlayerAcc>();
  let totalRoundsPlayed = 0;
  let totalEntries = 0;
  let totalHits = 0;
  let bombeCount = 0;
  let wolkeCount = 0;

  const ensure = (
    pid: string,
    m: Match<WizardConfig, WizardRoundData>,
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
        rounds: 0,
        hits: 0,
        zeroBids: 0,
        zeroHits: 0,
        totalPoints: 0,
        maxStreak: 0,
        maxHitBid: 0,
        bestRound: -Infinity,
        worstRound: Infinity,
      };
      map.set(pid, acc);
    }
    return acc;
  };

  for (const m of matches) {
    const streaks = new Map<string, number>();

    m.playerIds.forEach((pid, idx) => {
      const acc = ensure(pid, m, idx);
      acc.played += 1;
      if (m.status === 'finished') {
        acc.finished += 1;
        if (m.winnerIds.includes(pid)) acc.wins += 1;
      }
      streaks.set(pid, 0);
    });

    for (const r of m.rounds) {
      totalRoundsPlayed += 1;
      const data = r.data;
      if (data?.bombePlayed) bombeCount += 1;

      for (const pid of m.playerIds) {
        const entry = data?.entries?.[pid];
        if (!entry) continue;
        const acc = ensure(pid, m, Math.max(0, m.playerIds.indexOf(pid)));
        const effBid = getEffectiveBid(entry.bid, entry.wolkeDelta ?? 0);

        if (entry.wolkeDelta && entry.wolkeDelta !== 0) {
          wolkeCount += 1;
        }

        totalEntries += 1;
        acc.rounds += 1;
        acc.totalPoints += entry.points;
        if (entry.points > acc.bestRound) acc.bestRound = entry.points;
        if (entry.points < acc.worstRound) acc.worstRound = entry.points;

        if (effBid === 0) {
          acc.zeroBids += 1;
          if (entry.hit) acc.zeroHits += 1;
        }

        if (entry.hit) {
          totalHits += 1;
          acc.hits += 1;
          const nextStreak = (streaks.get(pid) ?? 0) + 1;
          streaks.set(pid, nextStreak);
          if (nextStreak > acc.maxStreak) acc.maxStreak = nextStreak;
          if (effBid > acc.maxHitBid) acc.maxHitBid = effBid;
        } else {
          streaks.set(pid, 0);
        }
      }
    }
  }

  return {
    accs: Array.from(map.values()),
    totalRoundsPlayed,
    totalEntries,
    totalHits,
    bombeCount,
    wolkeCount,
  };
}

export function computeWizardPlayerStats(
  matches: Match<WizardConfig, WizardRoundData>[],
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
        hitRate: fmtPct(acc.hits, acc.rounds),
        zeroRate: fmtPct(acc.zeroHits, acc.zeroBids),
        avgRound:
          acc.rounds > 0 ? (acc.totalPoints / acc.rounds).toFixed(1) : '–',
        maxStreak: acc.maxStreak > 0 ? `${acc.maxStreak}×` : '–',
        maxHitBid:
          acc.maxHitBid > 0 ? `${acc.maxHitBid}/${acc.maxHitBid}` : '–',
        bestRound:
          acc.bestRound > -Infinity
            ? acc.bestRound > 0
              ? `+${acc.bestRound}`
              : `${acc.bestRound}`
            : '–',
      },
    }))
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return b.matchesPlayed - a.matchesPlayed;
    });
}

export function computeWizardSummary(
  matches: Match<WizardConfig, WizardRoundData>[],
  players: Player[]
): WizardExtraSummary {
  const {
    accs,
    totalRoundsPlayed,
    totalEntries,
    totalHits,
    bombeCount,
    wolkeCount,
  } = buildAccumulators(matches, players);

  const awards: WizardAwardEntry[] = [];

  // 1. Orakel (best accuracy with min 3 rounds)
  const topOracle = [...accs]
    .filter((a) => a.rounds >= 3)
    .sort((a, b) => {
      const rA = a.hits / a.rounds;
      const rB = b.hits / b.rounds;
      if (rB !== rA) return rB - rA;
      return b.hits - a.hits;
    })[0];
  if (topOracle) {
    awards.push({
      key: 'oracle',
      title: 'Orakel',
      playerId: topOracle.playerId,
      playerName: topOracle.name,
      playerColor: topOracle.color,
      valueLabel: fmtPct(topOracle.hits, topOracle.rounds),
      subtitle: `${topOracle.hits} von ${topOracle.rounds} Vorhersagen exakt`,
    });
  }

  // 2. Serien-Zauberer:in
  const topStreak = [...accs]
    .filter((a) => a.maxStreak >= 2)
    .sort((a, b) => b.maxStreak - a.maxStreak)[0];
  if (topStreak) {
    awards.push({
      key: 'streak',
      title: 'Serien-Zauberer:in',
      playerId: topStreak.playerId,
      playerName: topStreak.name,
      playerColor: topStreak.color,
      valueLabel: `${topStreak.maxStreak}× Folge`,
      subtitle: 'Längste Serie perfekter Vorhersagen',
    });
  }

  // 3. Null-Meister:in
  const topZero = [...accs]
    .filter((a) => a.zeroHits > 0)
    .sort((a, b) => {
      if (b.zeroHits !== a.zeroHits) return b.zeroHits - a.zeroHits;
      return b.zeroHits / b.zeroBids - a.zeroHits / a.zeroBids;
    })[0];
  if (topZero) {
    awards.push({
      key: 'zero',
      title: 'Null-Meister:in',
      playerId: topZero.playerId,
      playerName: topZero.name,
      playerColor: topZero.color,
      valueLabel: `${topZero.zeroHits}×`,
      subtitle: `${fmtPct(topZero.zeroHits, topZero.zeroBids)} bei 0-Stich-Ansagen`,
    });
  }

  // 4. Höhenflug (highest exact bid)
  const topHigh = [...accs]
    .filter((a) => a.maxHitBid >= 3)
    .sort((a, b) => b.maxHitBid - a.maxHitBid)[0];
  if (topHigh) {
    awards.push({
      key: 'high',
      title: 'Höhenflug',
      playerId: topHigh.playerId,
      playerName: topHigh.name,
      playerColor: topHigh.color,
      valueLabel: `${topHigh.maxHitBid}/${topHigh.maxHitBid}`,
      subtitle: `Höchste exakte Stichansage (+${20 + topHigh.maxHitBid * 10} Pkt.)`,
    });
  }

  // 5. Pechvogel (lowest single-round score)
  const topWorst = [...accs]
    .filter((a) => a.worstRound <= -20)
    .sort((a, b) => a.worstRound - b.worstRound)[0];
  if (topWorst) {
    awards.push({
      key: 'unlucky',
      title: 'Pechvogel',
      playerId: topWorst.playerId,
      playerName: topWorst.name,
      playerColor: topWorst.color,
      valueLabel: `${topWorst.worstRound}`,
      subtitle: 'Schmerzhafteste Einzelrunde',
    });
  }

  return {
    totalRoundsPlayed,
    overallHitPct:
      totalEntries > 0 ? Math.round((totalHits / totalEntries) * 100) : 0,
    bombeCount,
    wolkeCount,
    awards,
  };
}
