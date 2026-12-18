import type { GameModule } from '../../core/types';
import { ActivityExtraStats } from './ActivityExtraStats';
import { ActivityMatchView } from './ActivityMatchView';
import { ActivitySetupForm } from './ActivitySetupForm';
import { ACTIVITY_STAT_COLUMNS, computeActivityPlayerStats } from './stats';
import type { ActivityConfig, ActivityRoundData } from './types';
import { loadSavedCustomActivityWords } from './words';

export const activityModule: GameModule<ActivityConfig, ActivityRoundData> = {
  id: 'activity',
  name: 'Activity',
  shortName: 'Activity',
  subtitle: 'Erklären · Pantomime · Live-Zeichenbrett (Klassik & Modern)',
  description:
    'Team-Modus & Jeder-gegen-jeden mit über 700 familienfreundlichen Einzelwörtern (Klassik + Modern), Stufen 3/4/5, Offenen Runden, Sanduhr-Timer & Live-Zeichenbrett.',
  accentColor: '#f59e0b',
  badge: 'Neu',
  minPlayers: 3,
  maxPlayers: 20,
  defaultConfig: () => ({
    mode: 'teams',
    teamCount: 2,
    targetScore: 40,
    turnDurationSec: 60,
    disciplineSelection: 'board',
    wordPool: 'mixed',
    liveCanvasSync: true,
    openRoundsEnabled: true,
    customWords: loadSavedCustomActivityWords(),
  }),
  getMatchSubtitle: (config) => {
    const modeLabel =
      config.mode === 'teams' ? `${config.teamCount} Teams` : 'Jeder gegen jeden';
    const poolLabel =
      config.wordPool === 'classic'
        ? 'Klassik'
        : config.wordPool === 'modern'
        ? 'Modern'
        : 'Mix';
    return `${modeLabel} · Ziel ${config.targetScore} · ${poolLabel}`;
  },
  SetupForm: ActivitySetupForm,
  MatchView: ActivityMatchView,
  statColumns: ACTIVITY_STAT_COLUMNS,
  computePlayerStats: computeActivityPlayerStats,
  ExtraStatsView: ActivityExtraStats,
};
