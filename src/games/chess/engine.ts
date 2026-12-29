import { secureRandomInt } from '../../core/cardEngine';
import type { Match } from '../../core/types';
import type {
  ChessColor,
  ChessConfig,
  ChessEndReason,
  ChessLiveState,
  ChessMoveRecord,
  ChessPiece,
  ChessPieceType,
  ChessPromotionPiece,
  ChessRoundData,
} from './types';

export const INITIAL_CHESS_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const START_PIECE_COUNTS: Record<Exclude<ChessPieceType, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

export interface ParsedChessPosition {
  board: (ChessPiece | null)[];
  turn: ChessColor;
  castling: {
    wK: boolean;
    wQ: boolean;
    bK: boolean;
    bQ: boolean;
  };
  /** En passant target square index (0..63), or null */
  epSquare: number | null;
  halfmoveClock: number;
  fullmoveNumber: number;
}

export interface LegalChessMove {
  from: number;
  to: number;
  piece: ChessPieceType;
  captured?: ChessPieceType;
  isEnPassant?: boolean;
  isCastleKingside?: boolean;
  isCastleQueenside?: boolean;
  promotion?: ChessPromotionPiece;
}

export function oppositeColor(color: ChessColor): ChessColor {
  return color === 'w' ? 'b' : 'w';
}

export function squareToAlgebraic(sq: number): string {
  const row = Math.floor(sq / 8);
  const col = sq % 8;
  return `${FILES[col]}${8 - row}`;
}

export function algebraicToSquare(text: string): number | null {
  if (text.length !== 2) return null;
  const col = FILES.indexOf(text[0] as (typeof FILES)[number]);
  const rank = parseInt(text[1], 10);
  if (col < 0 || !Number.isFinite(rank) || rank < 1 || rank > 8) return null;
  return (8 - rank) * 8 + col;
}

export function parseFen(fen: string): ParsedChessPosition {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] ?? INITIAL_CHESS_FEN.split(' ')[0];
  const turn: ChessColor = parts[1] === 'b' ? 'b' : 'w';
  const castlingStr = parts[2] ?? '-';
  const epStr = parts[3] ?? '-';
  const halfmoveClock = Math.max(0, parseInt(parts[4] ?? '0', 10) || 0);
  const fullmoveNumber = Math.max(1, parseInt(parts[5] ?? '1', 10) || 1);

  const board: (ChessPiece | null)[] = new Array(64).fill(null);
  const ranks = placement.split('/');
  for (let r = 0; r < 8 && r < ranks.length; r++) {
    let c = 0;
    for (const ch of ranks[r]) {
      if (ch >= '1' && ch <= '8') {
        c += parseInt(ch, 10);
      } else {
        const lower = ch.toLowerCase() as ChessPieceType;
        if (['p', 'n', 'b', 'r', 'q', 'k'].includes(lower) && c < 8) {
          board[r * 8 + c] = {
            color: ch === lower ? 'b' : 'w',
            type: lower,
          };
          c += 1;
        }
      }
    }
  }

  return {
    board,
    turn,
    castling: {
      wK: castlingStr.includes('K'),
      wQ: castlingStr.includes('Q'),
      bK: castlingStr.includes('k'),
      bQ: castlingStr.includes('q'),
    },
    epSquare: epStr === '-' ? null : algebraicToSquare(epStr),
    halfmoveClock,
    fullmoveNumber,
  };
}

export function serializeFen(pos: ParsedChessPosition): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    let rowStr = '';
    for (let c = 0; c < 8; c++) {
      const piece = pos.board[r * 8 + c];
      if (!piece) {
        empty += 1;
      } else {
        if (empty > 0) {
          rowStr += String(empty);
          empty = 0;
        }
        rowStr += piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
      }
    }
    if (empty > 0) rowStr += String(empty);
    rows.push(rowStr);
  }

  let castling = '';
  if (pos.castling.wK) castling += 'K';
  if (pos.castling.wQ) castling += 'Q';
  if (pos.castling.bK) castling += 'k';
  if (pos.castling.bQ) castling += 'q';
  if (!castling) castling = '-';

  const ep = pos.epSquare !== null ? squareToAlgebraic(pos.epSquare) : '-';
  return `${rows.join('/')} ${pos.turn} ${castling} ${ep} ${pos.halfmoveClock} ${pos.fullmoveNumber}`;
}

