import type React from 'react';
import type { PlayerTofuCosmetics } from './tofuShop';

export type ThemePreference = 'dark' | 'light' | 'system';

export interface Player {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  updatedAt?: number;
  archived?: boolean;
  cozyAvatar?: string;
  tofu?: PlayerTofuCosmetics;
}

export type MatchStatus = 'active' | 'finished';

export interface RoundRecord<TData = unknown> {
  id: string;
  roundNumber: number;
  timestamp: number;
  /** Net points per player for this round (used by shared charts, standings & history) */
  scores: Record<string, number>;
  /** Game-specific structured round payload */
  data: TData;
}

export interface Match<TConfig = unknown, TRoundData = unknown> {
  id: string;
  gameId: string;
  status: MatchStatus;
  createdAt: number;
  updatedAt: number;
  finishedAt?: number;
  playerIds: string[];
  playerNamesSnapshot: Record<string, string>;
  /** Optional starting points per player (e.g., for mid-game joiners) */
  initialScores?: Record<string, number>;
  /** Optional round number after which a player joined (0 = from start) */
  joinedAtRound?: Record<string, number>;
  config: TConfig;
  rounds: RoundRecord<TRoundData>[];
  winnerIds: string[];
  /** Firebase Auth UID of the match host (creator) */
  hostUid?: string;
  /** Display name of the match host */
  hostName?: string;
  /** When true, only the host (or active Super-Admin) may edit or delete this match */
  writeProtected?: boolean;
}

export interface BackupPayload {
  schemaVersion: number;
  app: 'spieleblock';
  exportedAt: string;
  players: Player[];
  matches: Match[];
}

export interface GameStatColumn {
  key: string;
  label: string;
  shortLabel?: string;
  align?: 'left' | 'right';
}

export interface GameStatRow {
  playerId: string;
  playerName: string;
  playerColor: string;
  matchesPlayed: number;
  wins: number;
  winRate: number;
  metrics: Record<string, string | number>;
}

export interface SetupFormProps<TConfig> {
  config: TConfig;
  onChange: (next: TConfig) => void;
  /** Optional player pool & current selection (used e.g. by Werwolf Setup for Narrator & balance) */
  players?: Player[];
  selectedPlayerIds?: string[];
}

export interface MatchViewProps<TConfig, TRoundData> {
  match: Match<TConfig, TRoundData>;
  players: Player[];
  onSaveMatch: (updated: Match<TConfig, TRoundData>) => Promise<void>;
  onAddPlayer?: (player: Player) => Promise<void>;
  onBack: () => void;
  onRematch: (match: Match<TConfig, TRoundData>) => void;
  /** True when another user enabled host write-protection on this match */
  readOnly?: boolean;
  /** Current Firebase Auth UID of this device (used e.g. by Werwolf multi-device view) */
  currentUid?: string | null;
}

export interface ExtraStatsViewProps<TConfig, TRoundData> {
  matches: Match<TConfig, TRoundData>[];
  players: Player[];
}

export interface GameModule<TConfig = any, TRoundData = any> {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  description: string;
  accentColor: string;
  badge?: string;
  minPlayers: number;
  maxPlayers: number;
  defaultConfig: () => TConfig;
  getMatchSubtitle: (config: TConfig) => string;
  SetupForm: React.FC<SetupFormProps<TConfig>>;
  MatchView: React.FC<MatchViewProps<TConfig, TRoundData>>;
  statColumns: GameStatColumn[];
  computePlayerStats: (
    matches: Match<TConfig, TRoundData>[],
    players: Player[]
  ) => GameStatRow[];
  ExtraStatsView?: React.FC<ExtraStatsViewProps<TConfig, TRoundData>>;
}

export interface PlannedGamePreview {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
}
