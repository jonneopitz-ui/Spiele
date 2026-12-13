import type { Match } from '../../core/types';
import type {
  SkatCalculatorInput,
  SkatConfig,
  SkatGameType,
  SkatMatchEvaluation,
  SkatRoundData,
  SkatSeatAssignment,
} from './types';

export interface SkatGameTypeMeta {
  id: SkatGameType;
  label: string;
  shortLabel: string;
  symbol: string;
  baseMultiplier: number;
  color: string;
}

export const SKAT_GAME_TYPES: SkatGameTypeMeta[] = [
  { id: 'karo', label: 'Karo (♦)', shortLabel: '♦ Karo', symbol: '♦', baseMultiplier: 9, color: '#f97316' },
  { id: 'herz', label: 'Herz (♥)', shortLabel: '♥ Herz', symbol: '♥', baseMultiplier: 10, color: '#f43f5e' },
  { id: 'pik', label: 'Pik (♠)', shortLabel: '♠ Pik', symbol: '♠', baseMultiplier: 11, color: '#0ea5e9' },
  { id: 'kreuz', label: 'Kreuz (♣)', shortLabel: '♣ Kreuz', symbol: '♣', baseMultiplier: 12, color: '#10b981' },
  { id: 'grand', label: 'Grand', shortLabel: 'Grand', symbol: 'G', baseMultiplier: 24, color: '#f59e0b' },
  { id: 'null', label: 'Null', shortLabel: 'Null', symbol: '0', baseMultiplier: 23, color: '#8b5cf6' },
];

export const DIRECT_VALUE_PRESETS = [
  18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44, 46, 48, 59, 60, 72, 96,
];

export function getSkatGameTypeMeta(type?: SkatGameType): SkatGameTypeMeta {
  return SKAT_GAME_TYPES.find((t) => t.id === type) ?? SKAT_GAME_TYPES[0];
}

/**
 * Computes active table seats (Geber:in, Vorhand, Mittelhand, Hinterhand, Setzt aus)
 * for any number of present players >= 3, skipping paused players.
 */
export function computeSkatSeats(
  allPlayerIds: string[],
  dealerId?: string,
  pausedPlayerIds: string[] = []
): SkatSeatAssignment {
  const pausedSet = new Set(pausedPlayerIds);
  const present = allPlayerIds.filter((pid) => !pausedSet.has(pid));

  // Fallback if fewer than 3 non-paused players
  const activePool = present.length >= 3 ? present : allPlayerIds;
  const n = activePool.length;

  let dealerIdx = dealerId ? activePool.indexOf(dealerId) : 0;
  if (dealerIdx < 0 && dealerId) {
    // If designated dealer is paused, pick the next non-paused player after them in allPlayerIds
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
  // In 3-player Skat: dealer is also Hinterhand!
  // In 4+ player Skat: dealer sits out; next 3 players clockwise are Vorhand, Mittelhand, Hinterhand.
  const vorhandId = activePool[(dealerIdx + 1) % n];
  const mittelhandId = activePool[(dealerIdx + 2) % n];
  const hinterhandId = activePool[(dealerIdx + 3) % n];

  const playingSet = new Set([vorhandId, mittelhandId, hinterhandId]);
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
    vorhandId,
    mittelhandId,
    hinterhandId,
    sittingOutIds,
    pausedIds,
  };
}

/**
 * Finds the next non-paused dealer after a completed hand.
 */
