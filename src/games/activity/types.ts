export type ActivityMode = 'teams' | 'ffa';
export type ActivityDiscipline = 'explain' | 'pantomime' | 'draw';
export type ActivityDisciplineSelection = 'board' | 'free';
export type ActivityDifficulty = 3 | 4 | 5;
export type ActivityWordEra = 'classic' | 'modern';
export type ActivityWordPoolFilter = 'mixed' | 'classic' | 'modern';

export interface ActivityWordEntry {
  word: string;
  difficulty: ActivityDifficulty;
  era: ActivityWordEra;
  isCustom?: boolean;
}

export interface ActivityCustomWord {
  id: string;
  word: string;
  difficulty: ActivityDifficulty;
}

export interface ActivityTeam {
  id: string;
  name: string;
  color: string;
  playerIds: string[];
  /** Index inside playerIds of who acts next for this team */
  nextActorIdx: number;
  score: number;
}

export interface ActivityStroke {
  color: string;
  width: number;
  isEraser?: boolean;
  /** Compact integer pairs [x0, y0, x1, y1, ...] in normalized 0..360 x 0..240 canvas space */
  points: number[];
}

export type ActivityTurnStage =
  | 'handoff'
  | 'pick_difficulty'
  | 'ready'
  | 'running'
  | 'resolve';

export interface ActivityActiveTurn {
  turnNumber: number;
  /** Team ID in 'teams' mode, or null in 'ffa' mode */
  teamId: string | null;
  actorPlayerId: string;
  discipline: ActivityDiscipline;
  /** True when the current field triggers an Offene Runde (all teams/players may guess!) */
  isOpenRound: boolean;
  stage: ActivityTurnStage;
  difficulty: ActivityDifficulty | null;
  word: string | null;
  wordEra: ActivityWordEra | 'custom' | null;
  /** Epoch ms when countdown started (for live multi-device timer display) */
  timerStartedAt: number | null;
  /** Remaining seconds when paused or before start */
  timerRemainingSec: number;
  timerPaused: boolean;
  /** Number of words solved during this active timer turn */
  wordsSolvedInTurn?: number;
  /** Total points earned during this active timer turn */
  pointsInTurn?: number;
}

export interface ActivityTurnLogEntry {
  id: string;
  turnNumber: number;
  actorPlayerId: string;
  teamId: string | null;
  discipline: ActivityDiscipline;
  difficulty: ActivityDifficulty;
  word: string;
  isOpenRound: boolean;
  solved: boolean;
  /** Winning team ID (teams mode) or guessing player ID (ffa mode) when solved */
  solvedByTeamId?: string | null;
  solvedByPlayerId?: string | null;
  pointsAwarded: number;
  timestamp: number;
}

export interface ActivityWinnerInfo {
  title: string;
  subtitle: string;
  winnerIds: string[];
  winningTeamId?: string | null;
}

export interface ActivityGameState {
  phase: 'playing' | 'finished';
  mode: ActivityMode;
  targetScore: number;
  /** Team mode teams */
  teams: ActivityTeam[];
  /** Index into teams (teams mode) or activePlayerIds (ffa mode) */
  activeTurnIdx: number;
  /** FFA scores per playerId */
  ffaScores: Record<string, number>;
  /** All participating playerIds */
  activePlayerIds: string[];
  turnNumber: number;
  currentTurn: ActivityActiveTurn;
  /** Live synchronized canvas strokes (cleared after every turn to keep Firestore tiny!) */
  drawingStrokes: ActivityStroke[];
  /** Words already drawn in this match (prevents any in-match repeats) */
  usedWords: string[];
  history: ActivityTurnLogEntry[];
  winner: ActivityWinnerInfo | null;
}

export interface ActivityConfig {
  mode: ActivityMode;
  teamCount: 2 | 3 | 4;
  targetScore: 30 | 40 | 50;
  turnDurationSec: 45 | 60 | 90;
  disciplineSelection: ActivityDisciplineSelection;
  wordPool: ActivityWordPoolFilter;
  /** Enable live Firestore canvas sync during Zeichnen rounds */
  liveCanvasSync: boolean;
  /** Enable automatic Offene-Runde fields along the board */
  openRoundsEnabled: boolean;
  /** Custom single-word group terms saved locally & embedded into this match */
  customWords: ActivityCustomWord[];
  /** Live synchronized Activity state */
  liveState?: ActivityGameState;
}

export interface ActivityRoundData {
  turnNumber: number;
  actorPlayerId: string;
  discipline: ActivityDiscipline;
  difficulty: ActivityDifficulty;
  word: string;
  isOpenRound: boolean;
  solved: boolean;
  solvedByPlayerId?: string | null;
  pointsAwarded: number;
  summary: string;
}
