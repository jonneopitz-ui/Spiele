import { secureShuffle } from '../../core/cardEngine';
import type {
  ChessConfig,
  ChessPieceType,
  ChessPromotionPiece,
  ChessRoundData,
  MultiChessColor,
  MultiChessEnPassant,
  MultiChessLiveState,
  MultiChessMoveRecord,
  MultiChessPiece,
} from './types';

export interface MultiColorMeta {
  id: MultiChessColor;
  label: string;
  shortLabel: string;
  hex: string;
  bgTint: string;
}

export const MULTI_CHESS_COLOR_META: Record<MultiChessColor, MultiColorMeta> = {
  r: {
    id: 'r',
    label: 'Rot',
    shortLabel: 'Rot',
    hex: '#ef4444',
    bgTint: 'rgba(239, 68, 68, 0.24)',
  },
  u: {
    id: 'u',
    label: 'Blau',
    shortLabel: 'Blau',
    hex: '#3b82f6',
    bgTint: 'rgba(59, 130, 246, 0.24)',
  },
  y: {
    id: 'y',
    label: 'Gelb',
    shortLabel: 'Gelb',
    hex: '#eab308',
    bgTint: 'rgba(234, 179, 8, 0.24)',
  },
  g: {
    id: 'g',
    label: 'Grün',
    shortLabel: 'Grün',
    hex: '#22c55e',
    bgTint: 'rgba(34, 197, 94, 0.24)',
  },
};

/** Official Chess.com 4-Player FFA capture values */
export const MULTI_CAPTURE_POINTS: Record<ChessPieceType, number> = {
  p: 1,
  n: 3,
  b: 5,
  r: 5,
  q: 9,
  k: 20,
};

export interface MultiLegalMove {
  from: number;
  to: number;
  piece: ChessPieceType;
  captured?: MultiChessPiece;
  epCapturedSq?: number;
  castleRookFrom?: number;
  castleRookTo?: number;
  castleSide?: 'k' | 'q';
  promotion?: ChessPromotionPiece;
  doublePawnStepMidSq?: number;
}

// =========================================================================
// SHARED ALLIANCE / COLOR HELPERS
// =========================================================================
export function areMultiChessAllies(
  a: MultiChessColor,
  b: MultiChessColor,
  isTeams: boolean
): boolean {
  if (a === b) return true;
  if (!isTeams) return false;
  return (
    (a === 'r' && b === 'y') ||
    (a === 'y' && b === 'r') ||
    (a === 'u' && b === 'g') ||
    (a === 'g' && b === 'u')
  );
}

export function getMultiTeamColors(c: MultiChessColor): MultiChessColor[] {
  return c === 'r' || c === 'y' ? ['r', 'y'] : ['u', 'g'];
}

export function getMultiTeamLabel(c: MultiChessColor): string {
  return c === 'r' || c === 'y' ? 'Rot & Gelb' : 'Blau & Grün';
}

// =========================================================================
// 4-PLAYER 14x14 CROSS BOARD GEOMETRY (160 VALID SQUARES)
// =========================================================================
export function isValid4PSquare(r: number, c: number): boolean {
  if (r < 0 || r >= 14 || c < 0 || c >= 14) return false;
  if ((r < 3 || r > 10) && (c < 3 || c > 10)) return false;
  return true;
}

export function isValid4PSqId(sq: number): boolean {
  const r = Math.floor(sq / 14);
  const c = sq % 14;
  return isValid4PSquare(r, c);
}

export function is4PPromotionSquare(
  sq: number,
  color: MultiChessColor,
  isTeams: boolean
): boolean {
  const r = Math.floor(sq / 14);
  const c = sq % 14;
  // Chess.com official rules: 8th rank in FFA (row 6/7 / col 7/6), 11th rank in Teams!
  if (isTeams) {
    if (color === 'r') return r === 3;
    if (color === 'u') return c === 10;
    if (color === 'y') return r === 10;
    return c === 3;
  }
  if (color === 'r') return r === 6;
  if (color === 'u') return c === 7;
  if (color === 'y') return r === 7;
  return c === 6;
}

const FILES_14 = [
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n',
] as const;

export function multiSqToLabel(
  sq: number,
  boardKind: '3p_hex' | '4p_cross'
): string {
  if (boardKind === '4p_cross') {
    const r = Math.floor(sq / 14);
    const c = sq % 14;
    return `${FILES_14[c] ?? '?'}${14 - r}`;
  }
  const w = Math.floor(sq / 32);
  const r = Math.floor((sq % 32) / 8);
  const c = sq % 8;
  const wingPrefix = w === 0 ? 'R' : w === 1 ? 'B' : 'G';
  const files8 = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  return `${wingPrefix}:${files8[c]}${r + 1}`;
}

interface CastleSpec {
  kingSq: number;
  k?: {
    kingTo: number;
    rookFrom: number;
    rookTo: number;
    emptySqs: number[];
    safeSqs: number[];
  };
  q?: {
    kingTo: number;
    rookFrom: number;
    rookTo: number;
    emptySqs: number[];
    safeSqs: number[];
  };
}

