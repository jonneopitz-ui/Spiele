import type { WizardSpecialCardId } from '../../games/wizard/types';

/** Shared play-mode switch for every hybrid game in Spieleblock */
export type GamePlayMode = 'scoring' | 'digital';

export type CardDeckId =
  | 'flip7'
  | 'dalmuti'
  | 'wizard'
  | 'german'
  | 'seven-wonders';

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

export type TableThemeId =
  | 'flip7-classic'
  | 'flip7-flipmas'
  | 'flip7-vengeance'
  | 'dalmuti'
  | 'wizard'
  | 'german'
  | 'seven-wonders';

// ---- 1. Flip 7 Card Spec (Classic, Echt fies & 12 Days of Flipmas) ----
export type Flip7CardVariant = 'classic' | 'vengeance' | 'flipmas';
export type Flip7ActionKind =
  | 'freeze'
  | 'flip3'
  | 'second_chance'
  | 'geschenkpapier'
  | 'verschenke3'
  | 'geschenkkarte';

export interface Flip7CardSpec {
  deck: 'flip7';
  id: string;
  variant: Flip7CardVariant;
  kind: 'number' | 'modifier' | 'action';
  /** Number 0..13 for kind='number', or +2..+10 / -2..-10 for kind='modifier' */
  value?: number;
  /** 'x2' or 'div2' when kind='modifier' and value is omitted */
  multiplier?: 'x2' | 'div2';
  action?: Flip7ActionKind;
  /** Flipmas: card is wrapped with Geschenkpapier */
  wrapped?: boolean;
}

// ---- 2. Der/Die Große Dalmuti Card Spec ----
export interface DalmutiCardSpec {
  deck: 'dalmuti';
  id: string;
  /** 1 = Große:r Dalmuti .. 12 = Tagelöhner:in, 13 = Narr */
  rank: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
}

// ---- 3. Wizard Card Spec (60 base + 9 Anniversary special cards) ----
export type WizardCardSuit = 'blue' | 'red' | 'green' | 'yellow';

export interface WizardCardSpec {
  deck: 'wizard';
  id: string;
  kind: 'number' | 'wizard' | 'jester' | 'special';
  suit?: WizardCardSuit;
  value?: number; // 1..13
  specialId?: WizardSpecialCardId;
}

// ---- 4. Deutsches Blatt Card Spec (Skat & Doppelkopf) ----
export type GermanSuit = 'eichel' | 'gruen' | 'herz' | 'schellen';
export type GermanRank = '7' | '8' | '9' | '10' | 'U' | 'O' | 'K' | 'A';

export interface GermanDeckCardSpec {
  deck: 'german';
  id: string;
  suit: GermanSuit;
  rank: GermanRank;
  /** Subtle badge when card is currently Trump in Skat/Doppelkopf */
  isTrump?: boolean;
}

// ---- 5. 7 Wonders Card Spec (Ages I-III, 7 building colors) ----
export type SevenWondersCardColor =
  | 'brown'
  | 'grey'
  | 'blue'
  | 'yellow'
  | 'red'
  | 'green'
  | 'purple';

export interface SevenWondersCardSpec {
  deck: 'seven-wonders';
  id: string;
  age: 1 | 2 | 3;
  color: SevenWondersCardColor;
  name: string;
  /** Compact effect label, e.g. '3 SP', '🛡️🛡️', '🧭', 'Holz/Ziegel' */
  effectLabel: string;
  /** Compact cost tokens, e.g. ['Holz', 'Stein'] or ['1🪙'] */
  costLabels?: string[];
  /** Optional free-build chain symbol label */
  chainLabel?: string;
}

export type PlayingCardSpec =
  | Flip7CardSpec
  | DalmutiCardSpec
  | WizardCardSpec
  | GermanDeckCardSpec
  | SevenWondersCardSpec;

export type TableSeatIdentity =
  | { kind: 'player'; playerId: string }
  | { kind: 'pass_phone' }
  | { kind: 'table' };
