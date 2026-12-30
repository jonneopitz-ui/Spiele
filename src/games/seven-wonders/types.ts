import type { GamePlayMode, SevenWondersCardColor } from '../../core/cardEngine';

export type WonderId =
  | 'alexandria'
  | 'babylon'
  | 'ephesos'
  | 'gizah'
  | 'halikarnassos'
  | 'olympia'
  | 'rhodos';

export type WonderSide = 'day' | 'night';
export type WonderSidePolicy = 'day_only' | 'random' | 'free';
export type ScienceInputMode = 'symbols' | 'direct';
export type SevenWondersSelectionMode = 'simultaneous' | 'sequential';

export type SwResource =
  | 'wood'
  | 'stone'
  | 'ore'
  | 'clay'
  | 'glass'
  | 'loom'
  | 'papyrus';

export type SwRawResource = 'wood' | 'stone' | 'ore' | 'clay';
export type SwManufResource = 'glass' | 'loom' | 'papyrus';
export type SwScienceSymbol = 'compass' | 'tablet' | 'gear';

export interface PlayerWonderAssignment {
  wonderId: WonderId;
  side: WonderSide;
}

export interface SevenWondersScienceInput {
  mode: ScienceInputMode;
  /** Kompass / Zirkel */
  compass: number;
  /** Steintafel */
  tablet: number;
  /** Zahnrad */
  gear: number;
  /** Wissenschafts-Joker (z. B. Babylon / Gilde der Wissenschaftler) */
  jokers: number;
  /** Used when mode === 'direct' */
  directPoints: number;
}

export interface SevenWondersMilitaryTokens {
  age1Wins: number; // +1 each (0..2)
  age2Wins: number; // +3 each (0..2)
  age3Wins: number; // +5 each (0..2)
  defeats: number; // -1 each (0..6)
}

export interface SevenWondersPlayerScoreInput {
  playerId: string;
  wonderId?: WonderId;
  wonderSide?: WonderSide;
  /** 1. Weltwunder */
  wonderPoints: number;
  /** 2. Vermögen (tatsächliche Münzen; floor(coins/3) = Siegpunkte, exakte Münzen = Gleichstands-Tiebreaker!) */
  coins: number;
  /** 3. Militärkonflikte (Nettopunkte, auch negativ möglich) */
  militaryPoints: number;
  /** Optional helper tokens for military entry */
  militaryTokens?: SevenWondersMilitaryTokens;
  /** 4. Blaue Karten (Zivilbauten) */
  civilianPoints: number;
  /** 5. Gelbe Karten (Handelsgebäude) */
  commercialPoints: number;
  /** 6. Grüne Karten (Wissenschaft) */
  science: SevenWondersScienceInput;
  /** 7. Violette Karten (Gilden) */
  guildPoints: number;
}

export interface SevenWondersPlayerResult {
  playerId: string;
  wonderId?: WonderId;
  wonderSide?: WonderSide;
  wonderPoints: number;
  coins: number;
  treasuryPoints: number;
  militaryPoints: number;
  civilianPoints: number;
  commercialPoints: number;
  sciencePoints: number;
  scienceBreakdown: string;
  guildPoints: number;
  totalPoints: number;
}

// =========================================================================
// DIGITAL 7 WONDERS LIVE STATE (2nd Edition Base Game, 3-7 Players)
// =========================================================================

export interface SwCardInstance {
  /** Unique card instance ID in this match (e.g. 'holzplatz_3') */
  instanceId: string;
  /** Canonical definition ID from catalog.ts (e.g. 'holzplatz') */
  defId: string;
}

export interface SwPaymentSplit {
  /** Direct coin cost paid to the bank (from card cost itself) */
  bankCoins: number;
  /** Trade coins paid to the left neighbor */
  leftCoins: number;
  /** Trade coins paid to the right neighbor */
  rightCoins: number;
  /** Total coins required at start of turn */
  totalCoins: number;
  /** True when built free via Chain symbol */
  viaChain?: boolean;
  /** True when built free via Olympia Wonder power */
  viaOlympia?: boolean;
}

export type SwDraftActionKind = 'build' | 'wonder' | 'sell';

export interface SwPendingDraftAction {
  playerId: string;
  kind: SwDraftActionKind;
  cardInstanceId: string;
  payment?: SwPaymentSplit;
  /** Used when kind === 'build' with Olympia Night or Day free-build ability */
  useOlympiaFree?: boolean;
}

