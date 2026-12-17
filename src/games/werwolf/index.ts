import type { GameModule } from '../../core/types';
import { WerwolfExtraStats } from './WerwolfExtraStats';
import { WerwolfMatchView } from './WerwolfMatchView';
import { WerwolfSetupForm } from './WerwolfSetupForm';
import { buildPresetRoleCounts, loadSavedCustomWerwolfRoles } from './roles';
import { WERWOLF_STAT_COLUMNS, computeWerwolfPlayerStats } from './stats';
import type { WerwolfConfig, WerwolfRoundData } from './types';

export const werwolfModule: GameModule<WerwolfConfig, WerwolfRoundData> = {
  id: 'werwolf',
  name: 'Werwolf',
  shortName: 'Werwolf',
  subtitle: 'Multi-Handy ohne Rollenkarten · Mit & ohne Erzähler:in',
  description:
    'Digitale Rollenkarten auf jedem Handy, Nacht-Assistent (Sprachausgabe & stiller Modus), Bettmatratze, Baum, Goethe, Blinzelmädchen & eigene Rollen.',
  accentColor: '#7c3aed',
  badge: 'Neu',
  minPlayers: 4,
  maxPlayers: 24,
  defaultConfig: () => ({
    playMode: 'host',
    wakeMode: 'speech',
    narratorPlayerId: null,
    revealRoleOnDeath: true,
    mayorElectionDay1: true,
    goetheTargetsPerNight: 1,
    roleCounts: buildPresetRoleCounts('erweitert', 8),
    customRoles: loadSavedCustomWerwolfRoles(),
  }),
  getMatchSubtitle: (config) => {
    const mode =
      config.playMode === 'host'
        ? 'Mit Erzähler:in'
        : config.wakeMode === 'speech'
        ? 'Ohne Erzähler:in · Sprache'
        : 'Ohne Erzähler:in · Still';
    const rolesTotal = Object.values(config.roleCounts ?? {}).reduce(
      (a, b) => a + b,
      0
    );
    return `${mode} · ${rolesTotal} Rollen`;
  },
  SetupForm: WerwolfSetupForm,
  MatchView: WerwolfMatchView,
  statColumns: WERWOLF_STAT_COLUMNS,
  computePlayerStats: computeWerwolfPlayerStats,
  ExtraStatsView: WerwolfExtraStats,
};
