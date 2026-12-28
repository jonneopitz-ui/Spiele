import type { GameModule } from '../../core/types';
import { DalmutiMatchView } from './DalmutiMatchView';
import { DalmutiRoleStats } from './DalmutiRoleStats';
import { DalmutiSetupForm } from './DalmutiSetupForm';
import { DALMUTI_STAT_COLUMNS, computeDalmutiPlayerStats } from './stats';
import type { DalmutiConfig, DalmutiRoundData } from './types';

export const dalmutiModule: GameModule<DalmutiConfig, DalmutiRoundData> = {
  id: 'dalmuti',
  name: 'Der/Die Große Dalmuti',
  shortName: 'Dalmuti',
  subtitle: 'Ausgeh-Reihenfolge, Rollen-Tracking & flexible Wertung',
  description:
    'Antippen in Ausgeh-Reihenfolge, offizielle Punkte oder reines Rang-Tracking, Einstieg laufender Spieler:innen und Rollen-Statistik.',
  accentColor: '#f59e0b',
  badge: 'Neu',
  minPlayers: 4,
  maxPlayers: 12,
  defaultConfig: () => ({
    playMode: 'scoring',
    scoringMode: 'points',
    endMode: 'open',
    targetRounds: 10,
    targetScore: 30,
  }),
  getMatchSubtitle: (config) => {
    const dig = config.playMode === 'digital' ? 'Digital · ' : '';
    const mode = config.scoringMode === 'ranks' ? 'Nur Ränge' : 'Punkte';
    if (config.endMode === 'rounds') return `${dig}${mode} · ${config.targetRounds} Rd.`;
    if (config.endMode === 'target' && config.scoringMode === 'points') {
      return `${dig}Ziel ${config.targetScore} Pkt.`;
    }
    return `${dig}${mode} · Offenes Ende`;
  },
  SetupForm: DalmutiSetupForm,
  MatchView: DalmutiMatchView,
  statColumns: DALMUTI_STAT_COLUMNS,
  computePlayerStats: computeDalmutiPlayerStats,
  ExtraStatsView: DalmutiRoleStats,
};
