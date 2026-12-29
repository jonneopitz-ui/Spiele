import type {
  GamePlayMode,
  WizardCardSpec,
  WizardCardSuit,
} from '../../core/cardEngine';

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

export interface WizardTrickCardPlay {
  playerId: string;
  card: WizardCardSpec;
  /** Gestaltenwandler (or Vampir copying Gestaltenwandler) choice */
  declaredRole?: 'wizard' | 'jester';
  /** Jongleur / Wolke (or Vampir copying them) declared suit */
  declaredSuit?: WizardCardSuit;
  /** Vampir: exact snapshot of the card copied when Vampir was played */
  vampirCopiedCard?: WizardCardSpec | null;
}

export interface WizardCompletedTrickSummary {
  cards: WizardTrickCardPlay[];
  /** Winner who gets the trick (null if Bombe nullified it) */
  winnerId: string | null;
  /** Player who leads the next trick (even when Bombe nullified the trick!) */
  nextLeadId: string;
  bombeNullified: boolean;
}

export type WizardDigitalPhase =
  | 'werwolf_swap'
  | 'choose_trump'
  | 'bidding'
  | 'playing'
  | 'wolke_adjust'
  | 'jongleur_pass'
  | 'hexe_swap'
  | 'trick_review'
  | 'round_summary'
  | 'finished';

export interface WizardDigitalState {
  roundNumber: number;
  tricksInRound: number;
  dealerId: string;
  /** Clockwise order starting left of dealer (dealer is last) */
  biddingOrder: string[];
  phase: WizardDigitalPhase;
  /** Remaining undealt cards in the draw pile (used e.g. if Vampir copies Werwolf!) */
  drawPile: WizardCardSpec[];
  /** Flipped trump determination card (null in final full-deal round or Maximus) */
  trumpCard: WizardCardSpec | null;
  trumpSuit: WizardTrumpSuit;
  /** Player who must choose trumpSuit in 'choose_trump' or 'werwolf_swap' */
  trumpChooserId: string | null;
  /** Private hands per player */
  hands: Record<string, WizardCardSpec[]>;
  /** Bids submitted this round (undefined until player has bid) */
  bids: Record<string, number>;
  bidSubmittedIds: string[];
  /** Wolke ±1 adjustments applied during this round */
  wolkeDeltas: Record<string, -1 | 0 | 1>;
  /** Tricks won per player in this round */
  tricksWon: Record<string, number>;
  /** True if Bombe nullified a trick in this round */
  bombePlayedInRound: boolean;
  /** Active trick number (1..tricksInRound) */
  currentTrickNumber: number;
  /** Lead player of the current trick */
  trickLeadPlayerId: string;
  /** Whose turn it is during open bidding or trick play */
  activePlayerId: string;
  /** Led suit that must be followed in current trick (null if free) */
  ledSuit: WizardCardSuit | null;
  /** True once a Wizard or Drache opened the trick (no suit-follow obligation) */
  trickOpenFree: boolean;
  /** Cards played into the active trick */
  currentTrick: WizardTrickCardPlay[];
  /** Completed trick awaiting post-trick effects / review before clearing */
  completedTrick: WizardCompletedTrickSummary | null;
  /** Wolke: player who must adjust their bid by +1 or -1 */
  pendingWolkePlayerId: string | null;
  /** Jongleur: selected cardId per player to pass clockwise simultaneously */
  jongleurPicks: Record<string, string>;
  /** Hexe: player who played Hexe and may swap 1 hand card with 1 trick card */
  pendingHexePlayerId: string | null;
  /** Post-trick queue tracking whether jongleur / hexe still need to run after wolke */
  pendingPostTrick: ('wolke' | 'jongleur' | 'hexe')[];
  /** Event ticker */
  eventLog: string[];
  /** Round number already saved to match.rounds */
  lastCommittedRoundNumber: number;
}

export interface WizardConfig {
  playMode?: GamePlayMode;
  edition: WizardEdition;
  /** Active special cards when edition === 'anniversary' */
  specialCards: WizardSpecialCardId[];
  /** Standard: true ("Plus/Minus Eins" — sum of bids may NOT equal tricks in round!) */
  forbidEqualBids: boolean;
  /** Optional: players enter bids secretly before revealing them together */
  hiddenBids: boolean;
  /** Standard: true ("Hellsehen" / Stirn-Runde in Runde 1: eigene Karte verdeckt, Gegner-Karten offen) */
  blindRound1?: boolean;
  /** Standard (3->20, 4->15, 5->12, 6->10), Wizard Maximus (5 full-hand rounds), or Custom */
  variant: WizardVariant;
  customTotalRounds?: number;
  /** Initial dealer index (rotates clockwise automatically every round) */
  initialDealerIndex?: number;
  /** Live synchronized state when playMode === 'digital' */
  digitalState?: WizardDigitalState;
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