export function getRepetitionKey(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 4).join(' ');
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function isSquareAttacked(
  board: (ChessPiece | null)[],
  sq: number,
  byColor: ChessColor
): boolean {
  const r = Math.floor(sq / 8);
  const c = sq % 8;

  const pawnSrcRow = byColor === 'w' ? r + 1 : r - 1;
  for (const dc of [-1, 1]) {
    if (inBounds(pawnSrcRow, c + dc)) {
      const p = board[pawnSrcRow * 8 + (c + dc)];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  const knightDeltas = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightDeltas) {
    const nr = r + dr;
    const nc = c + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr * 8 + nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr * 8 + nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) {
          return true;
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) {
          return true;
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function findKingSquare(
  board: (ChessPiece | null)[],
  color: ChessColor
): number {
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.color === color && p.type === 'k') return i;
  }
  return -1;
}

export function isKingInCheck(
  board: (ChessPiece | null)[],
  color: ChessColor
): boolean {
  const kingSq = findKingSquare(board, color);
  if (kingSq < 0) return false;
  return isSquareAttacked(board, kingSq, oppositeColor(color));
}

function applyMoveToPosition(
  pos: ParsedChessPosition,
  move: LegalChessMove
): ParsedChessPosition {
  const board = pos.board.slice();
  const moving = board[move.from];
  const color = pos.turn;

  const castling = { ...pos.castling };
  let nextEp: number | null = null;

  board[move.from] = null;

  if (move.isEnPassant) {
    const capRow = color === 'w' ? Math.floor(move.to / 8) + 1 : Math.floor(move.to / 8) - 1;
    const capCol = move.to % 8;
    board[capRow * 8 + capCol] = null;
  }

  if (move.isCastleKingside) {
    const rankRow = color === 'w' ? 7 : 0;
    board[rankRow * 8 + 5] = board[rankRow * 8 + 7];
    board[rankRow * 8 + 7] = null;
  } else if (move.isCastleQueenside) {
    const rankRow = color === 'w' ? 7 : 0;
    board[rankRow * 8 + 3] = board[rankRow * 8 + 0];
    board[rankRow * 8 + 0] = null;
  }

  board[move.to] = {
    color,
    type: move.promotion ?? moving?.type ?? move.piece,
  };

  if (move.piece === 'p' && Math.abs(move.to - move.from) === 16) {
    nextEp = (move.from + move.to) / 2;
  }

  if (move.from === 60 || move.to === 60) {
    castling.wK = false;
    castling.wQ = false;
  }
  if (move.from === 4 || move.to === 4) {
    castling.bK = false;
    castling.bQ = false;
  }
  if (move.from === 63 || move.to === 63) castling.wK = false;
  if (move.from === 56 || move.to === 56) castling.wQ = false;
  if (move.from === 7 || move.to === 7) castling.bK = false;
  if (move.from === 0 || move.to === 0) castling.bQ = false;

  const isResetHalfmove = move.piece === 'p' || Boolean(move.captured);
  return {
    board,
    turn: oppositeColor(color),
    castling,
    epSquare: nextEp,
    halfmoveClock: isResetHalfmove ? 0 : pos.halfmoveClock + 1,
    fullmoveNumber:
      color === 'b' ? pos.fullmoveNumber + 1 : pos.fullmoveNumber,
  };
}

export function generateLegalMoves(pos: ParsedChessPosition): LegalChessMove[] {
  const pseudo: LegalChessMove[] = [];
  const color = pos.turn;
  const enemy = oppositeColor(color);
  const b = pos.board;

  for (let sq = 0; sq < 64; sq++) {
    const piece = b[sq];
    if (!piece || piece.color !== color) continue;
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    if (piece.type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const promoRow = color === 'w' ? 0 : 7;

      const pushPromoOrNormal = (
        toSq: number,
        captured?: ChessPieceType,
        isEnPassant = false
      ) => {
        if (Math.floor(toSq / 8) === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n'] as const) {
            pseudo.push({
              from: sq,
              to: toSq,
              piece: 'p',
              captured,
              promotion: promo,
            });
          }
        } else {
          pseudo.push({
            from: sq,
            to: toSq,
            piece: 'p',
            captured,
            isEnPassant,
          });
        }
      };

      const r1 = r + dir;
      if (inBounds(r1, c) && !b[r1 * 8 + c]) {
        pushPromoOrNormal(r1 * 8 + c);
        const r2 = r + dir * 2;
        if (r === startRow && inBounds(r2, c) && !b[r2 * 8 + c]) {
          pseudo.push({ from: sq, to: r2 * 8 + c, piece: 'p' });
        }
      }

      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (!inBounds(r1, nc)) continue;
        const targetSq = r1 * 8 + nc;
        const targetPiece = b[targetSq];
        if (targetPiece && targetPiece.color === enemy) {
          pushPromoOrNormal(targetSq, targetPiece.type);
        } else if (pos.epSquare === targetSq) {
          pushPromoOrNormal(targetSq, 'p', true);
        }
      }
      continue;
    }

    if (piece.type === 'n') {
      const deltas = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of deltas) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = b[nr * 8 + nc];
        if (!target || target.color === enemy) {
          pseudo.push({
            from: sq,
            to: nr * 8 + nc,
            piece: 'n',
            captured: target?.type,
          });
        }
      }
      continue;
    }

    if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
      const dirs: [number, number][] = [];
      if (piece.type === 'b' || piece.type === 'q') {
        dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      }
      if (piece.type === 'r' || piece.type === 'q') {
        dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      }
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          const target = b[nr * 8 + nc];
          if (!target) {
            pseudo.push({ from: sq, to: nr * 8 + nc, piece: piece.type });
          } else {
            if (target.color === enemy) {
              pseudo.push({
                from: sq,
                to: nr * 8 + nc,
                piece: piece.type,
                captured: target.type,
              });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      continue;
    }

    if (piece.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const target = b[nr * 8 + nc];
          if (!target || target.color === enemy) {
            pseudo.push({
              from: sq,
              to: nr * 8 + nc,
              piece: 'k',
              captured: target?.type,
            });
          }
        }
      }

      const homeSq = color === 'w' ? 60 : 4;
      if (sq === homeSq && !isSquareAttacked(b, homeSq, enemy)) {
        const canK = color === 'w' ? pos.castling.wK : pos.castling.bK;
        const canQ = color === 'w' ? pos.castling.wQ : pos.castling.bQ;
        const rookK = b[homeSq + 3];
        const rookQ = b[homeSq - 4];

        if (
          canK &&
          rookK &&
          rookK.color === color &&
          rookK.type === 'r' &&
          !b[homeSq + 1] &&
          !b[homeSq + 2] &&
          !isSquareAttacked(b, homeSq + 1, enemy) &&
          !isSquareAttacked(b, homeSq + 2, enemy)
        ) {
          pseudo.push({
            from: homeSq,
            to: homeSq + 2,
            piece: 'k',
            isCastleKingside: true,
          });
        }

        if (
          canQ &&
          rookQ &&
          rookQ.color === color &&
          rookQ.type === 'r' &&
          !b[homeSq - 1] &&
          !b[homeSq - 2] &&
          !b[homeSq - 3] &&
          !isSquareAttacked(b, homeSq - 1, enemy) &&
          !isSquareAttacked(b, homeSq - 2, enemy)
        ) {
          pseudo.push({
            from: homeSq,
            to: homeSq - 2,
            piece: 'k',
            isCastleQueenside: true,
          });
        }
      }
    }
  }

  return pseudo.filter((mv) => {
    const after = applyMoveToPosition(pos, mv);
    return !isKingInCheck(after.board, color);
  });
}

