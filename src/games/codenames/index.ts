import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { GameModule, GameStatColumn, GameStatRow, Match, Player } from '../../core/types';
import { CodenamesMatchView } from './CodenamesMatchView';
import { CodenamesSetupForm } from './CodenamesSetupForm';
import { generateFreshAntiRepeatSeed } from './engine';
import type { CodenamesConfig, CodenamesRoundData } from './types';
import { loadSavedCustomCodenamesWords } from './wordlist';

const CODENAMES_BASIC_COLUMNS: GameStatColumn[] = [
  { key: 'duetWins', label: 'Duett-Siege', shortLabel: 'Duett', align: 'right' },
  { key: 'assassins', label: 'Attentäter', shortLabel: 'Attent.', align: 'right' },
];

function computeBasicCodenamesStats(
  matches: Match<CodenamesConfig, CodenamesRoundData>[],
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
      duetWins: number;
      assassins: number;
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
          duetWins: 0,
          assassins: 0,
        };
        map.set(pid, acc);
      }
      acc.played += 1;
      if (m.status === 'finished') {
        acc.finished += 1;
        if (m.winnerIds.includes(pid)) {
          acc.wins += 1;
          if (st?.variant === 'duet') acc.duetWins += 1;
        }
        if (st?.winner?.reason === 'assassin' && !m.winnerIds.includes(pid)) {
          acc.assassins += 1;
        }
      }
    });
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
        duetWins: acc.duetWins,
        assassins: acc.assassins,
      },
    }))
    .sort((a, b) => b.wins - a.wins || b.matchesPlayed - a.matchesPlayed);
}

export const codenamesModule: GameModule<CodenamesConfig, CodenamesRoundData> = {
  id: 'codenames',
  name: 'Codenames',
  shortName: 'Codenames',
  subtitle: 'Klassisch & Duett (Koop) · Multi-Handy & Offline-Code',
  description:
    'Volles Codenames-Spielfeld für unterwegs & im Zug: Klassisch (Rot vs. Blau) und Duett (Koop ab 2), 4-Zeichen-Offline-Code, Schlüsselkarten-Sichtschutz & eigene Gruppen-Wörter.',
  accentColor: '#e11d48',
  badge: 'Neu',
  minPlayers: 2,
  maxPlayers: 20,
  defaultConfig: () => {
    const customWords = loadSavedCustomCodenamesWords();
    return {
      variant: 'classic',
      boardSize: 5,
      offlineSeedCode: generateFreshAntiRepeatSeed('classic', 5, customWords),
      timerSeconds: 0,
      duetTurnsTotal: 9,
      customWords,
    };
  },
  getMatchSubtitle: (config) => {
    const varLabel = config.variant === 'duet' ? 'Duett (Koop)' : 'Klassisch';
    const sizeLabel = `${config.boardSize}×${config.boardSize}`;
    const code = config.liveState?.seedCode || config.offlineSeedCode;
    return `${varLabel} · ${sizeLabel}${code ? ` · #${code}` : ''}`;
  },
  SetupForm: CodenamesSetupForm,
  MatchView: CodenamesMatchView,
  statColumns: CODENAMES_BASIC_COLUMNS,
  computePlayerStats: computeBasicCodenamesStats,
};
