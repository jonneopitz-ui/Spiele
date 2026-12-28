import type { Match } from '../../core/types';
import type {
  Flip7AttackEvent,
  Flip7Config,
  Flip7MatchEvaluation,
  Flip7PlayerRoundInput,
  Flip7PlayerRoundResult,
  Flip7RoundData,
} from './types';

export const CLASSIC_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export const VENGEANCE_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;

export const CLASSIC_MODIFIERS = [2, 4, 6, 8, 10] as const;
export const VENGEANCE_MODIFIERS = [-2, -4, -6, -8, -10] as const;

export function createEmptyPlayerInput(playerId: string): Flip7PlayerRoundInput {
  return {
    playerId,
    entryMode: 'cards',
    isBust: false,
    numberCards: [],
    hasMultiplier: false,
    modifierCards: [],
    hasGiftCard: false,
    directBasePoints: 0,
    directIsFlip7: false,
    flip7Choice: 'self',
    flip7TargetPlayerId: undefined,
  };
}

export function isVengeanceHard(config: Flip7Config): boolean {
  return config.edition === 'vengeance' && config.difficulty === 'hard';
}

export function isFlipmas(config: Flip7Config): boolean {
  return config.edition === 'classic' && config.variant === 'flipmas';
}

export function isPlayerFlip7(input: Flip7PlayerRoundInput): boolean {
  if (input.isBust) return false;
  if (input.entryMode === 'direct') return input.directIsFlip7;
  return input.numberCards.length >= 7;
}

function sum(nums: number[]): number {
  return nums.reduce((acc, n) => acc + n, 0);
}

/**
 * Calculates a single player's own score (before incoming -15 attacks from other players).
 */
export function calculatePlayerOwnScore(
  input: Flip7PlayerRoundInput,
  config: Flip7Config
): Omit<Flip7PlayerRoundResult, 'incomingAttacks' | 'finalPoints'> {
  const hard = isVengeanceHard(config);
  const flip7 = isPlayerFlip7(input);

  // --- DIRECT ENTRY MODE ---
  if (input.entryMode === 'direct') {
    const rawBase = Number.isFinite(input.directBasePoints)
      ? Math.trunc(input.directBasePoints)
      : 0;

    if (input.isBust) {
      if (hard) {
        const penalty = Math.min(0, rawBase);
        return {
          playerId: input.playerId,
          ownPoints: penalty,
          isFlip7: false,
          isBust: true,
          formulaText: penalty < 0 ? `Verzockt (Strafen ${penalty})` : 'Verzockt → 0',
        };
      }
      return {
        playerId: input.playerId,
        ownPoints: 0,
        isFlip7: false,
        isBust: true,
        formulaText: 'Verzockt → 0',
      };
    }

    const appliesSelfFlip7 =
      flip7 && !(hard && input.flip7Choice === 'attack' && Boolean(input.flip7TargetPlayerId));
    const f7Bonus = appliesSelfFlip7 ? 15 : 0;
    const rawTotal = rawBase + f7Bonus;
    const ownPoints = hard ? rawTotal : Math.max(0, rawTotal);

    let formulaText = `Direkt: ${rawBase}`;
    if (flip7) {
      if (appliesSelfFlip7) {
        formulaText = `Direkt: ${rawBase} + 15 (Flip 7) = ${ownPoints}`;
      } else {
        formulaText = `Direkt: ${rawBase} (Flip 7 → −15 Angriff)`;
      }
    }

    return {
      playerId: input.playerId,
      ownPoints,
      isFlip7: flip7,
      isBust: false,
      formulaText,
    };
  }

  // --- CARD TAPPER MODE ---
  if (config.edition === 'classic') {
    if (input.isBust) {
      return {
        playerId: input.playerId,
        ownPoints: 0,
        isFlip7: false,
        isBust: true,
        formulaText: 'Verzockt → 0',
      };
    }

    const numSum = sum(input.numberCards);
    const afterMult = input.hasMultiplier ? numSum * 2 : numSum;
    const modSum = sum(input.modifierCards);
    // Flipmas rule: Geschenkkarte gives +10 extra points and is NOT doubled by x2!
    const giftBonus = isFlipmas(config) && input.hasGiftCard ? 10 : 0;
    const f7Bonus = flip7 ? 15 : 0;
    const ownPoints = Math.max(0, afterMult + modSum + giftBonus + f7Bonus);

    const parts: string[] = [];
    if (input.hasMultiplier) {
      parts.push(`(${numSum} × 2)`);
    } else {
      parts.push(`${numSum}`);
    }
    if (modSum > 0) parts.push(`+ ${modSum}`);
    if (giftBonus > 0) parts.push(`+ 10 (Geschenkkarte)`);
    if (f7Bonus > 0) parts.push(`+ 15 (Flip 7)`);

    return {
      playerId: input.playerId,
      ownPoints,
      isFlip7: flip7,
      isBust: false,
      formulaText: `${parts.join(' ')} = ${ownPoints}`,
    };
  }

  // --- FLIP 7 ECHT FIES (VENGEANCE) ---
  const modSum = sum(input.modifierCards); // negative or 0

  if (input.isBust) {
    if (hard) {
      return {
        playerId: input.playerId,
        ownPoints: modSum,
        isFlip7: false,
        isBust: true,
        formulaText: modSum < 0 ? `Verzockt + Strafen (${modSum}) = ${modSum}` : 'Verzockt → 0',
      };
    }
    return {
      playerId: input.playerId,
      ownPoints: 0,
      isFlip7: false,
      isBust: true,
      formulaText: 'Verzockt → 0',
    };
  }

  const hasZero = input.numberCards.includes(0);

  // Rule: Zero card without Flip 7 sets number score to 0.
  // Normal mode -> round total is 0.
  // Hard mode -> number score is 0, penalty cards still count (e.g. 0 + -4 = -4).
  if (hasZero && !flip7) {
    if (hard) {
      return {
        playerId: input.playerId,
        ownPoints: modSum,
        isFlip7: false,
        isBust: false,
        formulaText:
          modSum < 0
            ? `0-Karte (0) − ${Math.abs(modSum)} = ${modSum}`
            : '0-Karte ohne Flip 7 → 0',
      };
    }
    return {
      playerId: input.playerId,
      ownPoints: 0,
      isFlip7: false,
      isBust: false,
      formulaText: '0-Karte ohne Flip 7 → 0',
    };
  }

  // Either no zero card, OR zero card WITH Flip 7 (other 6 cards count normally!)
  const numSum = sum(input.numberCards);
  const afterDiv = input.hasMultiplier ? Math.floor(numSum / 2) : numSum;

  const isAttack =
    hard && flip7 && input.flip7Choice === 'attack' && Boolean(input.flip7TargetPlayerId);
  const f7Bonus = flip7 && !isAttack ? 15 : 0;

  const rawTotal = afterDiv + modSum + f7Bonus;
  const ownPoints = hard ? rawTotal : Math.max(0, rawTotal);

  const parts: string[] = [];
  if (input.hasMultiplier) {
    parts.push(`⌊${numSum} ÷ 2⌋ (${afterDiv})`);
  } else {
    parts.push(`${numSum}`);
  }
  if (modSum < 0) parts.push(`− ${Math.abs(modSum)}`);
  if (f7Bonus > 0) parts.push(`+ 15 (Flip 7)`);
  if (isAttack) parts.push(`(Flip 7 → −15 Angriff)`);

  let formula = `${parts.join(' ')} = ${ownPoints}`;
  if (!hard && rawTotal < 0) {
    formula = `${parts.join(' ')} → 0 (Min. 0)`;
  }

  return {
    playerId: input.playerId,
    ownPoints,
    isFlip7: flip7,
    isBust: false,
    formulaText: formula,
  };
}

