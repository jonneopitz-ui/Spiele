import type { Match } from '../../core/types';
import { getActiveSpecialPointRules } from './specialPoints';
import type {
  DokoCalculatorInput,
  DokoConfig,
  DokoMatchEvaluation,
  DokoParty,
  DokoRoundData,
  DokoSeatAssignment,
} from './types';

export const DOKO_DIRECT_PRESETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12];

/**
 * Computes the 4 active players at the Doppelkopf table for any number of present players >= 4.
 * - 4 players: all 4 play (dealer plays as well).
 * - 5+ players: dealer sits out; the next 4 non-paused players clockwise play.
 */
export function computeDokoSeats(
  allPlayerIds: string[],
  dealerId?: string,
  pausedPlayerIds: string[] = []
): DokoSeatAssignment {
  const pausedSet = new Set(pausedPlayerIds);
  const present = allPlayerIds.filter((pid) => !pausedSet.has(pid));
  const activePool = present.length >= 4 ? present : allPlayerIds;
  const n = activePool.length;

  let dealerIdx = dealerId ? activePool.indexOf(dealerId) : 0;
  if (dealerIdx < 0 && dealerId) {
    const fullIdx = allPlayerIds.indexOf(dealerId);
    if (fullIdx >= 0) {
      for (let offset = 1; offset <= allPlayerIds.length; offset++) {
        const candidate = allPlayerIds[(fullIdx + offset) % allPlayerIds.length];
        const idxInActive = activePool.indexOf(candidate);
        if (idxInActive >= 0) {
          dealerIdx = idxInActive;
          break;
        }
      }
    }
  }
  if (dealerIdx < 0) dealerIdx = 0;

  const actualDealerId = activePool[dealerIdx];
  const tableCount = Math.min(4, n);
  const activeTableIds: string[] = [];

  if (n === 4) {
    // All 4 play; start clockwise from Vorhand (dealer + 1)
    for (let i = 1; i <= 4; i++) {
      activeTableIds.push(activePool[(dealerIdx + i) % n]);
    }
  } else {
    // Dealer sits out; next 4 players clockwise play
    for (let i = 1; i <= tableCount; i++) {
      activeTableIds.push(activePool[(dealerIdx + i) % n]);
    }
  }

  const playingSet = new Set(activeTableIds);
  const sittingOutIds: string[] = [];
  for (let offset = 0; offset < n; offset++) {
    const candidate = activePool[(dealerIdx + offset) % n];
    if (!playingSet.has(candidate)) {
      sittingOutIds.push(candidate);
    }
  }

  const pausedIds = allPlayerIds.filter((pid) => pausedSet.has(pid));

  return {
    dealerId: actualDealerId,
    activeTableIds,
    sittingOutIds,
    pausedIds,
  };
}

/**
 * Advances dealer clockwise to the next non-paused player.
 */
export function getNextDokoDealerId(
  allPlayerIds: string[],
  currentDealerId: string,
  pausedPlayerIds: string[] = []
): string {
  if (allPlayerIds.length === 0) return '';
  const pausedSet = new Set(pausedPlayerIds);
  const startIdx = Math.max(0, allPlayerIds.indexOf(currentDealerId));
  for (let offset = 1; offset <= allPlayerIds.length; offset++) {
    const candidate = allPlayerIds[(startIdx + offset) % allPlayerIds.length];
    if (!pausedSet.has(candidate)) {
      return candidate;
    }
  }
  return allPlayerIds[(startIdx + 1) % allPlayerIds.length];
}

/**
 * Normalizes cascading threshold flags (Schwarz -> Keine 30 -> Keine 60 -> Keine 90).
 */
export function normalizeDokoCalculator(
  raw: DokoCalculatorInput
): DokoCalculatorInput {
  let { keine90, keine60, keine30, schwarz } = raw;

  if (schwarz) {
    keine30 = true;
    keine60 = true;
    keine90 = true;
  } else if (keine30) {
    keine60 = true;
    keine90 = true;
  } else if (keine60) {
    keine90 = true;
  }

  return {
    ...raw,
    keine90,
    keine60,
    keine30,
    schwarz,
  };
}

/**
 * Calculates the net point value from the Doppelkopf tournament calculator.
 * - Base win = 1 pt
 * - Each threshold (Keine 90, Keine 60, Keine 30, Schwarz) = +1 pt
 * - Each announcement (Re, Kontra, Keine 90/60/30/Schwarz ang.) = +1 pt
 * - Normal games: +winnerSpecials - loserSpecials
 */