export function getNextDealerId(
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
 * Normalizes dependent Skat calculator flags (e.g. Schwarz announced implies Hand + Schneider + Schneider announced + Schwarz).
 */
export function normalizeCalculatorInput(
  raw: SkatCalculatorInput
): SkatCalculatorInput {
  if (raw.gameType === 'null') {
    return {
      ...raw,
      schneider: false,
      schneiderAnnounced: false,
      schwarz: false,
      schwarzAnnounced: false,
    };
  }

  let { hand, schneider, schneiderAnnounced, schwarz, schwarzAnnounced, ouvert } = raw;

  if (ouvert) {
    hand = true;
    schneider = true;
    schneiderAnnounced = true;
    schwarz = true;
    schwarzAnnounced = true;
  } else if (schwarzAnnounced) {
    hand = true;
    schneider = true;
    schneiderAnnounced = true;
    schwarz = true;
  } else if (schneiderAnnounced) {
    hand = true;
    schneider = true;
  }

  if (schwarz) {
    schneider = true;
  }

  return {
    ...raw,
    jacksCount: Math.max(1, Math.min(11, Math.trunc(raw.jacksCount || 1))),
    hand,
    schneider,
    schneiderAnnounced,
    schwarz,
    schwarzAnnounced,
    ouvert,
  };
}

/**
 * Computes the positive base game value from the Skat calculator.
 */
export function calculateSkatFromCalculator(
  rawInput: SkatCalculatorInput
): {
  baseValue: number;
  formula: string;
} {
  const input = normalizeCalculatorInput(rawInput);

  if (input.gameType === 'null') {
    if (input.ouvert && input.hand) {
      return { baseValue: 59, formula: 'Null Ouvert Hand = 59' };
    }
    if (input.ouvert) {
      return { baseValue: 46, formula: 'Null Ouvert = 46' };
    }
    if (input.hand) {
      return { baseValue: 35, formula: 'Null Hand = 35' };
    }
    return { baseValue: 23, formula: 'Null = 23' };
  }

  const meta = getSkatGameTypeMeta(input.gameType);
  const jacks = input.jacksCount;
  let multiplier = jacks + 1; // "mit/ohne X, Spiel X+1"
  const steps: string[] = [
    `${input.jacksMode === 'mit' ? 'Mit' : 'Ohne'} ${jacks}`,
    `Spiel ${jacks + 1}`,
  ];

  if (input.hand) {
    multiplier += 1;
    steps.push(`Hand ${multiplier}`);
  }
  if (input.schneider) {
    multiplier += 1;
    steps.push(`Schneider ${multiplier}`);
  }
  if (input.schneiderAnnounced) {
    multiplier += 1;
    steps.push(`Schneid. ang. ${multiplier}`);
  }
  if (input.schwarz) {
    multiplier += 1;
    steps.push(`Schwarz ${multiplier}`);
  }
  if (input.schwarzAnnounced) {
    multiplier += 1;
    steps.push(`Schwarz ang. ${multiplier}`);
  }
  if (input.ouvert) {
    multiplier += 1;
    steps.push(`Ouvert ${multiplier}`);
  }

  const baseValue = multiplier * meta.baseMultiplier;
  return {
    baseValue,
    formula: `${steps.join(', ')} × ${meta.baseMultiplier} (${meta.shortLabel}) = ${baseValue}`,
  };
}

/**
 * Computes classical Skat round scores for a Solo hand.
 * Won -> +baseValue for declarer.
 * Lost -> -2 * baseValue for declarer.
 */
export function buildClassicSoloRound(params: {
  allPlayerIds: string[];
  seats: SkatSeatAssignment;
  entryMode: 'direct' | 'calculator';
  soloPlayerId: string;
  gameType?: SkatGameType;
  won: boolean;
  baseValue: number;
  calculator?: SkatCalculatorInput;
  summaryText: string;
}): {
  scores: Record<string, number>;
  data: SkatRoundData;
} {
  const cleanBase = Math.max(0, Math.abs(Math.trunc(params.baseValue)));
  const netPoints = params.won ? cleanBase : -2 * cleanBase;

  const scores: Record<string, number> = {};
  for (const pid of params.allPlayerIds) {
    scores[pid] = pid === params.soloPlayerId ? netPoints : 0;
  }

  return {
    scores,
    data: {
      kind: 'solo',
      entryMode: params.entryMode,
      seats: params.seats,
      soloPlayerId: params.soloPlayerId,
      gameType: params.gameType,
      won: params.won,
      baseValue: cleanBase,
      netPoints,
      calculator: params.calculator,
      summaryText: params.summaryText,
    },
  };
}

/**
 * Computes Ramsch round scores:
 * - 'loser': target player(s) receive -eyes (or -2*eyes if Jungfrau)
 * - 'durchmarsch': target player receives +120
 * - 'passed': everyone receives 0
 */
export function buildRamschRound(params: {
  allPlayerIds: string[];
  seats: SkatSeatAssignment;
  entryMode: 'direct' | 'calculator';
  ramschMode: 'loser' | 'durchmarsch' | 'passed';
  targetIds: string[];
  eyes: number;
  jungfrau: boolean;
  summaryText: string;
}): {
  scores: Record<string, number>;
  data: SkatRoundData;
} {
  const scores: Record<string, number> = {};
  for (const pid of params.allPlayerIds) scores[pid] = 0;

  const cleanEyes = Math.max(0, Math.min(120, Math.abs(Math.trunc(params.eyes))));
  let netPoints = 0;

  if (params.ramschMode === 'loser' && params.targetIds.length > 0) {
    const mult = params.jungfrau ? 2 : 1;
    netPoints = -cleanEyes * mult;
    for (const tid of params.targetIds) {
      if (tid in scores) scores[tid] = netPoints;
    }
  } else if (params.ramschMode === 'durchmarsch' && params.targetIds.length > 0) {
    netPoints = 120;
    const winnerId = params.targetIds[0];
    if (winnerId in scores) scores[winnerId] = 120;
  }

  return {
    scores,
    data: {
      kind: 'ramsch',
      entryMode: params.entryMode,
      seats: params.seats,
      ramschMode: params.ramschMode,
      ramschTargetIds: [...params.targetIds],
      ramschEyes: cleanEyes,
      ramschJungfrau: params.jungfrau,
      baseValue: params.ramschMode === 'durchmarsch' ? 120 : cleanEyes,
      netPoints,
      summaryText: params.summaryText,
    },
  };
}

/**
 * Evaluates cumulative classical Skat standings and game-end condition.
 */
export function evaluateSkatMatch(
  match: Match<SkatConfig, SkatRoundData>
): SkatMatchEvaluation {
  const totals: Record<string, number> = {};
  const soloPlayed: Record<string, number> = {};
  const soloWon: Record<string, number> = {};

  for (const pid of match.playerIds) {
    totals[pid] = match.initialScores?.[pid] ?? 0;
    soloPlayed[pid] = 0;
    soloWon[pid] = 0;
  }

  for (const round of match.rounds) {
    for (const pid of match.playerIds) {
      totals[pid] = (totals[pid] ?? 0) + (round.scores[pid] ?? 0);
    }
    if (round.data?.kind === 'solo' && round.data.soloPlayerId) {
      const sp = round.data.soloPlayerId;
      soloPlayed[sp] = (soloPlayed[sp] ?? 0) + 1;
      if (round.data.won) {
        soloWon[sp] = (soloWon[sp] ?? 0) + 1;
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
    soloPlayed,
    soloWon,
    goalReached,
    leaderIds,
    maxScore,
  };
}
