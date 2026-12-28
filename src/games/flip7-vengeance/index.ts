import type { GameModule } from '../../core/types';
import { Flip7MatchView } from '../flip7-shared/Flip7MatchView';
import { Flip7SetupForm } from '../flip7-shared/Flip7SetupForm';
import {
  FLIP7_VENGEANCE_STAT_COLUMNS,
  computeFlip7PlayerStats,
} from '../flip7-shared/stats';
import type { Flip7Config, Flip7RoundData } from '../flip7-shared/types';

export const flip7VengeanceModule: GameModule<Flip7Config, Flip7RoundData> = {
  id: 'flip7-vengeance',
  name: 'Flip 7 echt fies',
  shortName: 'Echt fies',
  subtitle: 'Normal & Schwer (0–13, Lucky 13, ÷2, −2 bis −10)',
  description:
    'Inklusive Lucky 13, Null-Karte, Strafkarten und Schwerem Modus mit Minuspunkten & −15 Angriff.',
  accentColor: '#e11d48',
  badge: 'Echt fies',
  minPlayers: 2,
  maxPlayers: 18,
  defaultConfig: () => ({
    edition: 'vengeance',
    playMode: 'scoring',
    difficulty: 'normal',
    targetScore: 200,
  }),
  getMatchSubtitle: (config) =>
    `${config.playMode === 'digital' ? 'Digital · ' : ''}${
      config.difficulty === 'hard' ? 'Schwer' : 'Normal'
    } · Ziel ${config.targetScore} Pkt.`,
  SetupForm: Flip7SetupForm,
  MatchView: Flip7MatchView,
  statColumns: FLIP7_VENGEANCE_STAT_COLUMNS,
  computePlayerStats: computeFlip7PlayerStats,
};