export function calculateDokoFromCalculator(
  rawInput: DokoCalculatorInput,
  isSolo: boolean
): {
  signedWinnerPoints: number;
  formula: string;
} {
  const input = normalizeDokoCalculator(rawInput);
  let points = 1;
  const parts: string[] = ['1 (Sieg)'];

  if (input.keine90) {
    points += 1;
    parts.push('+1 (K90)');
  }
  if (input.keine60) {
    points += 1;
    parts.push('+1 (K60)');
  }
  if (input.keine30) {
    points += 1;
    parts.push('+1 (K30)');
  }
  if (input.schwarz) {
    points += 1;
    parts.push('+1 (Schwarz)');
  }

  if (input.reAnnounced) {
    points += 1;
    parts.push('+1 (Re)');
  }
  if (input.kontraAnnounced) {
    points += 1;
    parts.push('+1 (Kontra)');
  }
  if (input.keine90Announced) {
    points += 1;
    parts.push('+1 (K90 ang.)');
  }
  if (input.keine60Announced) {
    points += 1;
    parts.push('+1 (K60 ang.)');
  }
  if (input.keine30Announced) {
    points += 1;
    parts.push('+1 (K30 ang.)');
  }
  if (input.schwarzAnnounced) {
    points += 1;
    parts.push('+1 (Schw. ang.)');
  }

  if (!isSolo) {
    const rules = getActiveSpecialPointRules();
    for (const rule of rules) {
      const winCount = Math.max(0, input.winnerSpecials[rule.id] ?? 0);
      if (winCount > 0) {
        const add = winCount * rule.pointsPerCount;
        points += add;
        parts.push(`+${add} (${winCount}× ${rule.shortLabel})`);
      }
      const loseCount = Math.max(0, input.loserSpecials[rule.id] ?? 0);
      if (loseCount > 0) {
        const sub = loseCount * rule.pointsPerCount;
        points -= sub;
        parts.push(`−${sub} (${loseCount}× ${rule.shortLabel} Geg.)`);
      }
    }
  }

  return {
    signedWinnerPoints: points,
    formula: `${parts.join(' ')} = ${points}`,
  };
}

/**
 * Distributes zero-sum tournament Doppelkopf scores across the 4 active table players:
 * - Normal game (2 Re vs 2 Kontra):
 *   Re wins -> Re +V, +V | Kontra -V, -V
 *   Kontra wins -> Re -V, -V | Kontra +V, +V
 * - Solo / 1v3 (1 Re vs 3 Kontra):
 *   Re wins -> Re +3V | Kontra -V, -V, -V
 *   Kontra wins -> Re -3V | Kontra +V, +V, +V
 */
export function buildTournamentDokoRound(params: {
  allPlayerIds: string[];
  seats: DokoSeatAssignment;
  entryMode: 'direct' | 'calculator';
  rePlayerIds: string[];
  winnerParty: DokoParty;
  /** Positive game value (or signed winner points from calculator) */
  pointsForWinner: number;
  calculator?: DokoCalculatorInput;
  summaryText: string;
}): {
  scores: Record<string, number>;
  data: DokoRoundData;
} {
  const tableIds = params.seats.activeTableIds;
  const reSet = new Set(params.rePlayerIds);
  const reIds = tableIds.filter((pid) => reSet.has(pid));
  const kontraIds = tableIds.filter((pid) => !reSet.has(pid));
  const isSolo = reIds.length === 1;

  // Signed value from Re's perspective
  const val = Math.trunc(params.pointsForWinner);
  const reSigned = params.winnerParty === 're' ? val : -val;

  const scores: Record<string, number> = {};
  for (const pid of params.allPlayerIds) scores[pid] = 0;

  if (isSolo) {
    for (const rid of reIds) scores[rid] = 3 * reSigned;
    for (const kid of kontraIds) scores[kid] = -reSigned;
  } else {
    for (const rid of reIds) scores[rid] = reSigned;
    for (const kid of kontraIds) scores[kid] = -reSigned;
  }

  return {
    scores,
    data: {
      entryMode: params.entryMode,
      seats: params.seats,
      rePlayerIds: reIds,
      kontraPlayerIds: kontraIds,
      isSolo,
      winnerParty: params.winnerParty,
      baseValue: Math.abs(val),
      calculator: params.calculator,
      summaryText: params.summaryText,
    },
  };
}

/**
 * Builds a round from individual per-player point entries (for special house edge cases).
 */
