import type { GameModule } from '../../core/types';
import { ChessMatchView } from './ChessMatchView';
import { ChessSetupForm } from './ChessSetupForm';
import { CHESS_STAT_COLUMNS, computeChessPlayerStats } from './stats';
import type { ChessConfig, ChessRoundData } from './types';

export const chessModule: GameModule<ChessConfig, ChessRoundData> = {
  id: 'chess',
  name: 'Schach',
  shortName: 'Schach',
  subtitle: 'Fernschach (2 Personen) · Synchronisiert über Zeitzonen',
  description:
    'Klassisches 2-Personen-Schach optimiert für asynchrones Fernschach über Cloud-Gruppen – inkl. Rochade, En Passant, Umwandlung, Zug-Teilen & Browser-Benachrichtigungen.',
  accentColor: '#b45309',
  badge: 'Neu',
  minPlayers: 2,
  maxPlayers: 2,
  defaultConfig: () => ({
    playMode: 'digital',
    variant: 'classic2p',
    colorAssignment: 'random',
    confirmMoves: true,
  }),
  getMatchSubtitle: (config) => {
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
