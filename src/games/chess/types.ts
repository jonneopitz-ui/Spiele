import type { GamePlayMode } from '../../core/cardEngine';

export type ChessColor = 'w' | 'b';
export type MultiChessColor = 'r' | 'u' | 'y' | 'g'; // Red, Blue, Yellow, Green (Chess.com order!)
export type AnyChessPieceColor = ChessColor | MultiChessColor;

export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type ChessPromotionPiece = 'q' | 'r' | 'b' | 'n';

export type ChessVariant = 'classic2p' | 'ffa3p' | 'ffa4p' | 'teams4p';
export type ChessColorAssignment = 'random' | 'p1_white' | 'p2_white';
export type MultiChessWinRule = 'points' | 'last_king';

export type ChessEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'resign'
  | 'draw_agreement'
  | 'fifty_move'
  | 'threefold'
  | 'insufficient_material'
  | 'points_victory'
  | 'last_king_standing';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export interface MultiChessPiece {
  color: MultiChessColor;
  type: ChessPieceType;
  /** True when this player's army was eliminated (grey dead piece in Chess.com FFA) */
  dead?: boolean;
  /** True when promoted from a pawn (worth 1 pt on capture in Chess.com FFA) */
  promotedFromPawn?: boolean;
}

export interface ChessMoveRecord {
  /** 1-based half-move (ply) index */
  ply: number;
  color: ChessColor;
  /** 0..63 (row*8 + col, where row 0 = rank 8, row 7 = rank 1) */
  from: number;
  to: number;
  piece: ChessPieceType;
  captured?: ChessPieceType;
  promotion?: ChessPromotionPiece;
  /** Standard Algebraic Notation (e.g. 'e4', 'Nf3', 'O-O', 'Qxf7#') */
  san: string;
  timestamp: number;
  isCheck?: boolean;
  isCheckmate?: boolean;
}

export interface MultiChessMoveRecord {
  ply: number;
  color: MultiChessColor;
  from: number;
  to: number;
  piece: ChessPieceType;
  captured?: ChessPieceType;
  capturedColor?: MultiChessColor;
  promotion?: ChessPromotionPiece;
  pointsAwarded: number;
  notation: string;
  timestamp: number;
  eliminatedColor?: MultiChessColor;
}

export interface ChessLiveState {
  /** Canonical FEN string representing the current board, turn, castling, en passant & clocks */
  fen: string;
  whitePlayerId: string;
  blackPlayerId: string;
  turn: ChessColor;
  moves: ChessMoveRecord[];
  /** Repetition counter keyed by board+turn+castling+ep */
  positionCounts: Record<string, number>;
  /** Pending draw offer made by one side (cleared on next move or decline) */
  drawOfferBy: ChessColor | null;
  status: 'playing' | 'finished';
  winnerColor: ChessColor | 'draw' | null;
  endReason: ChessEndReason | null;
  lastMoveTimestamp: number;
}

export interface MultiChessEnPassant {
  /** Square the pawn jumped OVER (capture target) */
  targetSq: number;
  /** Square where the double-pushed pawn currently sits */
  pawnSq: number;
  /** Owner of the vulnerable pawn */
  owner: MultiChessColor;
}

export interface MultiChessLiveState {
  boardKind: '3p_hex' | '4p_cross';
  isTeams: boolean;
  winRule: MultiChessWinRule;
  /** Active turn order of colors (['r','u','g'] for 3P, ['r','u','y','g'] for 4P) */
  colorOrder: MultiChessColor[];
  /** Mapping from army color to playerId */
  playerByColor: Partial<Record<MultiChessColor, string>>;
  /** Sparse board map keyed by square index string (0..195 for 4P, 0..95 for 3P) for compact Firestore storage! */
  pieces: Record<string, MultiChessPiece>;
  /** Castling rights per color: { k: kingside, q: queenside } */
  castling: Partial<Record<MultiChessColor, { k: boolean; q: boolean }>>;
  /** Active en passant targets (cleared when that player's next turn starts) */
  enPassantTargets: MultiChessEnPassant[];
  /** Current turn color */
  turn: MultiChessColor;
  /** Active (not eliminated) colors */
  aliveColors: MultiChessColor[];
  /** Elimination order (first eliminated -> last eliminated) */
  eliminatedColors: MultiChessColor[];
  /** Chess.com FFA points per color */
  points: Partial<Record<MultiChessColor, number>>;
  /** Move history */
  moves: MultiChessMoveRecord[];
  /** Recent event ticker */
  lastEventText?: string;
  status: 'playing' | 'finished';
  winnerColors: MultiChessColor[];
  isDraw?: boolean;
  endReason: ChessEndReason | null;
  lastMoveTimestamp: number;
}

export interface ChessConfig {
  /** Always 'digital' so remote players can play asynchronously in Cloud Groups */
  playMode: GamePlayMode;
  variant: ChessVariant;
  colorAssignment: ChessColorAssignment;
  /** 3P & 4P FFA scoring rule: Chess.com points vs Last King Standing */
  multiWinRule?: MultiChessWinRule;
  /** Optional correspondence safety: require 1 extra tap to confirm a move before sending */
  confirmMoves: boolean;
  /** Live synchronized state for 2-player Chess */
  liveState?: ChessLiveState;
  /** Live synchronized state for 3- & 4-player Chess */
  multiState?: MultiChessLiveState;
}

export interface ChessRoundData {
  variant?: ChessVariant;
  whitePlayerId?: string;
  blackPlayerId?: string;
  winnerColor?: ChessColor | 'draw';
  winnerColors?: MultiChessColor[];
  multiPoints?: Record<string, number>;
  endReason: ChessEndReason;
  totalMoves: number;
  summaryText: string;
}
