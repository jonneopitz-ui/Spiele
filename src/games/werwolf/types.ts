export type WerwolfFaction = 'dorf' | 'werwolf' | 'solo';

export type BuiltinWerwolfRoleId =
  | 'dorfbewohner'
  | 'werwolf'
  | 'seherin'
  | 'hexe'
  | 'jaeger'
  | 'amor'
  | 'beschuetzer'
  | 'baum'
  | 'blinzelmaedchen'
  | 'bettmatratze'
  | 'urwolf'
  | 'grosser_boeser_wolf'
  | 'weisser_werwolf'
  | 'goethe'
  | 'engel';

export type WerwolfRoleId = BuiltinWerwolfRoleId | string;

export type CustomRoleWakeFrequency = 'never' | 'night1' | 'every_night';
export type CustomRoleActionType = 'none' | 'pick_player';

export interface CustomWerwolfRoleDef {
  id: string;
  name: string;
  faction: WerwolfFaction;
  description: string;
  wakeFrequency: CustomRoleWakeFrequency;
  actionType: CustomRoleActionType;
  wakePrompt?: string;
}

export interface WerwolfRoleDef {
  id: WerwolfRoleId;
  name: string;
  shortName: string;
  faction: WerwolfFaction;
  description: string;
  nightHint: string;
  isCustom?: boolean;
  unique?: boolean;
  wakeFrequency?: CustomRoleWakeFrequency;
  actionType?: CustomRoleActionType;
}

export type WerwolfPlayMode = 'host' | 'no_host';
export type WerwolfWakeMode = 'speech' | 'silent';

export type WerwolfPhase =
  | 'lobby'
  | 'night'
  | 'morning'
  | 'day_mayor'
  | 'day_discussion'
  | 'hunter_shot'
  | 'mayor_succession'
  | 'finished';

export type WerwolfNightStepKind =
  | 'amor'
  | 'beschuetzer'
  | 'bettmatratze'
  | 'werwoelfe'
  | 'urwolf'
  | 'grosser_boeser_wolf'
  | 'weisser_werwolf'
  | 'seherin'
  | 'hexe'
  | 'goethe'
  | 'custom';

export interface WerwolfNightStep {
  id: string;
  kind: WerwolfNightStepKind;
  title: string;
  subtitle: string;
  speechWake: string;
  speechSleep: string;
  /** Players who wake up in this step (alive players with matching role/faction) */
  actorIds: string[];
  /** True when the role exists in this match but all holders are already dead (decoy call!) */
  isDecoy: boolean;
  /** Optional custom role ID when kind === 'custom' */
  customRoleId?: string;
  /** Shows a reminder that Blinzelmädchen may peek ONLY during this step */
  blinzelAllowed?: boolean;
}

export interface WerwolfNightActions {
  amorPair?: [string, string];
  beschuetzerTargetId?: string;
  bettmatratzeHostId?: string;
  /** Wolf votes per wolf playerId -> targetId (for live multi-wolf coordination) */
  wolfVotes?: Record<string, string>;
  wolfTargetId?: string;
  urwolfInfect?: boolean;
  gbwTargetId?: string;
  whiteWolfTargetId?: string;
  seherinTargetId?: string;
  seherinResultRoleId?: WerwolfRoleId;
  hexeHeal?: boolean;
  hexePoisonTargetId?: string;
  goetheTargetIds?: string[];
  /** Custom role target selections: roleId -> targetId */
  customTargets?: Record<string, string>;
  /** Silent-mode Blinzelmädchen peek flag for current night */
  blinzelPeekedWolfId?: string;
}

export type WerwolfDeathCause =
  | 'werwolf'
  | 'grosser_boeser_wolf'
  | 'weisser_werwolf'
  | 'hexe_gift'
  | 'bettmatratze_mitgestorben'
  | 'lynch'
  | 'jaeger'
  | 'liebeskummer';