export function isInsufficientMaterial(board: (ChessPiece | null)[]): boolean {
  const minors: { color: ChessColor; type: 'b' | 'n'; sqColor: number }[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (!p || p.type === 'k') continue;
    if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    minors.push({ color: p.color, type: p.type, sqColor: (r + c) % 2 });
  }
  if (minors.length <= 1) return true;
  if (
    minors.length === 2 &&
    minors[0].type === 'b' &&
    minors[1].type === 'b' &&
    minors[0].color !== minors[1].color &&
    minors[0].sqColor === minors[1].sqColor
  ) {
    return true;
  }
  return false;
}

const SAN_PIECE_LETTER: Record<ChessPieceType, string> = {
  p: '',
  n: 'N',
  b: 'B',
  r: 'R',
  q: 'Q',
  k: 'K',
};

function formatSan(
  move: LegalChessMove,
  allLegalMoves: LegalChessMove[],
  givesCheck: boolean,
  isCheckmate: boolean
): string {
  const suffix = isCheckmate ? '#' : givesCheck ? '+' : '';
  if (move.isCastleKingside) return `O-O${suffix}`;
  if (move.isCastleQueenside) return `O-O-O${suffix}`;

  const dest = squareToAlgebraic(move.to);
  const promoStr = move.promotion
    ? `=${SAN_PIECE_LETTER[move.promotion]}`
    : '';

  if (move.piece === 'p') {
    if (move.captured) {
      const fromFile = FILES[move.from % 8];
      return `${fromFile}x${dest}${promoStr}${suffix}`;
    }
    return `${dest}${promoStr}${suffix}`;
  }

  const siblings = allLegalMoves.filter(
    (m) =>
      m.from !== move.from &&
      m.to === move.to &&
      m.piece === move.piece
  );
  let disambig = '';
  if (siblings.length > 0) {
    const myCol = move.from % 8;
    const myRow = Math.floor(move.from / 8);
    const sameCol = siblings.some((s) => s.from % 8 === myCol);
    const sameRow = siblings.some((s) => Math.floor(s.from / 8) === myRow);
    if (!sameCol) {
      disambig = FILES[myCol];
    } else if (!sameRow) {
      disambig = String(8 - myRow);
    } else {
      disambig = squareToAlgebraic(move.from);
    }
  }

  const cap = move.captured ? 'x' : '';
  return `${SAN_PIECE_LETTER[move.piece]}${disambig}${cap}${dest}${promoStr}${suffix}`;
}