export interface SwCityState {
  playerId: string;
  wonderId: WonderId;
  wonderSide: WonderSide;
  /** Number of Wonder stages built (0..3, or 0..4 for Gizeh Night) */
  wonderStagesBuilt: number;
  /** Card defIds tucked face-down under Wonder stages (for history/count) */
  wonderCardsUsed: string[];
  /** Built cards in this city (by defId) */
  builtCardDefIds: string[];
  /** Current coins */
  coins: number;
  /** Military conflict tokens collected so far */
  militaryTokens: SevenWondersMilitaryTokens;
  /** Olympia Day: colors already built in this city (1st card of each new color can be free!) */
  olympiaDayUsedColors: SevenWondersCardColor[];
  /** Olympia Night: whether the first-card / last-card free build was used in the current age */
  olympiaNightUsedFirstInAge: boolean;
  olympiaNightUsedLastInAge: boolean;
}

export interface SwAgeConflictSummary {
  age: 1 | 2 | 3;
  entries: {
    playerId: string;
    shields: number;
    leftNeighborId: string;
    leftShields: number;
    leftDelta: number;
    rightNeighborId: string;
    rightShields: number;
    rightDelta: number;
    netDelta: number;
  }[];
}

export interface SwTurnLogEntry {
  age: 1 | 2 | 3;
  turn: number;
  playerId: string;
  kind: SwDraftActionKind | 'halikarnassos' | 'babylon_7th';
  cardDefId?: string;
  wonderStageIndex?: number;
  coinsDelta?: number;
  summary: string;
}

export type SevenWondersDigitalPhase =
  | 'seating'
  | 'drafting'
  | 'halikarnassos'
  | 'babylon_last_card'
  | 'age_summary'
  | 'finished';

export interface SevenWondersDigitalState {
  phase: SevenWondersDigitalPhase;
  selectionMode: SevenWondersSelectionMode;
  /** Clockwise seating ring: left neighbor is (i - 1 + n) % n, right neighbor is (i + 1) % n */
  seatOrder: string[];
  age: 1 | 2 | 3;
  /** 1..6 within each Age */
  turnInAge: number;
  /** Per-player city state */
  cities: Record<string, SwCityState>;
  /** Current hands in this turn */
  hands: Record<string, SwCardInstance[]>;
  /** Hidden draft actions submitted in the current turn (revealed & resolved together!) */
  pendingActions: Record<string, SwPendingDraftAction>;
  /** In 'sequential' mode (or Pass-the-Phone), whose turn it is to pick right now */
  activeSelectorId: string;
  /** Face-down discard pile (used by Halikarnassos!) */
  discardPile: SwCardInstance[];
  /** Queue of playerIds who triggered Halikarnassos discard-build this turn */
  halikarnassosQueue: string[];
  /** Queue of playerIds with Babylon Night who may play their 7th card at end of turn 6 */
  babylonLastCardQueue: string[];
  /** Remaining 7th card held by Babylon player(s) during babylon_last_card phase */
  babylonHeldCards: Record<string, SwCardInstance>;
  /** Most recent Age Military conflict summary (shown in 'age_summary') */
  lastAgeConflict: SwAgeConflictSummary | null;
  /** Most recent turn reveal summary */
  lastTurnSummary: SwTurnLogEntry[];
  /** Activity log */
  eventLog: string[];
  /** True once final scoring has been committed to match.rounds */
  finalCommitted: boolean;
}

export interface SevenWondersConfig {
  playMode?: GamePlayMode;
  /** Multi-handy draft choice timing: simultaneous (default) vs sequential turn-by-turn */
  selectionMode?: SevenWondersSelectionMode;
  /** Base game 2nd Edition (Tag / Nacht) */
  wonderSidePolicy: WonderSidePolicy;
  /** Automatically randomize Wonders on match start */
  autoAssignWonders: boolean;
  /** Assigned Wonder & side per playerId */
  wonderAssignments?: Record<string, PlayerWonderAssignment>;
  /** Saved draft inputs so scores aren't lost before finalizing */
  draftInputs?: Record<string, SevenWondersPlayerScoreInput>;
  /** Live synchronized state when playMode === 'digital' */
  digitalState?: SevenWondersDigitalState;
}

export interface SevenWondersRoundData {
  inputs: Record<string, SevenWondersPlayerScoreInput>;
  results: Record<string, SevenWondersPlayerResult>;
  tiebreakUsedByCoins: boolean;
}
