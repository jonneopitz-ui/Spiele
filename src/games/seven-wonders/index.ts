import type { GameModule } from '../../core/types';
import { SevenWondersExtraStats } from './SevenWondersExtraStats';
import { SevenWondersMatchView } from './SevenWondersMatchView';
import { SevenWondersSetupForm } from './SevenWondersSetupForm';
import {
  SEVEN_WONDERS_STAT_COLUMNS,
  computeSevenWondersPlayerStats,
} from './stats';
import type { SevenWondersConfig, SevenWondersRoundData } from './types';

export const sevenWondersModule: GameModule<
  SevenWondersConfig,
  SevenWondersRoundData
> = {
  id: 'seven-wonders',
  name: '7 Wonders',
  shortName: '7 Wonders',
  subtitle: 'Grundspiel (2. Ed.) · Wissenschafts-Automatik & Weltwunder',
  description:
    'Digitaler Wertungsblock für 7 Wonders (3–7 Personen) mit allen 7 Weltwundern (Tag/Nacht), automatischem Wissenschafts- & Joker-Optimierer, Militär-Helfer und Münz-Tiebreaker.',
  accentColor: '#d97706',
  badge: 'Neu',
  minPlayers: 3,
  maxPlayers: 7,
  defaultConfig: () => ({
    wonderSidePolicy: 'day_only',
    autoAssignWonders: true,
  }),
  getMatchSubtitle: (config) => {
    const sideLabel =
      config.wonderSidePolicy === 'day_only'
        ? 'Tag-Seiten'
        : config.wonderSidePolicy === 'random'
        ? 'Tag/Nacht zufällig'
        : 'Tag/Nacht frei';
    return `Grundspiel · ${sideLabel}`;
  },
  SetupForm: SevenWondersSetupForm,
  MatchView: SevenWondersMatchView,
  statColumns: SEVEN_WONDERS_STAT_COLUMNS,
  computePlayerStats: computeSevenWondersPlayerStats,
  ExtraStatsView: SevenWondersExtraStats,
};
