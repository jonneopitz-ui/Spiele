export type CodenamesVariant = 'classic' | 'duet';
export type CodenamesBoardSize = 5 | 4;

export type ClassicCardColor = 'red' | 'blue' | 'neutral' | 'assassin';
export type DuetSideColor = 'green' | 'neutral' | 'assassin';

export type CodenamesTeam = 'red' | 'blue';
export type DuetSide = 'A' | 'B';
export type CodenamesActor = CodenamesTeam | DuetSide;
export type ClassicRole = 'spymaster' | 'operative';

export interface CodenamesCard {
  index: number;
  word: string;
  /** Classic variant keycard color */
  classicColor?: ClassicCardColor;
  /** Duet variant: color on Side A's keycard (Side A gives clues -> Side B guesses) */
  duetColorA?: DuetSideColor;
  /** Duet variant: color on Side B's keycard (Side B gives clues -> Side A guesses) */
  duetColorB?: DuetSideColor;
  /** Classic: flipped for everyone. Duet: green or assassin permanently revealed */
  revealed: boolean;
  revealedBy?: CodenamesActor;
  /** Duet: Side A guessed this word and hit a neutral on B's keycard */
  duetNeutralByA?: boolean;
  /** Duet: Side B guessed this word and hit a neutral on A's keycard */
  duetNeutralByB?: boolean;
  /** Unverbindliches Vormerken: playerIds currently considering this card */
  markedByPlayerIds?: string[];
}

export interface CodenamesGuessLog {
  word: string;
  outcome: 'hit' | 'opponent' | 'neutral' | 'assassin';
  guesserId?: string | null;
}

export interface CodenamesClueRecord {
  id: string;
  turnNumber: number;
  actor: CodenamesActor;
  spymasterId?: string | null;
  word: string;
  count: number | 'unlimited' | null;
  guesses: CodenamesGuessLog[];
  timestamp: number;
}

export interface CodenamesActiveClue {
  word: string;
  count: number | 'unlimited' | null;
  guessesUsed: number;
  hitsThisTurn: number;
  spymasterId?: string | null;
}

export interface CodenamesAssignments {
  /** Classic mode team/role assignments */
  redSpymasterIds: string[];
  redOperativeIds: string[];
  blueSpymasterIds: string[];
  blueOperativeIds: string[];
  /** Duet mode side assignments */
  sideAIds: string[];
  sideBIds: string[];
}

export interface CodenamesWinnerInfo {
  outcome: 'red' | 'blue' | 'duet_win' | 'duet_loss';
  reason: 'all_found' | 'assassin' | 'out_of_turns';
  title: string;
  subtitle: string;
  winnerIds: string[];
  assassinTriggeredBy?: CodenamesActor;
}

export interface CodenamesGameState {
  /** 4-character deterministic offline seed code (e.g. K7M4) */
  seedCode: string;
  phase: 'playing' | 'finished';
  variant: CodenamesVariant;
  boardSize: CodenamesBoardSize;
  cards: CodenamesCard[];
  startingTeam: CodenamesTeam;
  /** Classic: 'red' | 'blue' currently playing. Duet: 'A' (A gives clue -> B guesses) or 'B' (B gives clue -> A guesses) */
  activeTurn: CodenamesActor;
  turnNumber: number;
  /** Duet time tokens (default 9 on 5x5, 7 on 4x4). 0 = Sudden Death! */
  duetTurnsTotal: number;
  duetTurnsLeft: number;
  /** Current turn's optional clue (null if verbal / not yet entered) */
  currentClue: CodenamesActiveClue | null;
  /** Guesses made during the current turn (persisted into clueHistory when turn ends) */
  currentTurnGuesses: CodenamesGuessLog[];
  clueHistory: CodenamesClueRecord[];
  assignments: CodenamesAssignments;
  winner: CodenamesWinnerInfo | null;
}

export interface CodenamesConfig {
  variant: CodenamesVariant;
  boardSize: CodenamesBoardSize;
  /** 4-character offline seed code; matching code on two offline phones = identical board & keycard! */
  offlineSeedCode: string;
  /** Optional discussion timer in seconds (0 = disabled) */
  timerSeconds: 0 | 90 | 120 | 180;
  /** Duet time tokens */
  duetTurnsTotal: number;
  /** Custom group words saved locally & embedded into this match */
  customWords: string[];
  /** Live synchronized Codenames match state */
  liveState?: CodenamesGameState;
}

export interface CodenamesRoundData {
  turnNumber: number;
  actor: CodenamesActor;
  clueWord: string;
  clueCount: number | 'unlimited' | null;
  hits: number;
  summary: string;
}
