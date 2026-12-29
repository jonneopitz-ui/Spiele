import type { GameModule } from '../../core/types';
import { SkatExtraStats } from './SkatExtraStats';
import { SkatMatchView } from './SkatMatchView';
import { SkatSetupForm } from './SkatSetupForm';
import { SKAT_STAT_COLUMNS, computeSkatPlayerStats } from './stats';
import type { SkatConfig, SkatRoundData } from './types';

export const skatModule: GameModule<SkatConfig, SkatRoundData> = {
  id: 'skat',
  name: 'Skat',
  shortName: 'Skat',
  subtitle: 'Klassische Liste, Ramsch, beliebige Tischgröße & Rechner',
  description:
    'Klassische Skat-Abrechnung (+Spielwert / −2× verloren) inkl. Ramsch, automatischer Geber:innen-Rotation für 3+ Spieler:innen, Pause-Funktion sowie Direkteingabe & Skat-Rechner.',
  accentColor: '#10b981',
  badge: 'Neu',
  minPlayers: 3,
  maxPlayers: 16,
  defaultConfig: () => ({
    playMode: 'scoring',
    endMode: 'open',
    targetGames: 24,
    pausedPlayerIds: [],
  }),
  getMatchSubtitle: (config) => {
    const dig = config.playMode === 'digital' ? 'Digital · ' : '';
    if (config.endMode === 'games') {
      return `${dig}Klassisch · ${config.targetGames} Spiele`;
    }
    return `${dig}Klassisch · Offene Liste`;
  },
  SetupForm: SkatSetupForm,
  MatchView: SkatMatchView,
  statColumns: SKAT_STAT_COLUMNS,
  computePlayerStats: computeSkatPlayerStats,
  ExtraStatsView: SkatExtraStats,
};
