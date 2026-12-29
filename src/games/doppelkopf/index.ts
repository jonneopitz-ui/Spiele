import type { GameModule } from '../../core/types';
import { DoppelkopfExtraStats } from './DoppelkopfExtraStats';
import { DoppelkopfMatchView } from './DoppelkopfMatchView';
import { DoppelkopfSetupForm } from './DoppelkopfSetupForm';
import { DOKO_STAT_COLUMNS, computeDokoPlayerStats } from './stats';
import type { DokoConfig, DokoRoundData } from './types';

export const doppelkopfModule: GameModule<DokoConfig, DokoRoundData> = {
  id: 'doppelkopf',
  name: 'Doppelkopf',
  shortName: 'Doko',
  subtitle: 'Turnier-Wertung, Solo (×3), Sonderpunkte & beliebige Tischgröße',
  description:
    'Turnierstandard (+Spielwert / −Spielwert, Solo ±3×), beliebige Tischgröße (4–16 Spieler:innen) mit Aussetzen & Pause, Direkteingabe, Doko-Rechner, Einzeleingabe und nachträglich änderbarer Spiellänge.',
  accentColor: '#8b5cf6',
  badge: 'Neu',
  minPlayers: 4,
  maxPlayers: 16,
  defaultConfig: () => ({
    playMode: 'scoring',
    withNines: true,
    endMode: 'open',
    targetGames: 24,
    pausedPlayerIds: [],
  }),
  getMatchSubtitle: (config) => {
    const dig = config.playMode === 'digital' ? 'Digital · ' : '';
    if (config.endMode === 'games') {
      return `${dig}Turnier · ${config.targetGames} Spiele`;
    }
    return `${dig}Turnier · Offene Liste`;
  },
  SetupForm: DoppelkopfSetupForm,
  MatchView: DoppelkopfMatchView,
  statColumns: DOKO_STAT_COLUMNS,
  computePlayerStats: computeDokoPlayerStats,
  ExtraStatsView: DoppelkopfExtraStats,
};