export function createInitialChessState(
  playerIds: string[],
  config: ChessConfig
): ChessLiveState {
  const p1 = playerIds[0] ?? '';
  const p2 = playerIds[1] ?? p1;
  let whitePlayerId = p1;
  let blackPlayerId = p2;

  if (config.colorAssignment === 'p2_white') {
    whitePlayerId = p2;
    blackPlayerId = p1;
  } else if (config.colorAssignment === 'random' && secureRandomInt(2) === 1) {
    whitePlayerId = p2;
    blackPlayerId = p1;
  }

  const initKey = getRepetitionKey(INITIAL_CHESS_FEN);
  return {
    fen: INITIAL_CHESS_FEN,
    whitePlayerId,
    blackPlayerId,
    turn: 'w',
    moves: [],
    positionCounts: { [initKey]: 1 },
    drawOfferBy: null,
    status: 'playing',
    winnerColor: null,
    endReason: null,
    lastMoveTimestamp: Date.now(),
  };
}

export function applyChessMove(
  prevState: ChessLiveState,
  from: number,
  to: number,
  promotion?: ChessPromotionPiece
): ChessLiveState | null {
  if (prevState.status !== 'playing') return null;

  const pos = parseFen(prevState.fen);
  const allLegal = generateLegalMoves(pos);
  const matching = allLegal.filter(
    (m) =>
      m.from === from &&
      m.to === to &&
      (!m.promotion || m.promotion === (promotion ?? 'q'))
  );
  const move = matching[0];
  if (!move) return null;

  const nextPos = applyMoveToPosition(pos, move);
  const nextFen = serializeFen(nextPos);
  const nextLegal = generateLegalMoves(nextPos);
  const oppInCheck = isKingInCheck(nextPos.board, nextPos.turn);
  const isCheckmate = nextLegal.length === 0 && oppInCheck;
  const isStalemate = nextLegal.length === 0 && !oppInCheck;

  const repKey = getRepetitionKey(nextFen);
  const nextCounts = {
    ...prevState.positionCounts,
    [repKey]: (prevState.positionCounts[repKey] ?? 0) + 1,
  };

  const san = formatSan(move, allLegal, oppInCheck, isCheckmate);
  const now = Date.now();
  const moveRec: ChessMoveRecord = {
    ply: prevState.moves.length + 1,
    color: pos.turn,
    from: move.from,
    to: move.to,
    piece: move.piece,
    ...(move.captured ? { captured: move.captured } : {}),
    ...(move.promotion ? { promotion: move.promotion } : {}),
    san,
    timestamp: now,
    ...(oppInCheck ? { isCheck: true } : {}),
    ...(isCheckmate ? { isCheckmate: true } : {}),
  };

  let status: 'playing' | 'finished' = 'playing';
  let winnerColor: ChessColor | 'draw' | null = null;
  let endReason: ChessEndReason | null = null;

  if (isCheckmate) {
    status = 'finished';
    winnerColor = pos.turn;
    endReason = 'checkmate';
  } else if (isStalemate) {
    status = 'finished';
    winnerColor = 'draw';
    endReason = 'stalemate';
  } else if (isInsufficientMaterial(nextPos.board)) {
    status = 'finished';
    winnerColor = 'draw';
    endReason = 'insufficient_material';
  } else if (nextPos.halfmoveClock >= 100) {
    status = 'finished';
    winnerColor = 'draw';
    endReason = 'fifty_move';
  } else if (nextCounts[repKey] >= 3) {
    status = 'finished';
    winnerColor = 'draw';
    endReason = 'threefold';
  }

  return {
    ...prevState,
    fen: nextFen,
    turn: nextPos.turn,
    moves: [...prevState.moves, moveRec],
    positionCounts: nextCounts,
    drawOfferBy: null,
    status,
    winnerColor,
    endReason,
    lastMoveTimestamp: now,
  };
}