const CASTLE_4P: Record<MultiChessColor, CastleSpec> = {
  r: {
    kingSq: 13 * 14 + 7,
    k: {
      kingTo: 13 * 14 + 9,
      rookFrom: 13 * 14 + 10,
      rookTo: 13 * 14 + 8,
      emptySqs: [13 * 14 + 8, 13 * 14 + 9],
      safeSqs: [13 * 14 + 7, 13 * 14 + 8, 13 * 14 + 9],
    },
    q: {
      kingTo: 13 * 14 + 5,
      rookFrom: 13 * 14 + 3,
      rookTo: 13 * 14 + 6,
      emptySqs: [13 * 14 + 4, 13 * 14 + 5, 13 * 14 + 6],
      safeSqs: [13 * 14 + 7, 13 * 14 + 6, 13 * 14 + 5],
    },
  },
  u: {
    kingSq: 6 * 14 + 0,
    k: {
      kingTo: 4 * 14 + 0,
      rookFrom: 3 * 14 + 0,
      rookTo: 5 * 14 + 0,
      emptySqs: [4 * 14 + 0, 5 * 14 + 0],
      safeSqs: [6 * 14 + 0, 5 * 14 + 0, 4 * 14 + 0],
    },
    q: {
      kingTo: 8 * 14 + 0,
      rookFrom: 10 * 14 + 0,
      rookTo: 7 * 14 + 0,
      emptySqs: [7 * 14 + 0, 8 * 14 + 0, 9 * 14 + 0],
      safeSqs: [6 * 14 + 0, 7 * 14 + 0, 8 * 14 + 0],
    },
  },
  y: {
    kingSq: 0 * 14 + 6,
    k: {
      kingTo: 0 * 14 + 4,
      rookFrom: 0 * 14 + 3,
      rookTo: 0 * 14 + 5,
      emptySqs: [0 * 14 + 4, 0 * 14 + 5],
      safeSqs: [0 * 14 + 6, 0 * 14 + 5, 0 * 14 + 4],
    },
    q: {
      kingTo: 0 * 14 + 8,
      rookFrom: 0 * 14 + 10,
      rookTo: 0 * 14 + 7,
      emptySqs: [0 * 14 + 7, 0 * 14 + 8, 0 * 14 + 9],
      safeSqs: [0 * 14 + 6, 0 * 14 + 7, 0 * 14 + 8],
    },
  },
  g: {
    kingSq: 7 * 14 + 13,
    k: {
      kingTo: 9 * 14 + 13,
      rookFrom: 10 * 14 + 13,
      rookTo: 8 * 14 + 13,
      emptySqs: [8 * 14 + 13, 9 * 14 + 13],
      safeSqs: [7 * 14 + 13, 8 * 14 + 13, 9 * 14 + 13],
    },
    q: {
      kingTo: 5 * 14 + 13,
      rookFrom: 3 * 14 + 13,
      rookTo: 6 * 14 + 13,
      emptySqs: [4 * 14 + 13, 5 * 14 + 13, 6 * 14 + 13],
      safeSqs: [7 * 14 + 13, 6 * 14 + 13, 5 * 14 + 13],
    },
  },
};

// =========================================================================
// 3-PLAYER 96-SQUARE HEXAGON-WING TOPOLOGY (VERIFIED REVERSIBLE & COLOR-EXACT!)
// =========================================================================
type OrthoDir3P = 'up' | 'down' | 'left' | 'right';
type DiagDir3P = 'ul' | 'ur' | 'dl' | 'dr';

export function colorToWing3P(c: MultiChessColor): number {
  return c === 'r' ? 0 : c === 'u' ? 1 : 2;
}

export function sq3P(w: number, r: number, c: number): number {
  return w * 32 + r * 8 + c;
}

export function unpack3P(sq: number): [number, number, number] {
  return [Math.floor(sq / 32), Math.floor((sq % 32) / 8), sq % 8];
}

function stepOrtho3P(
  sq: number,
  d: OrthoDir3P
): [number, OrthoDir3P] | null {
  const [w, r, c] = unpack3P(sq);
  if (d === 'down') return r > 0 ? [sq3P(w, r - 1, c), 'down'] : null;
  if (d === 'left') return c > 0 ? [sq3P(w, r, c - 1), 'left'] : null;
  if (d === 'right') return c < 7 ? [sq3P(w, r, c + 1), 'right'] : null;
  // d === 'up'
  if (r < 3) return [sq3P(w, r + 1, c), 'up'];
  const wNext = c < 4 ? (w + 1) % 3 : (w + 2) % 3;
  return [sq3P(wNext, 3, 7 - c), 'down'];
}

function stepDiag3P(sq: number, d: DiagDir3P): [number, DiagDir3P][] {
  const [w, r, c] = unpack3P(sq);
  if (d === 'dl') return r > 0 && c > 0 ? [[sq3P(w, r - 1, c - 1), 'dl']] : [];
  if (d === 'dr') return r > 0 && c < 7 ? [[sq3P(w, r - 1, c + 1), 'dr']] : [];
  if (d === 'ul') {
    if (r < 3) return c > 0 ? [[sq3P(w, r + 1, c - 1), 'ul']] : [];
    if (c === 0) return [];
    if (c <= 3) return [[sq3P((w + 1) % 3, 3, 8 - c), 'dr']];
    if (c === 4) {
      return [
        [sq3P((w + 1) % 3, 3, 4), 'dr'],
        [sq3P((w + 2) % 3, 3, 4), 'dr'],
      ];
    }
    return [[sq3P((w + 2) % 3, 3, 8 - c), 'dr']];
  }
  // d === 'ur'
  if (r < 3) return c < 7 ? [[sq3P(w, r + 1, c + 1), 'ur']] : [];
  if (c === 7) return [];
  if (c >= 4) return [[sq3P((w + 2) % 3, 3, 6 - c), 'dl']];
  if (c === 3) {
    return [
      [sq3P((w + 1) % 3, 3, 3), 'dl'],
      [sq3P((w + 2) % 3, 3, 3), 'dl'],
    ];
  }
  return [[sq3P((w + 1) % 3, 3, 6 - c), 'dl']];
}

// Precompute 3P knight targets once (all 96 squares, guaranteed 100% symmetric)
const KNIGHT_3P_TABLE: number[][] = (() => {
  const perp: Record<OrthoDir3P, [OrthoDir3P, OrthoDir3P]> = {
    up: ['left', 'right'],
    down: ['left', 'right'],
    left: ['up', 'down'],
    right: ['up', 'down'],
  };
  const dirs: OrthoDir3P[] = ['up', 'down', 'left', 'right'];
  const table: number[][] = [];

  for (let sq = 0; sq < 96; sq++) {
    const set = new Set<number>();
    for (const d1 of dirs) {
      const s1 = stepOrtho3P(sq, d1);
      if (!s1) continue;
      // Pattern A: 2 along d1, 1 perpendicular
      const s2 = stepOrtho3P(s1[0], s1[1]);
      if (s2) {
        for (const d2 of perp[s2[1]]) {
          const s3 = stepOrtho3P(s2[0], d2);
          if (s3) set.add(s3[0]);
        }
      }
      // Pattern B: 1 along d1, 2 perpendicular
      for (const d2 of perp[s1[1]]) {
        const p2 = stepOrtho3P(s1[0], d2);
        if (!p2) continue;
        const p3 = stepOrtho3P(p2[0], p2[1]);
        if (p3) set.add(p3[0]);
      }
    }
    table.push(Array.from(set));
  }
  return table;
})();