export function buildIndividualDokoRound(params: {
  allPlayerIds: string[];
  seats: DokoSeatAssignment;
  rePlayerIds: string[];
  tableScores: Record<string, number>;
  summaryText: string;
}): {
  scores: Record<string, number>;
  data: DokoRoundData;
} {
  const tableIds = params.seats.activeTableIds;
  const reSet = new Set(params.rePlayerIds);
  const reIds = tableIds.filter((pid) => reSet.has(pid));
  const kontraIds = tableIds.filter((pid) => !reSet.has(pid));
  const isSolo = reIds.length === 1;

  const scores: Record<string, number> = {};
  for (const pid of params.allPlayerIds) {
    scores[pid] = tableIds.includes(pid)
      ? Math.trunc(params.tableScores[pid] ?? 0)
      : 0;
  }

  let winnerParty: DokoParty | undefined;
  if (reIds.length > 0 && kontraIds.length > 0) {
    const reSum = reIds.reduce((acc, id) => acc + (scores[id] ?? 0), 0);
    const kontraSum = kontraIds.reduce((acc, id) => acc + (scores[id] ?? 0), 0);
    if (reSum > kontraSum) winnerParty = 're';
    else if (kontraSum > reSum) winnerParty = 'kontra';
  }

  const maxAbs = Math.max(0, ...tableIds.map((id) => Math.abs(scores[id] ?? 0)));

  return {
    scores,
    data: {
      entryMode: 'individual',
      seats: params.seats,
      rePlayerIds: reIds,
      kontraPlayerIds: kontraIds,
      isSolo,
      winnerParty,
      baseValue: isSolo ? Math.round(maxAbs / 3) : maxAbs,
      summaryText: params.summaryText,
    },
  };
}

/**
 * Evaluates cumulative Doppelkopf standings, party win rates, and game-end status.
 */
export function evaluateDokoMatch(
  match: Match<DokoConfig, DokoRoundData>
): DokoMatchEvaluation {
  const totals: Record<string, number> = {};
  const rePlayed: Record<string, number> = {};
  const reWon: Record<string, number> = {};
  const kontraPlayed: Record<string, number> = {};
  const kontraWon: Record<string, number> = {};
  const soloPlayed: Record<string, number> = {};
  const soloWon: Record<string, number> = {};

  for (const pid of match.playerIds) {
    totals[pid] = match.initialScores?.[pid] ?? 0;
    rePlayed[pid] = 0;
    reWon[pid] = 0;
    kontraPlayed[pid] = 0;
    kontraWon[pid] = 0;
    soloPlayed[pid] = 0;
    soloWon[pid] = 0;
  }

  for (const round of match.rounds) {
    for (const pid of match.playerIds) {
      totals[pid] = (totals[pid] ?? 0) + (round.scores[pid] ?? 0);
    }

    const d = round.data;
    if (!d) continue;

    if (d.isSolo) {
      for (const rid of d.rePlayerIds) {
        soloPlayed[rid] = (soloPlayed[rid] ?? 0) + 1;
        if (d.winnerParty === 're') {
          soloWon[rid] = (soloWon[rid] ?? 0) + 1;
        }
      }
      for (const kid of d.kontraPlayerIds) {
        kontraPlayed[kid] = (kontraPlayed[kid] ?? 0) + 1;
        if (d.winnerParty === 'kontra') {
          kontraWon[kid] = (kontraWon[kid] ?? 0) + 1;
        }
      }
    } else {
      for (const rid of d.rePlayerIds) {
        rePlayed[rid] = (rePlayed[rid] ?? 0) + 1;
        if (d.winnerParty === 're') {
          reWon[rid] = (reWon[rid] ?? 0) + 1;
        }
      }
      for (const kid of d.kontraPlayerIds) {
        kontraPlayed[kid] = (kontraPlayed[kid] ?? 0) + 1;
        if (d.winnerParty === 'kontra') {
          kontraWon[kid] = (kontraWon[kid] ?? 0) + 1;
        }
      }
    }
  }

  let maxScore = -Infinity;
  for (const pid of match.playerIds) {
    if ((totals[pid] ?? 0) > maxScore) maxScore = totals[pid] ?? 0;
  }
  if (!Number.isFinite(maxScore)) maxScore = 0;

  const leaderIds =
    match.rounds.length > 0 && match.playerIds.length > 0
      ? match.playerIds.filter((pid) => (totals[pid] ?? 0) === maxScore)
      : [];

  const goalReached =
    match.rounds.length > 0 &&
    match.config.endMode === 'games' &&
    match.rounds.length >= match.config.targetGames;

  return {
    totals,
    rePlayed,
    reWon,
    kontraPlayed,
    kontraWon,
    soloPlayed,
    soloWon,
    goalReached,
    leaderIds,
    maxScore,
  };
}
