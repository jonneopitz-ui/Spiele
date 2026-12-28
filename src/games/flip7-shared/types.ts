import type { Flip7CardSpec, GamePlayMode } from '../../core/cardEngine';

export type Flip7Edition = 'classic' | 'vengeance';
export type Flip7ClassicVariant = 'classic' | 'flipmas';
export type VengeanceDifficulty = 'normal' | 'hard';
export type Flip7EntryMode = 'cards' | 'direct';
export type Flip7Choice = 'self' | 'attack';

export type Flip7SeatStatus = 'active' | 'stayed' | 'busted' | 'flip7';

export interface Flip7DigitalSeat {
  playerId: string;
  status: Flip7SeatStatus;
  numberCards: Flip7CardSpec[];
  modifierCards: Flip7CardSpec[];
  /** Action cards kept in front of player (e.g. Second Chance, Geschenkkarte +10) */
  keptActionCards: Flip7CardSpec[];
  /** Classic / Vengeance: holds an active 2. Chance shield */
  hasSecondChance: boolean;
  /** Flipmas: received Geschenkkarte (+10, not doubled by x2) */
  hasGiftCard: boolean;
  /** Flipmas: banked Geschenkpapier waiting to auto-wrap next drawn number card */
  pendingGiftWraps: number;
}

export type Flip7PendingAction =
  | {
      id: string;
      kind: 'freeze';
      actorId: string;
      sourceCard: Flip7CardSpec;
    }
  | {
      id: string;
      kind: 'flip3_pick_target';
      actorId: string;
      sourceCard: Flip7CardSpec;
    }
  | {
      id: string;
      kind: 'second_chance_gift';
      actorId: string;
      sourceCard: Flip7CardSpec;
    }
  | {
      id: string;
      kind: 'geschenkpapier_pick_card';
      actorId: string;
      sourceCard: Flip7CardSpec;
    }
  | {
      id: string;
      kind: 'geschenkkarte_pick_target';
      actorId: string;
      sourceCard: Flip7CardSpec;
    }
  | {
      id: string;
      kind: 'verschenke3_pick_target';
      actorId: string;
      remaining: number;
      sourceCard: Flip7CardSpec;
    }
  | {
      id: string;
      kind: 'null_swap';
      actorId: string;
      zeroCardId: string;
    }
  | {
      id: string;
      kind: 'vengeance_flip7_choice';
      actorId: string;
    };

export interface Flip7DigitalState {
  roundNumber: number;
  dealerIdx: number;
  /** Phase inside the digital match */
  phase: 'playing' | 'round_summary' | 'finished';
  /** Remaining index inside initial dealing pass (null once everyone got their opening card) */
  initialDealQueue: string[];
  /** Index into match.playerIds for whose turn it currently is */
  currentTurnIdx: number;
  drawPile: Flip7CardSpec[];
  discardPile: Flip7CardSpec[];
  seats: Record<string, Flip7DigitalSeat>;
  /** LIFO / FIFO action queue to resolve immediate actions & nested Flip 3 / Verschenke 3 cleanly */
  pendingActions: Flip7PendingAction[];
  /** Vengeance Hard mode Flip 7 +15 / -15 decisions recorded for current round */
  flip7Decisions: Record<string, { choice: Flip7Choice; targetPlayerId?: string }>;
  /** Most recent drawn card for visual highlight */
  lastDrawnCard: Flip7CardSpec | null;
  lastDrawnByPlayerId: string | null;
  /** Short event ticker describing what just happened */
  eventLog: string[];
  /** Round number already committed to match.rounds (prevents duplicate round commits) */
  lastCommittedRoundNumber: number;
}

export interface Flip7Config {
  edition: Flip7Edition;
  /** Classic sub-variant: standard Flip 7 or 12 Days of Flipmas (Christmas edition) */
  variant?: Flip7ClassicVariant;
  /** 'scoring' = manual scorepad (real cards), 'digital' = fully playable in-app card game */
  playMode?: GamePlayMode;
  difficulty: VengeanceDifficulty;
  targetScore: number;
  /** Live synchronized state when playMode === 'digital' */
  digitalState?: Flip7DigitalState;
}

export interface Flip7PlayerRoundInput {
  playerId: string;
  entryMode: Flip7EntryMode;
  isBust: boolean;
  /** Number cards held at round end (0-12 in classic, 0-13 in vengeance where 13 can appear twice for Lucky 13) */
  numberCards: number[];
  /** true = x2 in classic, true = ÷2 (floor) in vengeance */
  hasMultiplier: boolean;
  /** +2..+10 in classic/flipmas; -2..-10 in vengeance */
  modifierCards: number[];
  /** Flipmas: received Geschenkkarte (+10 extra points, NOT doubled by x2) */
  hasGiftCard?: boolean;
  /** Direct entry base score (excluding Flip 7 +15 bonus if directIsFlip7 is toggled) */
  directBasePoints: number;
  directIsFlip7: boolean;
  /** Used in vengeance hard mode when player achieves Flip 7 */
  flip7Choice: Flip7Choice;
  flip7TargetPlayerId?: string;
}

export interface Flip7AttackEvent {
  fromPlayerId: string;
  toPlayerId: string;
  delta: number; // -15
}

export interface Flip7PlayerRoundResult {
  playerId: string;
  ownPoints: number;
  incomingAttacks: number;
  finalPoints: number;
  isFlip7: boolean;
  isBust: boolean;
  formulaText: string;
}

export interface Flip7RoundData {
  inputs: Record<string, Flip7PlayerRoundInput>;
  results: Record<string, Flip7PlayerRoundResult>;
  attacks: Flip7AttackEvent[];
}

export interface Flip7MatchEvaluation {
  totals: Record<string, number>;
  status: 'active' | 'finished';
  winnerIds: string[];
  isOvertime: boolean;
  tiedLeaderIds: string[];
  maxScore: number;
}
