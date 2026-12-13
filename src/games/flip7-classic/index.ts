import type { GameModule } from '../../core/types';
import { Flip7MatchView } from '../flip7-shared/Flip7MatchView';
import { Flip7SetupForm } from '../flip7-shared/Flip7SetupForm';
import {
  FLIP7_CLASSIC_STAT_COLUMNS,
  computeFlip7PlayerStats,
} from '../flip7-shared/stats';
import type { Flip7Config, Flip7RoundData } from '../flip7-shared/types';

export const flip7ClassicModule: GameModule<Flip7Config, Flip7RoundData> = {
  id: 'flip7-classic',
  name: 'Flip 7',
  shortName: 'Flip 7',
  subtitle: 'Basisspiel (0–12, ×2, +2 bis +10)',
  description:
    'Zahlenkarten 0–12, Verdoppler ×2, Bonuskarten und +15 Punkte bei 7 verschiedenen Zahlen.',
  accentColor: '#0ea5e9',
  badge: 'Basis',
  minPlayers: 2,
  maxPlayers: 18,
  defaultConfig: () => ({
    edition: 'classic',
    difficulty: 'normal',
    targetScore: 200,
  }),
  getMatchSubtitle: (config) => `Ziel ${config.targetScore} Pkt.`,
  SetupForm: Flip7SetupForm,
  MatchView: Flip7MatchView,
  statColumns: FLIP7_CLASSIC_STAT_COLUMNS,
  computePlayerStats: computeFlip7PlayerStats,
};