export function applyChessResign(
  prevState: ChessLiveState,
  resigningColor: ChessColor
): ChessLiveState {
  if (prevState.status !== 'playing') return prevState;
  return {
    ...prevState,
    drawOfferBy: null,
    status: 'finished',
    winnerColor: oppositeColor(resigningColor),
    endReason: 'resign',
    lastMoveTimestamp: Date.now(),
  };
}

export function applyChessDrawOffer(
  prevState: ChessLiveState,
  offeringColor: ChessColor
): ChessLiveState {
  if (prevState.status !== 'playing') return prevState;
  return {
    ...prevState,
    drawOfferBy: offeringColor,
  };
}

export function applyChessDrawResponse(
  prevState: ChessLiveState,
  accept: boolean
): ChessLiveState {
  if (prevState.status !== 'playing' || !prevState.drawOfferBy) {
    return prevState;
  }
  if (!accept) {
    return { ...prevState, drawOfferBy: null };
  }
  return {
    ...prevState,
    drawOfferBy: null,
    status: 'finished',
    winnerColor: 'draw',
    endReason: 'draw_agreement',
    lastMoveTimestamp: Date.now(),
  };
}

export function computeCapturedAndMaterial(board: (ChessPiece | null)[]): {
  capturedByWhite: Exclude<ChessPieceType, 'k'>[];
  capturedByBlack: Exclude<ChessPieceType, 'k'>[];
  whiteAdvantage: number;
} {
  const onBoardW: Record<Exclude<ChessPieceType, 'k'>, number> = {
    q: 0, r: 0, b: 0, n: 0, p: 0,
  };
  const onBoardB: Record<Exclude<ChessPieceType, 'k'>, number> = {
    q: 0, r: 0, b: 0, n: 0, p: 0,
  };
  let matW = 0;
  let matB = 0;

  for (const p of board) {
    if (!p) continue;
    if (p.color === 'w') {
      matW += PIECE_VALUES[p.type];
      if (p.type !== 'k') onBoardW[p.type] += 1;
    } else {
      matB += PIECE_VALUES[p.type];
      if (p.type !== 'k') onBoardB[p.type] += 1;
    }
  }

  const order: Exclude<ChessPieceType, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: Exclude<ChessPieceType, 'k'>[] = [];
  const capturedByBlack: Exclude<ChessPieceType, 'k'>[] = [];

  for (const t of order) {
    const missingB = Math.max(0, START_PIECE_COUNTS[t] - onBoardB[t]);
    for (let i = 0; i < missingB; i++) capturedByWhite.push(t);
    const missingW = Math.max(0, START_PIECE_COUNTS[t] - onBoardW[t]);
    for (let i = 0; i < missingW; i++) capturedByBlack.push(t);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: matW - matB,
  };
}