export interface WerwolfDeathEvent {
  playerId: string;
  cause: WerwolfDeathCause;
  nightOrDay: string;
  revealedRoleId?: WerwolfRoleId;
}

export interface WerwolfChronicleEntry {
  id: string;
  phaseLabel: string;
  timestamp: number;
  summary: string;
  detail?: string;
  /** Visible only to narrator during game, shown to everyone after game ends */
  secretDetail?: string;
}

export interface WerwolfWinnerInfo {
  faction: 'dorf' | 'werwolf' | 'verliebte' | 'goethe' | 'weisser_werwolf' | 'engel';
  title: string;
  subtitle: string;
  winnerIds: string[];
}

export interface WerwolfGameState {
  phase: WerwolfPhase;
  /** Increments with each night (1, 2, 3...) */
  nightNumber: number;
  /** Increments with each day (1, 2, 3...) */
  dayNumber: number;
  /** Active player IDs participating as characters (excludes narrator if narrator is in playerIds) */
  activePlayerIds: string[];
  /** Assigned role per active playerId */
  roles: Record<string, WerwolfRoleId>;
  /** Effective faction override (e.g., when Urwolf infects a villager!) */
  infectedIds: string[];
  /** Living player IDs */
  aliveIds: string[];
  /** Dead player IDs in death order */
  deadIds: string[];
  /** Cause of death per dead player */
  deathCauses: Record<string, WerwolfDeathCause>;
  /** Night number in which player died (0 = Day 1, 1 = Night 1, etc.) */
  diedInNight: Record<string, number>;
  /** Amor lovers pair (if any) */
  lovers: [string, string] | null;
  /** Current Bürgermeister:in playerId */
  mayorId: string | null;
  /** Players permanently enchanted by Goethe (must speak in rhymes forever!) */
  enchantedIds: string[];
  /** Hexe single-use potions (never refill!) */
  hexeHealUsed: boolean;
  hexePoisonUsed: boolean;
  /** Urwolf single-use infection */
  urwolfUsed: boolean;
  /** Baum 1-hit werewolf shield */
  baumShieldUsed: boolean;
  /** Beschützer:in cannot protect the same player twice in a row */
  lastBeschuetzerTargetId: string | null;
  /** Bettmatratze cannot sleep at the same player twice in a row */
  lastBettmatratzeHostId: string | null;
  /** Current night step queue & pointer */
  nightSteps: WerwolfNightStep[];
  nightStepIndex: number;
  /** Working draft of actions taken during the current night */
  currentNight: WerwolfNightActions;
  /** Deaths announced at the start of the current morning */
  lastMorningDeaths: WerwolfDeathEvent[];
  /** Pending post-death reaction queues */
  pendingHunterId: string | null;
  pendingMayorSuccessionFromId: string | null;
  /** Where to return once hunter_shot / mayor_succession resolves */
  returnPhaseAfterReaction: WerwolfPhase;
  /** Optional device claims (playerId -> uid) so phones stay cleanly linked */
  deviceClaims: Record<string, string>;
  /** Full chronological log */
  chronicle: WerwolfChronicleEntry[];
  /** Set when a victory condition is met */
  winner: WerwolfWinnerInfo | null;
}

export interface WerwolfConfig {
  playMode: WerwolfPlayMode;
  wakeMode: WerwolfWakeMode;
  /** Selected narrator playerId in 'host' mode (null = external narrator / device owner) */
  narratorPlayerId: string | null;
  revealRoleOnDeath: boolean;
  mayorElectionDay1: boolean;
  goetheTargetsPerNight: 1 | 2;
  /** Selected counts per roleId */
  roleCounts: Record<string, number>;
  /** Custom user-created roles embedded into this match */
  customRoles: CustomWerwolfRoleDef[];
  /** Live synchronized Werwolf match state (initialized when match opens/starts) */
  liveState?: WerwolfGameState;
}

export interface WerwolfRoundData {
  phase: 'night' | 'day';
  cycleNumber: number;
  deaths: WerwolfDeathEvent[];
  summary: string;
}
