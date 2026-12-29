import type { GameModule } from '../../core/types';
import { ChessMatchView } from './ChessMatchView';
import { ChessSetupForm } from './ChessSetupForm';
import { CHESS_STAT_COLUMNS, computeChessPlayerStats } from './stats';
import type { ChessConfig, ChessRoundData } from './types';

export const chessModule: GameModule<ChessConfig, ChessRoundData> = {
  id: 'chess',
  name: 'Schach',
  shortName: 'Schach',
  subtitle: '2P-Fernschach, 3P-Sechseck & 4P-Kreuzbrett (Chess.com)',
  description:
    'Asynchrones Fernschach für 2, 3 oder 4 Personen – klassisches 8×8-Brett, 96-Felder-Sechseckbrett (3P) und originales Chess.com 14×14-Kreuzbrett (4P FFA & 2v2 Teams).',
  accentColor: '#b45309',
  badge: 'Neu',
  minPlayers: 2,
  maxPlayers: 4,
  defaultConfig: () => ({
    playMode: 'digital',
    variant: 'classic2p',
    colorAssignment: 'random',
    multiWinRule: 'points',
    confirmMoves: true,
  }),
  getMatchSubtitle: (config) => {
    if (config.multiState) {
      const ms = config.multiState;
      const mode =
        ms.boardKind === '3p_hex'
          ? '3P-Sechseck'
          : ms.isTeams
          ? '4P-Teams'
          : '4P-FFA';
      const rounds = Math.ceil(ms.moves.length / ms.colorOrder.length);
      return rounds > 0 ? `${mode} · Rd. ${rounds}` : mode;
    }
    if (config.variant === 'ffa3p') return '3P-Sechseck';
    if (config.variant === 'teams4p') return '4P-Teams';
    if (config.variant === 'ffa4p') return '4P-FFA';
    const moves = config.liveState?.moves.length ?? 0;
    const fullMoves = Math.ceil(moves / 2);
    return moves > 0
      ? `Fernschach · Zug ${fullMoves}`
      : 'Fernschach · 2 Personen';
  },
  SetupForm: ChessSetupForm,
  MatchView: ChessMatchView,
  statColumns: CHESS_STAT_COLUMNS,
  computePlayerStats: computeChessPlayerStats,
};