export function formatChessEndReason(reason: ChessEndReason | null): string {
  switch (reason) {
    case 'checkmate':
      return 'Schachmatt';
    case 'stalemate':
      return 'Patt (Remis)';
    case 'resign':
      return 'Aufgabe';
    case 'draw_agreement':
      return 'Remis vereinbart';
    case 'fifty_move':
      return 'Remis (50-Züge-Regel)';
    case 'threefold':
      return 'Remis (Dreifache Stellungswiederholung)';
    case 'insufficient_material':
      return 'Remis (Ungenügendes Material)';
    case 'points_victory':
      return 'Punktesieg (FFA)';
    case 'last_king_standing':
      return 'Letzter König';
    default:
      return 'Beendet';
  }
}

export function buildChessFinalRound(
  state: ChessLiveState,
  nameOf: (pid: string) => string
): {
  scores: Record<string, number>;
  winnerIds: string[];
  data: ChessRoundData;
} {
  const wc = state.winnerColor ?? 'draw';
  const reason = state.endReason ?? 'draw_agreement';
  const totalMoves = Math.ceil(state.moves.length / 2);

  const scores: Record<string, number> = {
    [state.whitePlayerId]: wc === 'w' ? 1 : wc === 'draw' ? 0.5 : 0,
    [state.blackPlayerId]: wc === 'b' ? 1 : wc === 'draw' ? 0.5 : 0,
  };

  const winnerIds =
    wc === 'w'
      ? [state.whitePlayerId]
      : wc === 'b'
      ? [state.blackPlayerId]
      : [state.whitePlayerId, state.blackPlayerId];

  const reasonLbl = formatChessEndReason(reason);
  const summaryText =
    wc === 'draw'
      ? `${reasonLbl} nach ${totalMoves} Zügen`
      : `${nameOf(wc === 'w' ? state.whitePlayerId : state.blackPlayerId)} gewinnt durch ${reasonLbl} (${totalMoves} Züge)`;

  return {
    scores,
    winnerIds,
    data: {
      whitePlayerId: state.whitePlayerId,
      blackPlayerId: state.blackPlayerId,
      winnerColor: wc,
      endReason: reason,
      totalMoves,
      summaryText,
    },
  };
}

export function getChessActiveTurnPlayerId(match: Match): string | null {
  if (match.gameId !== 'chess' || match.status !== 'active') return null;
  const cfg = match.config as ChessConfig | undefined;
  if (cfg?.multiState && cfg.multiState.status === 'playing') {
    return cfg.multiState.playerByColor[cfg.multiState.turn] ?? null;
  }
  const live = cfg?.liveState;
  if (!live || live.status !== 'playing') return null;
  return live.turn === 'w' ? live.whitePlayerId : live.blackPlayerId;
}
