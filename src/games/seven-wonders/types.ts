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

export interface SevenWondersConfig {
  /** Base game 2nd Edition (Tag / Nacht) */
  wonderSidePolicy: WonderSidePolicy;
  /** Automatically randomize Wonders on match start */
  autoAssignWonders: boolean;
  /** Assigned Wonder & side per playerId */
  wonderAssignments?: Record<string, PlayerWonderAssignment>;
  /** Saved draft inputs so scores aren't lost before finalizing */
  draftInputs?: Record<string, SevenWondersPlayerScoreInput>;
}

export interface SevenWondersRoundData {
  inputs: Record<string, SevenWondersPlayerScoreInput>;
  results: Record<string, SevenWondersPlayerResult>;
  tiebreakUsedByCoins: boolean;
}
