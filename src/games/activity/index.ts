import { getPlayerColor, getPlayerName } from '../../core/stats';
import type {
  GameModule,
  GameStatColumn,
  GameStatRow,
  Match,
  Player,
} from '../../core/types';
import { ActivityMatchView } from './ActivityMatchView';
import { ActivitySetupForm } from './ActivitySetupForm';
import type { ActivityConfig, ActivityRoundData } from './types';
import { loadSavedCustomActivityWords } from './words';

const ACTIVITY_BASIC_COLUMNS: GameStatColumn[] = [
  { key: 'solvedRate', label: 'Trefferquote', shortLabel: 'Quote', align: 'right' },
  { key: 'points', label: 'Gesamtpunkte', shortLabel: 'Punkte', align: 'right' },
];

function computeBasicActivityStats(
  matches: Match<ActivityConfig, ActivityRoundData>[],
  players: Player[]
): GameStatRow[] {
  const map = new Map<
    string,
    {
      playerId: string;
      name: string;
      color: string;
      played: number;
      finished: number;
      wins: number;
      acted: number;
      solved: number;
      points: number;
    }
  >();

  for (const m of matches) {
    const st = m.config?.liveState;
    m.playerIds.forEach((pid, idx) => {
      let acc = map.get(pid);
      if (!acc) {
        acc = {
          playerId: pid,
          name: getPlayerName(pid, players, m),
          color: getPlayerColor(pid, players, idx),
          played: 0,
          finished: 0,
          wins: 0,
          acted: 0,
          solved: 0,
          points: 0,
        };
        map.set(pid, acc);
      }
      acc.played += 1;
      if (m.status === 'finished') {
        acc.finished += 1;
        if (m.winnerIds.includes(pid)) acc.wins += 1;
      }
      for (const r of m.rounds) {
        acc.points += r.scores[pid] ?? 0;
      }
    });

    if (st) {
      for (const h of st.history) {
        const acc = map.get(h.actorPlayerId);
        if (acc) {
          acc.acted += 1;
          if (h.solved) acc.solved += 1;
        }
      }
    }
  }

  return Array.from(map.values())
    .map((acc) => ({
      playerId: acc.playerId,
      playerName: acc.name,
      playerColor: acc.color,
      matchesPlayed: acc.played,
      wins: acc.wins,
      winRate:
        acc.finished > 0 ? Math.round((acc.wins / acc.finished) * 100) : 0,
      metrics: {
        solvedRate:
          acc.acted > 0 ? `${Math.round((acc.solved / acc.acted) * 100)}%` : '–',
        points: acc.points,
      },
    }))
    .sort((a, b) => b.wins - a.wins || Number(b.metrics.points) - Number(a.metrics.points));
}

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
  statColumns: ACTIVITY_BASIC_COLUMNS,
  computePlayerStats: computeBasicActivityStats,
};