function getCastle3PSpec(color: MultiChessColor): CastleSpec {
  const w = colorToWing3P(color);
  return {
    kingSq: sq3P(w, 0, 4),
    k: {
      kingTo: sq3P(w, 0, 6),
      rookFrom: sq3P(w, 0, 7),
      rookTo: sq3P(w, 0, 5),
      emptySqs: [sq3P(w, 0, 5), sq3P(w, 0, 6)],
      safeSqs: [sq3P(w, 0, 4), sq3P(w, 0, 5), sq3P(w, 0, 6)],
    },
    q: {
      kingTo: sq3P(w, 0, 2),
      rookFrom: sq3P(w, 0, 0),
      rookTo: sq3P(w, 0, 3),
      emptySqs: [sq3P(w, 0, 1), sq3P(w, 0, 2), sq3P(w, 0, 3)],
      safeSqs: [sq3P(w, 0, 4), sq3P(w, 0, 3), sq3P(w, 0, 2)],
    },
  };
}

/**
 * Exact 2D polygon vertices & center point for each of the 96 squares on the 3P Hexagon board.
 * Used directly by the interactive SVG board renderer!
 */
export interface Hex3PSquareGeom {
  sq: number;
  w: number;
  r: number;
  c: number;
  isLight: boolean;
  points: string;
  cx: number;
  cy: number;
}

export const HEX_3P_SQUARES_GEOM: readonly Hex3PSquareGeom[] = (() => {
  const R = 100;
  const pt = (deg: number): [number, number] => {
    const rad = (deg * Math.PI) / 180;
    return [Math.cos(rad) * R, Math.sin(rad) * R];
  };
  const mid = (a: [number, number], b: [number, number]): [number, number] => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];
  const bilerp = (
    p00: [number, number],
    p10: [number, number],
    p01: [number, number],
    p11: [number, number],
    u: number,
    v: number
  ): [number, number] => [
    (1 - u) * (1 - v) * p00[0] +
      u * (1 - v) * p10[0] +
      (1 - u) * v * p01[0] +
      u * v * p11[0],
    (1 - u) * (1 - v) * p00[1] +
      u * (1 - v) * p10[1] +
      (1 - u) * v * p01[1] +
      u * v * p11[1],
  ];

  const V = [pt(120), pt(180), pt(240), pt(300), pt(0), pt(60)];
  const O: [number, number] = [0, 0];
  const wings: [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ][] = [
    [V[0], V[5], mid(V[0], V[1]), mid(V[5], V[4])], // Red (bottom)
    [V[2], V[1], mid(V[2], V[3]), mid(V[1], V[0])], // Blue (top-left)
    [V[4], V[3], mid(V[4], V[5]), mid(V[3], V[2])], // Green (top-right)
  ];

  const result: Hex3PSquareGeom[] = [];
  for (let w = 0; w < 3; w++) {
    const [lc, rc, lsm, rsm] = wings[w];
    const mb = mid(lc, rc);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        const p00 = c < 4 ? lc : mb;
        const p10 = c < 4 ? mb : rc;
        const p01 = c < 4 ? lsm : O;
        const p11 = c < 4 ? O : rsm;
        const u0 = (c < 4 ? c : c - 4) / 4;
        const u1 = u0 + 0.25;
        const v0 = r / 4;
        const v1 = v0 + 0.25;

        const q0 = bilerp(p00, p10, p01, p11, u0, v0);
        const q1 = bilerp(p00, p10, p01, p11, u1, v0);
        const q2 = bilerp(p00, p10, p01, p11, u1, v1);
        const q3 = bilerp(p00, p10, p01, p11, u0, v1);

        const cx = (q0[0] + q1[0] + q2[0] + q3[0]) / 4;
        const cy = (q0[1] + q1[1] + q2[1] + q3[1]) / 4;

        result.push({
          sq: sq3P(w, r, c),
          w,
          r,
          c,
          isLight: (r + c) % 2 === 1,
          points: `${q0[0].toFixed(2)},${q0[1].toFixed(2)} ${q1[0].toFixed(
            2
          )},${q1[1].toFixed(2)} ${q2[0].toFixed(2)},${q2[1].toFixed(
            2
          )} ${q3[0].toFixed(2)},${q3[1].toFixed(2)}`,
          cx,
          cy,
        });
      }
    }
  }
  return result;
})();

