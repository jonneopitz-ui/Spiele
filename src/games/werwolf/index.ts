import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { GameModule, GameStatColumn, GameStatRow, Match, Player } from '../../core/types';
import { WerwolfMatchView } from './WerwolfMatchView';
import { WerwolfSetupForm } from './WerwolfSetupForm';
import { buildPresetRoleCounts, loadSavedCustomWerwolfRoles } from './roles';
import type { WerwolfConfig, WerwolfRoundData } from './types';

const WERWOLF_BASIC_STAT_COLUMNS: GameStatColumn[] = [
  { key: 'survived', label: 'Überlebt', shortLabel: 'Überl.', align: 'right' },
  { key: 'narrated', label: 'Geleitet', shortLabel: 'Erzähl.', align: 'right' },
];

function computeBasicWerwolfStats(
  matches: Match<WerwolfConfig, WerwolfRoundData>[],
  players: Player[]
): GameStatRow[] {
  const map = new Map<
    string,
    {
      playerId: string;
      name: string;
      color: string;
      matchesPlayed: number;
      finishedMatches: number;
      wins: number;
      survived: number;
      narrated: number;
    }
  >();

  const ensure = (pid: string, m: Match<WerwolfConfig, WerwolfRoundData>, idx: number) => {
    let acc = map.get(pid);
    if (!acc) {
      acc = {
        playerId: pid,
        name: getPlayerName(pid, players, m),
        color: getPlayerColor(pid, players, idx),
        matchesPlayed: 0,
        finishedMatches: 0,
        wins: 0,
        survived: 0,
        narrated: 0,
      };
      map.set(pid, acc);
    }
    return acc;
  };

  for (const m of matches) {
    const narratorId = m.config?.narratorPlayerId ?? null;
    if (narratorId) {
      ensure(narratorId, m, 0).narrated += 1;
    }
    const state = m.config?.liveState;
    const activeIds = state?.activePlayerIds ?? m.playerIds.filter((id) => id !== narratorId);

    activeIds.forEach((pid, idx) => {
      const acc = ensure(pid, m, idx);
      acc.matchesPlayed += 1;
      if (m.status === 'finished') {
        acc.finishedMatches += 1;
        if (m.winnerIds.includes(pid)) acc.wins += 1;
        if (state?.aliveIds.includes(pid)) acc.survived += 1;
      }
    });
  }

  return Array.from(map.values())
    .map((acc) => ({
      playerId: acc.playerId,
      playerName: acc.name,
      playerColor: acc.color,
      matchesPlayed: acc.matchesPlayed,
      wins: acc.wins,
      winRate:
        acc.finishedMatches > 0
          ? Math.round((acc.wins / acc.finishedMatches) * 100)
          : 0,
      metrics: {
        survived: acc.survived,
        narrated: acc.narrated,
      },
    }))
    .sort((a, b) => b.wins - a.wins || b.matchesPlayed - a.matchesPlayed);
}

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
  statColumns: WERWOLF_BASIC_STAT_COLUMNS,
  computePlayerStats: computeBasicWerwolfStats,
};