/**
 * Calculates a complete round for all players, including cross-player -15 attacks in Vengeance Hard.
 */
export function calculateFullRound(
  playerIds: string[],
  inputs: Record<string, Flip7PlayerRoundInput>,
  config: Flip7Config
): {
  scores: Record<string, number>;
  data: Flip7RoundData;
} {
  const hard = isVengeanceHard(config);
  const ownResults: Record<string, Omit<Flip7PlayerRoundResult, 'incomingAttacks' | 'finalPoints'>> = {};
  const attacks: Flip7AttackEvent[] = [];

  for (const pid of playerIds) {
    const input = inputs[pid] ?? createEmptyPlayerInput(pid);
    const own = calculatePlayerOwnScore(input, config);
    ownResults[pid] = own;

    if (
      hard &&
      own.isFlip7 &&
      input.flip7Choice === 'attack' &&
      input.flip7TargetPlayerId &&
      input.flip7TargetPlayerId !== pid &&
      playerIds.includes(input.flip7TargetPlayerId)
    ) {
      attacks.push({
        fromPlayerId: pid,
        toPlayerId: input.flip7TargetPlayerId,
        delta: -15,
      });
    }
  }

  const incomingByPlayer: Record<string, number> = {};
  for (const pid of playerIds) incomingByPlayer[pid] = 0;
  for (const atk of attacks) {
    incomingByPlayer[atk.toPlayerId] = (incomingByPlayer[atk.toPlayerId] ?? 0) + atk.delta;
  }

  const scores: Record<string, number> = {};
  const results: Record<string, Flip7PlayerRoundResult> = {};

  for (const pid of playerIds) {
    const own = ownResults[pid];
    const incoming = incomingByPlayer[pid] ?? 0;
    const finalPoints = own.ownPoints + incoming;
    scores[pid] = finalPoints;
    results[pid] = {
      ...own,
      incomingAttacks: incoming,
      finalPoints,
    };
  }

  return {
    scores,
    data: {
      inputs,
      results,
      attacks,
    },
  };
}

/**
 * Evaluates cumulative totals, winner, or tie/overtime status after all rounds.
 */
export function evaluateFlip7Match(
  match: Match<Flip7Config, Flip7RoundData>
): Flip7MatchEvaluation {
  const totals: Record<string, number> = {};
  for (const pid of match.playerIds) totals[pid] = 0;

  for (const round of match.rounds) {
    for (const pid of match.playerIds) {
      totals[pid] = (totals[pid] ?? 0) + (round.scores[pid] ?? 0);
    }
  }

  if (match.rounds.length === 0 || match.playerIds.length === 0) {
    return {
      totals,
      status: 'active',
      winnerIds: [],
      isOvertime: false,
      tiedLeaderIds: [],
      maxScore: 0,
    };
  }

  let maxScore = -Infinity;
  for (const pid of match.playerIds) {
    if (totals[pid] > maxScore) maxScore = totals[pid];
  }

  if (maxScore >= match.config.targetScore) {
    const leaders = match.playerIds.filter((pid) => totals[pid] === maxScore);
    if (leaders.length === 1) {
      return {
        totals,
        status: 'finished',
        winnerIds: leaders,
        isOvertime: false,
        tiedLeaderIds: [],
        maxScore,
      };
    }
    return {
      totals,
      status: 'active',
      winnerIds: [],
      isOvertime: true,
      tiedLeaderIds: leaders,
      maxScore,
    };
  }

  return {
    totals,
    status: 'active',
    winnerIds: [],
    isOvertime: false,
    tiedLeaderIds: [],
    maxScore,
  };
}