// =========================================================================
// INITIALIZATION (3P & 4P)
// =========================================================================
export function createInitialMultiChessState(
  playerIds: string[],
  config: ChessConfig
): MultiChessLiveState {
  const is3P = playerIds.length === 3 || config.variant === 'ffa3p';
  const boardKind: '3p_hex' | '4p_cross' = is3P ? '3p_hex' : '4p_cross';
  const isTeams = !is3P && config.variant === 'teams4p';
  const winRule = config.multiWinRule ?? 'points';
  const colorOrder: MultiChessColor[] = is3P
    ? ['r', 'u', 'g']
    : ['r', 'u', 'y', 'g'];

  const orderedPlayers =
    config.colorAssignment === 'random'
      ? secureShuffle(playerIds)
      : [...playerIds];

  const playerByColor: Partial<Record<MultiChessColor, string>> = {};
  const points: Partial<Record<MultiChessColor, number>> = {};
  const castling: Partial<Record<MultiChessColor, { k: boolean; q: boolean }>> =
    {};

  colorOrder.forEach((col, i) => {
    playerByColor[col] = orderedPlayers[i] ?? orderedPlayers[0] ?? '';
    points[col] = 0;
    castling[col] = { k: true, q: true };
  });

  const pieces: Record<string, MultiChessPiece> = {};

  if (boardKind === '4p_cross') {
    const backRowRQK: ChessPieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    const backRowRKQ: ChessPieceType[] = ['r', 'n', 'b', 'k', 'q', 'b', 'n', 'r'];

    // Red (South, row 13, cols 3..10): Q at (13,6) Light, K at (13,7) Dark
    for (let i = 0; i < 8; i++) {
      pieces[String(13 * 14 + (3 + i))] = { color: 'r', type: backRowRQK[i] };
      pieces[String(12 * 14 + (3 + i))] = { color: 'r', type: 'p' };
    }
    // Blue (West, col 0, rows 3..10): K at (6,0) Dark, Q at (7,0) Light
    for (let i = 0; i < 8; i++) {
      pieces[String((3 + i) * 14 + 0)] = { color: 'u', type: backRowRKQ[i] };
      pieces[String((3 + i) * 14 + 1)] = { color: 'u', type: 'p' };
    }
    // Yellow (North, row 0, cols 3..10): K at (0,6) Dark, Q at (0,7) Light
    for (let i = 0; i < 8; i++) {
      pieces[String(0 * 14 + (3 + i))] = { color: 'y', type: backRowRKQ[i] };
      pieces[String(1 * 14 + (3 + i))] = { color: 'y', type: 'p' };
    }
    // Green (East, col 13, rows 3..10): Q at (6,13) Light, K at (7,13) Dark
    for (let i = 0; i < 8; i++) {
      pieces[String((3 + i) * 14 + 13)] = { color: 'g', type: backRowRQK[i] };
      pieces[String((3 + i) * 14 + 12)] = { color: 'g', type: 'p' };
    }
  } else {
    // 3-Player 96-Square Hexagon: All 3 wings start symmetrically with Q at c=3 (Light), K at c=4 (Dark)!
    const backRow: ChessPieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    for (let w = 0; w < 3; w++) {
      const col = colorOrder[w];
      for (let c = 0; c < 8; c++) {
        pieces[String(sq3P(w, 0, c))] = { color: col, type: backRow[c] };
        pieces[String(sq3P(w, 1, c))] = { color: col, type: 'p' };
      }
    }
  }

  return {
    boardKind,
    isTeams,
    winRule,
    colorOrder,
    playerByColor,
    pieces,
    castling,
    enPassantTargets: [],
    turn: 'r',
    aliveColors: [...colorOrder],
    eliminatedColors: [],
    points,
    moves: [],
    lastEventText: is3P
      ? '3-Personen-Schach gestartet – Rot eröffnet!'
      : isTeams
      ? '4-Personen-Team-Schach (Rot & Gelb vs. Blau & Grün) – Rot eröffnet!'
      : '4-Personen-Schach gestartet – Rot eröffnet!',
    status: 'playing',
    winnerColors: [],
    endReason: null,
    lastMoveTimestamp: Date.now(),
  };
}

// =========================================================================
// ATTACK DETECTION & LEGAL MOVE GENERATION (4P & 3P)
// =========================================================================
function findMultiKingSq(
  pieces: Record<string, MultiChessPiece>,
  color: MultiChessColor
): number {
  for (const [k, p] of Object.entries(pieces)) {
    if (p.color === color && p.type === 'k' && !p.dead) {
      return Number(k);
    }
  }
  return -1;
}

/**
 * Generates raw attack squares of a single active piece at `sq` (used for check & castling safety).
 */
function getPieceAttackSquares(
  pieces: Record<string, MultiChessPiece>,
  sq: number,
  piece: MultiChessPiece,
  boardKind: '3p_hex' | '4p_cross'
): number[] {
  if (piece.dead) return [];
  const res: number[] = [];

  if (boardKind === '4p_cross') {
    const r = Math.floor(sq / 14);
    const c = sq % 14;

    if (piece.type === 'p') {
      const capDirs: [number, number][] =
        piece.color === 'r'
          ? [[-1, -1], [-1, 1]]
          : piece.color === 'u'
          ? [[-1, 1], [1, 1]]
          : piece.color === 'y'
          ? [[1, -1], [1, 1]]
          : [[-1, -1], [1, -1]];
      for (const [dr, dc] of capDirs) {
        if (isValid4PSquare(r + dr, c + dc)) {
          res.push((r + dr) * 14 + (c + dc));
        }
      }
      return res;
    }

    if (piece.type === 'n') {
      const deltas = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of deltas) {
        if (isValid4PSquare(r + dr, c + dc)) {
          res.push((r + dr) * 14 + (c + dc));
        }
      }
      return res;
    }

    if (piece.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (isValid4PSquare(r + dr, c + dc)) {
            res.push((r + dr) * 14 + (c + dc));
          }
        }
      }
      return res;
    }

    const dirs: [number, number][] = [];
    if (piece.type === 'r' || piece.type === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    if (piece.type === 'b' || piece.type === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (isValid4PSquare(nr, nc)) {
        const nsq = nr * 14 + nc;
        res.push(nsq);
        if (pieces[String(nsq)]) break;
        nr += dr;
        nc += dc;
      }
    }
    return res;
  }

  // ---- 3P HEXAGON BOARD ----
  const [w] = unpack3P(sq);

  if (piece.type === 'p') {
    const homeW = colorToWing3P(piece.color);
    const dirs: DiagDir3P[] = w === homeW ? ['ul', 'ur'] : ['dl', 'dr'];
    for (const d of dirs) {
      for (const [nsq] of stepDiag3P(sq, d)) {
        res.push(nsq);
      }
    }
    return res;
  }

  if (piece.type === 'n') {
    return KNIGHT_3P_TABLE[sq] ?? [];
  }

  if (piece.type === 'k') {
    const set = new Set<number>();
    for (const d of ['up', 'down', 'left', 'right'] as const) {
      const s = stepOrtho3P(sq, d);
      if (s) set.add(s[0]);
    }
    for (const d of ['ul', 'ur', 'dl', 'dr'] as const) {
      for (const [nsq] of stepDiag3P(sq, d)) {
        set.add(nsq);
      }
    }
    return Array.from(set);
  }

  if (piece.type === 'r' || piece.type === 'q') {
    for (const d of ['up', 'down', 'left', 'right'] as const) {
      let cur = stepOrtho3P(sq, d);
      let guard = 0;
      while (cur && guard++ < 12) {
        const [nsq, nd] = cur;
        res.push(nsq);
        if (pieces[String(nsq)]) break;
        cur = stepOrtho3P(nsq, nd);
      }
    }
  }

  if (piece.type === 'b' || piece.type === 'q') {
    // Queue handles diagonal branching cleanly across the 6-square center rosette!
    const queue: [number, DiagDir3P][] = [];
    for (const d of ['ul', 'ur', 'dl', 'dr'] as const) {
      for (const next of stepDiag3P(sq, d)) {
        queue.push(next);
      }
    }
    const visited = new Set<string>();
    while (queue.length > 0) {
      const [nsq, nd] = queue.shift()!;
      const key = `${nsq}:${nd}`;
      if (visited.has(key)) continue;
      visited.add(key);
      res.push(nsq);
      if (pieces[String(nsq)]) continue;
      for (const next of stepDiag3P(nsq, nd)) {
        queue.push(next);
      }
    }
  }

  return res;
}

