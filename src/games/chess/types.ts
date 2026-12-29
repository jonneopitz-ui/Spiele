import type { GamePlayMode } from '../../core/cardEngine';

export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type ChessPromotionPiece = 'q' | 'r' | 'b' | 'n';

/** Prepared for future 4-player (Chess.com 14x14) & 3-player variants */
export type ChessVariant = 'classic2p';
export type ChessColorAssignment = 'random' | 'p1_white' | 'p2_white';

export type ChessEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'resign'
  | 'draw_agreement'
  | 'fifty_move'
  | 'threefold'
  | 'insufficient_material';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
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

export interface ChessConfig {
  /** Always 'digital' so both remote players can play asynchronously in Cloud Groups */
  playMode: GamePlayMode;
  variant: ChessVariant;
  colorAssignment: ChessColorAssignment;
  /** Optional correspondence safety: require 1 extra tap to confirm a move before sending */
  confirmMoves: boolean;
  /** Live synchronized state */
  liveState?: ChessLiveState;
}

export interface ChessRoundData {
  whitePlayerId: string;
  blackPlayerId: string;
  winnerColor: ChessColor | 'draw';
  endReason: ChessEndReason;
  totalMoves: number;
  summaryText: string;
}
