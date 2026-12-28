export type Flip7Edition = 'classic' | 'vengeance';
export type Flip7ClassicVariant = 'classic' | 'flipmas';
export type VengeanceDifficulty = 'normal' | 'hard';
export type Flip7EntryMode = 'cards' | 'direct';
export type Flip7Choice = 'self' | 'attack';

export interface Flip7Config {
  edition: Flip7Edition;
  /** Classic sub-variant: standard Flip 7 or 12 Days of Flipmas (Christmas edition) */
  variant?: Flip7ClassicVariant;
  difficulty: VengeanceDifficulty;
  targetScore: number;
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