/**
 * Returns all hostile active colors currently attacking `targetSq`.
 */
export function getHostileAttackersOfSquare(
  pieces: Record<string, MultiChessPiece>,
  targetSq: number,
  defenderColor: MultiChessColor,
  boardKind: '3p_hex' | '4p_cross',
  isTeams: boolean
): MultiChessColor[] {
  const attackers = new Set<MultiChessColor>();
  for (const [k, p] of Object.entries(pieces)) {
    if (p.dead) continue;
    if (areMultiChessAllies(p.color, defenderColor, isTeams)) continue;
    const sq = Number(k);
    const attacks = getPieceAttackSquares(pieces, sq, p, boardKind);
    if (attacks.includes(targetSq)) {
      attackers.add(p.color);
    }
  }
  return Array.from(attackers);
}

export function isMultiKingInCheck(
  pieces: Record<string, MultiChessPiece>,
  color: MultiChessColor,
  boardKind: '3p_hex' | '4p_cross',
  isTeams: boolean
): boolean {
  const kSq = findMultiKingSq(pieces, color);
  if (kSq < 0) return false;
  return (
    getHostileAttackersOfSquare(pieces, kSq, color, boardKind, isTeams).length >
    0
  );
}

function applyMoveToPieces(
  pieces: Record<string, MultiChessPiece>,
  move: MultiLegalMove,
  movingColor: MultiChessColor
): Record<string, MultiChessPiece> {
  const next: Record<string, MultiChessPiece> = { ...pieces };
  const moving = next[String(move.from)];
  delete next[String(move.from)];

  if (move.epCapturedSq !== undefined) {
    delete next[String(move.epCapturedSq)];
  }
  if (move.castleRookFrom !== undefined && move.castleRookTo !== undefined) {
    const rook = next[String(move.castleRookFrom)];
    delete next[String(move.castleRookFrom)];
    if (rook) next[String(move.castleRookTo)] = rook;
  }

  next[String(move.to)] = {
    color: movingColor,
    type: move.promotion ?? moving?.type ?? move.piece,
    ...(move.promotion ? { promotedFromPawn: true } : moving?.promotedFromPawn ? { promotedFromPawn: true } : {}),
  };
  return next;
}

/**
 * Generates ALL strictly legal moves for `color` in `state`!
 */
