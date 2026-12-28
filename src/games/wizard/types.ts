export type WizardEdition = 'basic' | 'anniversary';
export type WizardVariant = 'standard' | 'maximus' | 'custom';
export type WizardTrumpSuit = 'red' | 'yellow' | 'green' | 'blue' | 'none';

export type WizardSpecialCardId =
  | 'gestaltenwandler'
  | 'drache'
  | 'fee'
  | 'bombe'
  | 'werwolf'
  | 'jongleur'
  | 'wolke'
  | 'hexe'
  | 'vampir';

export interface WizardConfig {
  edition: WizardEdition;
  /** Active special cards when edition === 'anniversary' */
  specialCards: WizardSpecialCardId[];
  /** Standard: true ("Plus/Minus Eins" — sum of bids may NOT equal tricks in round!) */
  forbidEqualBids: boolean;
  /** Optional: players enter bids secretly before revealing them together */
  hiddenBids: boolean;
  /** Standard (3->20, 4->15, 5->12, 6->10), Wizard Maximus (5 full-hand rounds), or Custom */
  variant: WizardVariant;
  customTotalRounds?: number;
  /** Initial dealer index (rotates clockwise automatically every round) */
  initialDealerIndex?: number;
}

export interface WizardPlayerRoundEntry {
  playerId: string;
  /** Original predicted tricks before Wolke adjustment */
  bid: number;
  /** Anniversary Wolke card: +1 or -1 forced bid adjustment by trick winner */
  wolkeDelta?: -1 | 0 | 1;
  /** Actual tricks won in this round */
  tricks: number;
  /** Calculated points (+20 + 10*tricks if hit; -10*|diff| if missed) */
  points: number;
  hit: boolean;
}

export interface WizardRoundData {
  roundNumber: number;
  tricksInRound: number;
  dealerId: string;
  trumpSuit: WizardTrumpSuit;
  /** True when Anniversary Bombe card nullified 1 trick in this round */
  bombePlayed?: boolean;
  entries: Record<string, WizardPlayerRoundEntry>;
}