export function generateMultiLegalMoves(
  state: MultiChessLiveState,
  color: MultiChessColor
): MultiLegalMove[] {
  if (!state.aliveColors.includes(color)) return [];
  const pseudo: MultiLegalMove[] = [];
  const { pieces, boardKind, isTeams } = state;

  const canLandOn = (targetSq: number): boolean => {
    const occ = pieces[String(targetSq)];
    if (!occ) return true;
    if (occ.dead) return true; // Dead pieces can always be captured (0 pts)
    return !areMultiChessAllies(color, occ.color, isTeams);
  };

  const pushPawnMove = (
    from: number,
    to: number,
    isPromo: boolean,
    captured?: MultiChessPiece,
    epCapturedSq?: number,
    doublePawnStepMidSq?: number
  ) => {
    if (isPromo) {
      for (const promo of ['q', 'r', 'b', 'n'] as const) {
        pseudo.push({
          from,
          to,
          piece: 'p',
          captured,
          epCapturedSq,
          promotion: promo,
        });
      }
    } else {
      pseudo.push({
        from,
        to,
        piece: 'p',
        captured,
        epCapturedSq,
        doublePawnStepMidSq,
      });
    }
  };

  for (const [k, piece] of Object.entries(pieces)) {
    if (piece.color !== color || piece.dead) continue;
    const sq = Number(k);

    if (piece.type === 'p') {
      if (boardKind === '4p_cross') {
        const r = Math.floor(sq / 14);
        const c = sq % 14;
        const [fdr, fdc]: [number, number] =
          color === 'r'
            ? [-1, 0]
            : color === 'u'
            ? [0, 1]
            : color === 'y'
            ? [1, 0]
            : [0, -1];
        const isStartRank =
          (color === 'r' && r === 12) ||
          (color === 'u' && c === 1) ||
          (color === 'y' && r === 1) ||
          (color === 'g' && c === 12);

        // 1 step forward
        const r1 = r + fdr;
        const c1 = c + fdc;
        if (isValid4PSquare(r1, c1)) {
          const sq1 = r1 * 14 + c1;
          if (!pieces[String(sq1)]) {
            pushPawnMove(
              sq,
              sq1,
              is4PPromotionSquare(sq1, color, isTeams)
            );
            // 2 steps forward from starting rank
            if (isStartRank) {
              const r2 = r + fdr * 2;
              const c2 = c + fdc * 2;
              if (isValid4PSquare(r2, c2)) {
                const sq2 = r2 * 14 + c2;
                if (!pieces[String(sq2)]) {
                  pushPawnMove(sq, sq2, false, undefined, undefined, sq1);
                }
              }
            }
          }
        }

        // Captures & En Passant
        const capOffsets: [number, number][] =
          color === 'r'
            ? [[-1, -1], [-1, 1]]
            : color === 'u'
            ? [[-1, 1], [1, 1]]
            : color === 'y'
            ? [[1, -1], [1, 1]]
            : [[-1, -1], [1, -1]];
        for (const [dr, dc] of capOffsets) {
          const tr = r + dr;
          const tc = c + dc;
          if (!isValid4PSquare(tr, tc)) continue;
          const tsq = tr * 14 + tc;
          const occ = pieces[String(tsq)];
          if (occ && (occ.dead || !areMultiChessAllies(color, occ.color, isTeams))) {
            pushPawnMove(sq, tsq, is4PPromotionSquare(tsq, color, isTeams), occ);
          } else if (!occ) {
            const ep = state.enPassantTargets.find(
              (e) =>
                e.targetSq === tsq &&
                !areMultiChessAllies(color, e.owner, isTeams)
            );
            if (ep) {
              const epVictim = pieces[String(ep.pawnSq)];
              if (epVictim) {
                pushPawnMove(
                  sq,
                  tsq,
                  is4PPromotionSquare(tsq, color, isTeams),
                  epVictim,
                  ep.pawnSq
                );
              }
            }
          }
        }
      } else {
        // 3P Hexagon pawn movement
        const [w, r] = unpack3P(sq);
        const homeW = colorToWing3P(color);
        const fwdDir: OrthoDir3P = w === homeW ? 'up' : 'down';
        const step1 = stepOrtho3P(sq, fwdDir);
        if (step1 && !pieces[String(step1[0])]) {
          const [w1, r1] = unpack3P(step1[0]);
          const isPromo1 = w1 !== homeW && r1 === 0;
          pushPawnMove(sq, step1[0], isPromo1);

          // 2-step from own starting rank (w === homeW && r === 1)
          if (w === homeW && r === 1) {
            const step2 = stepOrtho3P(step1[0], step1[1]);
            if (step2 && !pieces[String(step2[0])]) {
              pushPawnMove(sq, step2[0], false, undefined, undefined, step1[0]);
            }
          }
        }

        // Captures & En Passant
        const capDirs: DiagDir3P[] = w === homeW ? ['ul', 'ur'] : ['dl', 'dr'];
        const seenCap = new Set<number>();
        for (const d of capDirs) {
          for (const [tsq] of stepDiag3P(sq, d)) {
            if (seenCap.has(tsq)) continue;
            seenCap.add(tsq);
            const [tw, tr] = unpack3P(tsq);
            const isPromo = tw !== homeW && tr === 0;
            const occ = pieces[String(tsq)];
            if (occ && (occ.dead || occ.color !== color)) {
              pushPawnMove(sq, tsq, isPromo, occ);
            } else if (!occ) {
              const ep = state.enPassantTargets.find(
                (e) => e.targetSq === tsq && e.owner !== color
              );
              if (ep) {
                const epVictim = pieces[String(ep.pawnSq)];
                if (epVictim) {
                  pushPawnMove(sq, tsq, isPromo, epVictim, ep.pawnSq);
                }
              }
            }
          }
        }
      }
      continue;
    }

    // Non-pawn pieces (N, B, R, Q, K): reuse exact attack geometry!
    const targets = getPieceAttackSquares(pieces, sq, piece, boardKind);
    const uniqueTargets = Array.from(new Set(targets));
    for (const tsq of uniqueTargets) {
      if (!canLandOn(tsq)) continue;
      pseudo.push({
        from: sq,
        to: tsq,
        piece: piece.type,
        captured: pieces[String(tsq)],
      });
    }

    // Castling for King
    if (piece.type === 'k') {
      const rights = state.castling[color];
      const spec =
        boardKind === '4p_cross' ? CASTLE_4P[color] : getCastle3PSpec(color);

      if (rights && sq === spec.kingSq) {
        for (const side of ['k', 'q'] as const) {
          if (!rights[side]) continue;
          const info = spec[side];
          if (!info) continue;
          const rook = pieces[String(info.rookFrom)];
          if (
            !rook ||
            rook.dead ||
            rook.color !== color ||
            rook.type !== 'r'
          ) {
            continue;
          }
          if (info.emptySqs.some((es) => Boolean(pieces[String(es)]))) {
            continue;
          }
          const unsafe = info.safeSqs.some(
            (ss) =>
              getHostileAttackersOfSquare(
                pieces,
                ss,
                color,
                boardKind,
                isTeams
              ).length > 0
          );
          if (unsafe) continue;

          pseudo.push({
            from: sq,
            to: info.kingTo,
            piece: 'k',
            castleRookFrom: info.rookFrom,
            castleRookTo: info.rookTo,
            castleSide: side,
          });
        }
      }
    }
  }

  // Filter out any move leaving own king in check
  return pseudo.filter((mv) => {
    const nextPieces = applyMoveToPieces(pieces, mv, color);
    return !isMultiKingInCheck(nextPieces, color, boardKind, isTeams);
  });
}

// =========================================================================
// STATE TRANSITIONS: APPLY MOVE, ELIMINATION, CHECKMATE/STALEMATE & RESIGN
// =========================================================================
function markColorDead(
  pieces: Record<string, MultiChessPiece>,
  deadColor: MultiChessColor
): Record<string, MultiChessPiece> {
  const next: Record<string, MultiChessPiece> = {};
  for (const [k, p] of Object.entries(pieces)) {
    next[k] = p.color === deadColor ? { ...p, dead: true } : p;
  }
  return next;
}

function finalizeMultiGameIfOver(state: MultiChessLiveState): boolean {
  if (state.status === 'finished') return true;

  if (state.isTeams) {
    // If either team lost a king, opposing team wins!
    const ryAlive =
      state.aliveColors.includes('r') && state.aliveColors.includes('y');
    const ugAlive =
      state.aliveColors.includes('u') && state.aliveColors.includes('g');
    if (!ryAlive || !ugAlive) {
      state.status = 'finished';
      state.winnerColors = ryAlive ? ['r', 'y'] : ['u', 'g'];
      state.endReason = state.endReason ?? 'checkmate';
      return true;
    }
    return false;
  }

  // FFA (3P or 4P): finishes when <= 1 active color remains
  if (state.aliveColors.length <= 1) {
    state.status = 'finished';
    if (state.winRule === 'points') {
      const maxPts = Math.max(
        ...state.colorOrder.map((c) => state.points[c] ?? 0)
      );
      const top = state.colorOrder.filter(
        (c) => (state.points[c] ?? 0) === maxPts
      );
      state.winnerColors = top;
      state.isDraw = top.length > 1;
      state.endReason = 'points_victory';
    } else {
      state.winnerColors =
        state.aliveColors.length === 1 ? [state.aliveColors[0]] : [];
      state.endReason = 'last_king_standing';
    }
    return true;
  }
  return false;
}

/**
 * Advances to the next alive color and resolves any immediate Checkmate or Stalemate
 * on arrival (official Chess.com 4PC turn-arrival rule!).
 */
function advanceAndCheckEliminations(
  state: MultiChessLiveState,
  lastMover: MultiChessColor,
  nameOf: (pid: string) => string
): void {
  const n = state.colorOrder.length;
  let guard = 0;

  while (state.status === 'playing' && guard++ < n + 1) {
    if (finalizeMultiGameIfOver(state)) return;

    const curIdx = state.colorOrder.indexOf(state.turn);
    let nextColor: MultiChessColor | null = null;
    for (let step = 1; step <= n; step++) {
      const cand = state.colorOrder[(curIdx + step) % n];
      if (state.aliveColors.includes(cand)) {
        nextColor = cand;
        break;
      }
    }
    if (!nextColor) {
      finalizeMultiGameIfOver(state);
      return;
    }

    state.turn = nextColor;
    // Clear en passant vulnerability for pawns belonging to `nextColor` (survived 1 full round!)
    state.enPassantTargets = state.enPassantTargets.filter(
      (ep) => ep.owner !== nextColor
    );

    const legal = generateMultiLegalMoves(state, nextColor);
    if (legal.length > 0) {
      return; // Next player has legal moves -> ready for their turn!
    }

    // 0 legal moves -> Checkmate or Stalemate!
    const kSq = findMultiKingSq(state.pieces, nextColor);
    const attackers =
      kSq >= 0
        ? getHostileAttackersOfSquare(
            state.pieces,
            kSq,
            nextColor,
            state.boardKind,
            state.isTeams
          )
        : [];
    const victimName = nameOf(state.playerByColor[nextColor] ?? '');

    if (attackers.length > 0) {
      // CHECKMATE!
      const creditColor = attackers.includes(lastMover)
        ? lastMover
        : attackers[0];
      const creditName = nameOf(state.playerByColor[creditColor] ?? '');

      if (state.isTeams) {
        state.aliveColors = state.aliveColors.filter((c) => c !== nextColor);
        state.eliminatedColors = [...state.eliminatedColors, nextColor];
        state.pieces = markColorDead(state.pieces, nextColor);
        state.status = 'finished';
        state.winnerColors = getMultiTeamColors(creditColor);
        state.endReason = 'checkmate';
        state.lastEventText = `♛ Schachmatt an ${victimName}! Team ${getMultiTeamLabel(
          creditColor
        )} gewinnt!`;
        return;
      }

      // FFA Checkmate -> +20 pts to attacker, victim's pieces turn grey/dead!
      state.points[creditColor] = (state.points[creditColor] ?? 0) + 20;
      state.aliveColors = state.aliveColors.filter((c) => c !== nextColor);
      state.eliminatedColors = [...state.eliminatedColors, nextColor];
      state.pieces = markColorDead(state.pieces, nextColor);
      state.lastEventText = `♛ Schachmatt! ${creditName} setzt ${victimName} matt (+20 Pkt.)!`;
      finalizeMultiGameIfOver(state);
      continue;
    }

    // STALEMATE!
    if (state.isTeams) {
      state.status = 'finished';
      state.winnerColors = [...state.colorOrder];
      state.isDraw = true;
      state.endReason = 'stalemate';
      state.lastEventText = `🤝 Patt bei ${victimName} – Partie endet Remis!`;
      return;
    }

    // FFA Stalemate -> +20 pts to stalemated player (official Chess.com rule!), army turns grey/dead
    state.points[nextColor] = (state.points[nextColor] ?? 0) + 20;
    state.aliveColors = state.aliveColors.filter((c) => c !== nextColor);
    state.eliminatedColors = [...state.eliminatedColors, nextColor];
    state.pieces = markColorDead(state.pieces, nextColor);
    state.lastEventText = `🤝 Patt bei ${victimName} (+20 Pkt. & ausgeschieden)!`;
    finalizeMultiGameIfOver(state);
  }
}

const PIECE_LETTER_DE: Record<ChessPieceType, string> = {
  p: '',
  n: 'S',
  b: 'L',
  r: 'T',
  q: 'D',
  k: 'K',
};

export function applyMultiChessMove(
  prevState: MultiChessLiveState,
  from: number,
  to: number,
  nameOf: (pid: string) => string,
  promotion?: ChessPromotionPiece
): MultiChessLiveState | null {
  if (prevState.status !== 'playing') return null;

  const movingColor = prevState.turn;
  const legal = generateMultiLegalMoves(prevState, movingColor);
  const move = legal.find(
    (m) =>
      m.from === from &&
      m.to === to &&
      (!m.promotion || m.promotion === (promotion ?? 'q'))
  );
  if (!move) return null;

  const nextPieces = applyMoveToPieces(prevState.pieces, move, movingColor);

  // Update castling rights when kings or corner rooks move or are captured
  const nextCastling: MultiChessLiveState['castling'] = {};
  for (const col of prevState.colorOrder) {
    const r = prevState.castling[col] ?? { k: false, q: false };
    const spec =
      prevState.boardKind === '4p_cross'
        ? CASTLE_4P[col]
        : getCastle3PSpec(col);
    let kOk = r.k;
    let qOk = r.q;
    if (from === spec.kingSq || to === spec.kingSq) {
      kOk = false;
      qOk = false;
    }
    if (spec.k && (from === spec.k.rookFrom || to === spec.k.rookFrom)) {
      kOk = false;
    }
    if (spec.q && (from === spec.q.rookFrom || to === spec.q.rookFrom)) {
      qOk = false;
    }
    nextCastling[col] = { k: kOk, q: qOk };
  }

  // Compute Chess.com FFA capture points (0 if dead piece; 1 if promoted queen!)
  let ptsGained = 0;
  if (!prevState.isTeams && move.captured && !move.captured.dead) {
    ptsGained =
      move.captured.promotedFromPawn && move.captured.type === 'q'
        ? 1
        : MULTI_CAPTURE_POINTS[move.captured.type];
  }

  const nextPoints: MultiChessLiveState['points'] = { ...prevState.points };
  if (ptsGained > 0) {
    nextPoints[movingColor] = (nextPoints[movingColor] ?? 0) + ptsGained;
  }

  const nextEp: MultiChessEnPassant[] = [...prevState.enPassantTargets];
  if (move.doublePawnStepMidSq !== undefined) {
    nextEp.push({
      targetSq: move.doublePawnStepMidSq,
      pawnSq: move.to,
      owner: movingColor,
    });
  }

  const toLbl = multiSqToLabel(move.to, prevState.boardKind);
  const notation = move.castleSide
    ? move.castleSide === 'k'
      ? 'O-O'
      : 'O-O-O'
    : `${PIECE_LETTER_DE[move.piece]}${move.captured ? '×' : ''}${toLbl}${
        move.promotion ? `=${PIECE_LETTER_DE[move.promotion]}` : ''
      }`;

  const now = Date.now();
  const rec: MultiChessMoveRecord = {
    ply: prevState.moves.length + 1,
    color: movingColor,
    from: move.from,
    to: move.to,
    piece: move.piece,
    ...(move.captured
      ? { captured: move.captured.type, capturedColor: move.captured.color }
      : {}),
    ...(move.promotion ? { promotion: move.promotion } : {}),
    pointsAwarded: ptsGained,
    notation,
    timestamp: now,
  };

  const moverName = nameOf(prevState.playerByColor[movingColor] ?? '');
  const state: MultiChessLiveState = {
    ...prevState,
    pieces: nextPieces,
    castling: nextCastling,
    enPassantTargets: nextEp,
    aliveColors: [...prevState.aliveColors],
    eliminatedColors: [...prevState.eliminatedColors],
    points: nextPoints,
    moves: [...prevState.moves, rec],
    winnerColors: [...prevState.winnerColors],
    lastEventText: `${moverName} (${
      MULTI_CHESS_COLOR_META[movingColor].shortLabel
    }) zieht ${notation}${ptsGained > 0 ? ` (+${ptsGained})` : ''}.`,
    lastMoveTimestamp: now,
  };

  advanceAndCheckEliminations(state, movingColor, nameOf);
  return state;
}

export function applyMultiChessResign(
  prevState: MultiChessLiveState,
  resigningColor: MultiChessColor,
  nameOf: (pid: string) => string
): MultiChessLiveState {
  if (
    prevState.status !== 'playing' ||
    !prevState.aliveColors.includes(resigningColor)
  ) {
    return prevState;
  }

  const resignName = nameOf(prevState.playerByColor[resigningColor] ?? '');
  const state: MultiChessLiveState = {
    ...prevState,
    pieces: markColorDead(prevState.pieces, resigningColor),
    aliveColors: prevState.aliveColors.filter((c) => c !== resigningColor),
    eliminatedColors: [...prevState.eliminatedColors, resigningColor],
    points: { ...prevState.points },
    winnerColors: [],
    lastMoveTimestamp: Date.now(),
  };

  if (state.isTeams) {
    const enemyColor: MultiChessColor =
      resigningColor === 'r' || resigningColor === 'y' ? 'u' : 'r';
    state.status = 'finished';
    state.winnerColors = getMultiTeamColors(enemyColor);
    state.endReason = 'resign';
    state.lastEventText = `🏳️ ${resignName} gibt auf – Team ${getMultiTeamLabel(
      enemyColor
    )} gewinnt!`;
    return state;
  }

  state.lastEventText = `🏳️ ${resignName} (${
    MULTI_CHESS_COLOR_META[resigningColor].shortLabel
  }) hat aufgegeben.`;

  const ended = finalizeMultiGameIfOver(state);
  if (!ended && state.turn === resigningColor) {
    advanceAndCheckEliminations(state, resigningColor, nameOf);
  }
  return state;
}

export function buildMultiChessFinalRound(
  state: MultiChessLiveState,
  nameOf: (pid: string) => string
): {
  scores: Record<string, number>;
  winnerIds: string[];
  data: ChessRoundData;
} {
  const scores: Record<string, number> = {};
  const multiPoints: Record<string, number> = {};

  for (const col of state.colorOrder) {
    const pid = state.playerByColor[col];
    if (!pid) continue;
    const pts = state.points[col] ?? 0;
    multiPoints[pid] = pts;
    if (state.isTeams || state.winRule === 'last_king') {
      scores[pid] = state.isDraw
        ? 0.5
        : state.winnerColors.includes(col)
        ? 1
        : 0;
    } else {
      scores[pid] = pts;
    }
  }

  const winnerIds = state.winnerColors
    .map((c) => state.playerByColor[c])
    .filter((id): id is string => Boolean(id));

  const totalMoves = Math.ceil(state.moves.length / state.colorOrder.length);
  const winnerLabel = winnerIds.map((id) => nameOf(id)).join(' & ');

  const summaryText = state.isDraw
    ? `Remis nach ${totalMoves} Runden`
    : state.isTeams
    ? `Team ${winnerLabel} gewinnt (${totalMoves} Runden)`
    : `${winnerLabel} gewinnt (${
        state.winRule === 'points'
          ? `${state.points[state.winnerColors[0]] ?? 0} Pkt.`
          : 'Letzter König'
      })`;

  return {
    scores,
    winnerIds,
    data: {
      variant:
        state.boardKind === '3p_hex'
          ? 'ffa3p'
          : state.isTeams
          ? 'teams4p'
          : 'ffa4p',
      winnerColors: [...state.winnerColors],
      multiPoints,
      endReason: state.endReason ?? 'points_victory',
      totalMoves,
      summaryText,
    },
  };
}
