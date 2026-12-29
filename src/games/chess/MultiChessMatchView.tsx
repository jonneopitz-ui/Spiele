import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Crown,
  Flag,
  History,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { createId } from '../../core/db';
import { useDesign } from '../../core/designContext';
import { loadMyProfileRef, resolveMyProfilePlayer } from '../../core/profile';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { MatchViewProps, RoundRecord } from '../../core/types';
import { ChessPieceSvg } from './ChessPieces';
import { formatChessEndReason } from './engine';
import {
  HEX_3P_SQUARES_GEOM,
  MULTI_CHESS_COLOR_META,
  applyMultiChessMove,
  applyMultiChessResign,
  buildMultiChessFinalRound,
  createInitialMultiChessState,
  generateMultiLegalMoves,
  getMultiTeamLabel,
  is4PPromotionSquare,
  isMultiKingInCheck,
  isValid4PSquare,
  multiSqToLabel,
} from './multiEngine';
import {
  isBrowserNotificationSupported,
  isChessNotificationActive,
  requestChessNotificationPermission,
  saveChessNotifyPref,
  shareMultiChessMove,
} from './notifications';
import type {
  ChessConfig,
  ChessPromotionPiece,
  ChessRoundData,
  MultiChessColor,
  MultiChessLiveState,
} from './types';

type MultiSeatMode = MultiChessColor | 'pass_device' | 'spectator';

const MULTI_SEAT_KEY_PREFIX = 'spieleblock_mchess_seat_v1_';

function loadSavedMultiSeat(matchId: string): MultiSeatMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${MULTI_SEAT_KEY_PREFIX}${matchId}`);
    if (
      raw === 'r' ||
      raw === 'u' ||
      raw === 'y' ||
      raw === 'g' ||
      raw === 'pass_device' ||
      raw === 'spectator'
    ) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

function saveMultiSeat(matchId: string, mode: MultiSeatMode): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${MULTI_SEAT_KEY_PREFIX}${matchId}`, mode);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Rotates a 14x14 visual cell (visR, visC) into logical board coordinates (r, c)
 * according to `rotSteps` (0=Red bottom, 1=Blue bottom, 2=Yellow bottom, 3=Green bottom).
 */
function visualToLogical4P(
  visR: number,
  visC: number,
  rotSteps: number
): [number, number] {
  const s = ((rotSteps % 4) + 4) % 4;
  if (s === 0) return [visR, visC];
  if (s === 1) return [13 - visC, visR]; // Blue (West) rotated 90° CCW -> South!
  if (s === 2) return [13 - visR, 13 - visC]; // Yellow (North) rotated 180° -> South!
  return [visC, 13 - visR]; // Green (East) rotated 90° CW -> South!
}

function colorToRotSteps4P(color: MultiChessColor): number {
  if (color === 'r') return 0;
  if (color === 'g') return 1;
  if (color === 'y') return 2;
  return 3; // Blue (col 0) -> bottom row visR=13!
}

function colorToSvgAngle3P(color: MultiChessColor): number {
  if (color === 'r') return 0;
  if (color === 'u') return -120; // Blue (top-left) rotates CCW 120° to bottom!
  return 120; // Green (top-right) rotates CW 120° to bottom!
}

export const MultiChessMatchView: React.FC<
  MatchViewProps<ChessConfig, ChessRoundData>
> = ({ match, players, onSaveMatch, onBack, onRematch }) => {
  const { designStyle, resolvedTheme } = useDesign();
  const config = match.config;
  const state = config.multiState;

  const myProfilePlayer = useMemo(
    () => resolveMyProfilePlayer(players, loadMyProfileRef()),
    [players]
  );

  const [seatMode, setSeatMode] = useState<MultiSeatMode>(
    () => loadSavedMultiSeat(match.id) ?? 'pass_device'
  );

  const autoSeatRef = useRef(false);
  useEffect(() => {
    if (!state || autoSeatRef.current) return;
    autoSeatRef.current = true;
    const saved = loadSavedMultiSeat(match.id);
    if (saved) {
      setSeatMode(saved);
      return;
    }
    if (myProfilePlayer) {
      const matchedColor = state.colorOrder.find(
        (c) => state.playerByColor[c] === myProfilePlayer.id
      );
      if (matchedColor) {
        setSeatMode(matchedColor);
      }
    }
  }, [state, match.id, myProfilePlayer]);

  const [rotOffset, setRotOffset] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: number;
    to: number;
  } | null>(null);
  const [draftMove, setDraftMove] = useState<{
    from: number;
    to: number;
    promotion?: ChessPromotionPiece;
    previewState: MultiChessLiveState;
  } | null>(null);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showSeatModal, setShowSeatModal] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(() =>
    isChessNotificationActive()
  );
  const [saving, setSaving] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  // Auto-initialize 3P or 4P state on first open
  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current) return;
    initRef.current = true;
    const fresh = createInitialMultiChessState(match.playerIds, config);
    void onSaveMatch({
      ...match,
      updatedAt: Date.now(),
      config: { ...config, multiState: fresh },
    });
  }, [state, match, config, onSaveMatch]);

  // Reset local selection when a new move arrives
  const moveCount = state?.moves.length ?? 0;
  const prevMoveRef = useRef(moveCount);
  useEffect(() => {
    if (prevMoveRef.current !== moveCount) {
      prevMoveRef.current = moveCount;
      setSelectedSquare(null);
      setPendingPromotion(null);
      setDraftMove(null);
    }
  }, [moveCount]);

  const commitState = async (nextState: MultiChessLiveState) => {
    setSaving(true);
    try {
      let nextRounds: RoundRecord<ChessRoundData>[] = match.rounds;
      let status = match.status;
      let winnerIds = match.winnerIds;
      let finishedAt = match.finishedAt;

      if (nextState.status === 'finished' && match.rounds.length === 0) {
        const fin = buildMultiChessFinalRound(nextState, nameOf);
        nextRounds = [
          {
            id: createId(),
            roundNumber: 1,
            timestamp: Date.now(),
            scores: fin.scores,
            data: fin.data,
          },
        ];
        status = 'finished';
        winnerIds = fin.winnerIds;
        finishedAt = Date.now();
      }

      await onSaveMatch({
        ...match,
        status,
        winnerIds,
        finishedAt,
        rounds: nextRounds,
        updatedAt: Date.now(),
        config: {
          ...config,
          multiState: nextState,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const displayedState = draftMove ? draftMove.previewState : state;

  const legalMovesForTurn = useMemo(
    () =>
      state && state.status === 'playing'
        ? generateMultiLegalMoves(state, state.turn)
        : [],
    [state]
  );

  const legalMovesForSelected = useMemo(() => {
    if (selectedSquare === null) return [];
    return legalMovesForTurn.filter((m) => m.from === selectedSquare);
  }, [legalMovesForTurn, selectedSquare]);

  const handleToggleNotify = async () => {
    if (notifyEnabled) {
      saveChessNotifyPref(false);
      setNotifyEnabled(false);
      setShareFeedback('Browser-Benachrichtigungen ausgeschaltet.');
      window.setTimeout(() => setShareFeedback(null), 2600);
      return;
    }
    const res = await requestChessNotificationPermission();
    if (res === 'granted') {
      setNotifyEnabled(true);
      setShareFeedback('Benachrichtigungen aktiv – du wirst informiert, wenn du dran bist!');
    } else if (res === 'unsupported') {
      setShareFeedback('Browser-Benachrichtigungen nicht unterstützt – nutze „Zug teilen“.');
    } else {
      setShareFeedback('Benachrichtigungen blockiert – nutze „Zug teilen“.');
    }
    window.setTimeout(() => setShareFeedback(null), 3000);
  };

  const handleShareLatest = async () => {
    if (!state || state.moves.length === 0) return;
    const latest = state.moves[state.moves.length - 1];
    const actorPid = state.playerByColor[latest.color] ?? '';
    const nextPid = state.playerByColor[state.turn] ?? '';
    const outcome = await shareMultiChessMove({
      matchId: match.id,
      actorName: nameOf(actorPid),
      actorColorLabel: MULTI_CHESS_COLOR_META[latest.color].shortLabel,
      nextName: nameOf(nextPid),
      notation: latest.notation,
      boardKind: state.boardKind,
    });
    if (outcome === 'shared') {
      setShareFeedback('Zug-Benachrichtigung geteilt!');
    } else if (outcome === 'copied') {
      setShareFeedback('Zug & Link in die Zwischenablage kopiert!');
    }
    if (outcome !== 'failed') {
      window.setTimeout(() => setShareFeedback(null), 2800);
    }
  };

  const stageClass = `chess-stage chess-theme-${designStyle} chess-${resolvedTheme}`;

  if (!state || !displayedState) {
    return (
      <div className={stageClass}>
        <div className="chess-loading-box">Schachbrett wird aufgebaut…</div>
      </div>
    );
  }

  const is3P = state.boardKind === '3p_hex';
  const isFinished = state.status === 'finished' || match.status === 'finished';
  const activeTurnPid = state.playerByColor[state.turn] ?? '';
  const latestMove =
    displayedState.moves.length > 0
      ? displayedState.moves[displayedState.moves.length - 1]
      : null;

  const canControlCurrentTurn =
    !isFinished &&
    !saving &&
    (seatMode === 'pass_device' || seatMode === state.turn);

  const myPlayableColor: MultiChessColor | null =
    seatMode === 'pass_device'
      ? state.turn
      : seatMode === 'spectator'
      ? null
      : seatMode;

  const basePerspectiveColor: MultiChessColor =
    seatMode === 'r' || seatMode === 'u' || seatMode === 'y' || seatMode === 'g'
      ? seatMode
      : 'r';

  const rotSteps4P =
    (colorToRotSteps4P(basePerspectiveColor) + rotOffset) % 4;
  const svgAngle3P =
    colorToSvgAngle3P(basePerspectiveColor) + rotOffset * 120;

  // Map checked king squares for all alive colors
  const checkedKingSquares = new Set<number>();
  for (const col of displayedState.aliveColors) {
    if (
      isMultiKingInCheck(
        displayedState.pieces,
        col,
        displayedState.boardKind,
        displayedState.isTeams
      )
    ) {
      for (const [sqKey, p] of Object.entries(displayedState.pieces)) {
        if (p.color === col && p.type === 'k' && !p.dead) {
          checkedKingSquares.add(Number(sqKey));
        }
      }
    }
  }

  const legalTargetMap = new Map<number, boolean>();
  for (const m of legalMovesForSelected) {
    legalTargetMap.set(m.to, Boolean(m.captured));
  }

  const executeOrDraft = (
    from: number,
    to: number,
    promotion?: ChessPromotionPiece
  ) => {
    const next = applyMultiChessMove(state, from, to, nameOf, promotion);
    if (!next) return;
    setSelectedSquare(null);
    setPendingPromotion(null);

    if (config.confirmMoves) {
      setDraftMove({ from, to, promotion, previewState: next });
    } else {
      void commitState(next);
    }
  };

  const handleSquareTap = (sq: number) => {
    if (!canControlCurrentTurn || pendingPromotion || draftMove) return;

    const piece = displayedState.pieces[String(sq)];
    if (selectedSquare !== null) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }
      const matching = legalMovesForSelected.filter((m) => m.to === sq);
      if (matching.length > 0) {
        if (matching.some((m) => Boolean(m.promotion))) {
          setPendingPromotion({ from: selectedSquare, to: sq });
          return;
        }
        executeOrDraft(selectedSquare, sq);
        return;
      }
    }

    if (piece && !piece.dead && piece.color === state.turn) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const renderMoveHistoryList = () => (
    <div className="chess-moves-list">
      {state.moves.length === 0 ? (
        <span className="muted-xs" style={{ padding: '6px 4px', display: 'block' }}>
          Noch keine Züge – Rot eröffnet!
        </span>
      ) : (
        [...state.moves].reverse().map((mv) => {
          const meta = MULTI_CHESS_COLOR_META[mv.color];
          const actorPid = state.playerByColor[mv.color] ?? '';
          return (
            <div key={mv.ply} className="mchess-move-row">
              <span className="chess-move-num mono">#{mv.ply}</span>
              <span
                className="mchess-dot"
                style={{ backgroundColor: meta.hex }}
              />
              <span className="mchess-move-actor">{nameOf(actorPid)}</span>
              <strong className="mono">{mv.notation}</strong>
              {mv.pointsAwarded > 0 && (
                <span className="mono pos-text" style={{ fontSize: '0.7rem' }}>
                  +{mv.pointsAwarded}
                </span>
              )}
            </div>
          );
        })
      )}
    </div>
  );

  // Build 14x14 visual cells for 4P board
  const cells4P: {
    visR: number;
    visC: number;
    valid: boolean;
    sq: number;
    isLight: boolean;
    isPromoEdge: boolean;
  }[] = [];
  if (!is3P) {
    for (let visR = 0; visR < 14; visR++) {
      for (let visC = 0; visC < 14; visC++) {
        const [r, c] = visualToLogical4P(visR, visC, rotSteps4P);
        const valid = isValid4PSquare(r, c);
        const sq = r * 14 + c;
        const isPromoEdge =
          valid &&
          myPlayableColor !== null &&
          is4PPromotionSquare(sq, myPlayableColor, state.isTeams);
        cells4P.push({
          visR,
          visC,
          valid,
          sq,
          isLight: (r + c) % 2 === 1,
          isPromoEdge,
        });
      }
    }
  }

  return (
    <div className={stageClass}>
      {/* Compact Top HUD */}
      <div className="chess-hud-bar">
        <div className="row-actions" style={{ gap: 6, minWidth: 0 }}>
          <button
            type="button"
            className="sb-hud-btn"
            onClick={onBack}
            aria-label="Zurück"
            title="Schach verlassen"
          >
            <ArrowLeft size={17} />
          </button>
          <div className="sb-hud-pill">
            <strong>
              {is3P
                ? '3P-Schach'
                : state.isTeams
                ? '4P-Teams'
                : '4P-Schach'}
            </strong>
            <span>
              {isFinished
                ? formatChessEndReason(state.endReason)
                : `${MULTI_CHESS_COLOR_META[state.turn].shortLabel}: ${nameOf(
                    activeTurnPid
                  )}`}
            </span>
          </div>
        </div>

        <div className="row-actions" style={{ gap: 5 }}>
          {isBrowserNotificationSupported() && (
            <button
              type="button"
              className={`sb-hud-btn ${notifyEnabled ? 'active' : ''}`}
              onClick={() => void handleToggleNotify()}
              aria-label="Browser-Benachrichtigungen umschalten"
              title={
                notifyEnabled
                  ? 'Benachrichtigung aktiv'
                  : 'Benachrichtigung aktivieren'
              }
            >
              {notifyEnabled ? <Bell size={16} /> : <BellOff size={16} />}
            </button>
          )}
          <button
            type="button"
            className="sb-hud-btn"
            onClick={() => setRotOffset((n) => (n + 1) % (is3P ? 3 : 4))}
            aria-label="Brett drehen"
            title="Brett weiterdrehen"
          >
            <RefreshCw size={15} />
          </button>
          <button
            type="button"
            className={`sb-hud-btn chess-mobile-history-btn ${
              showHistoryDrawer ? 'active' : ''
            }`}
            onClick={() => setShowHistoryDrawer((v) => !v)}
            aria-label="Zugliste öffnen"
            title="Zugliste"
          >
            <History size={16} />
          </button>
          <button
            type="button"
            className="sb-hud-btn"
            onClick={() => setShowSeatModal(true)}
            aria-label="Farbe / Modus wählen"
            title="Farbe / Ein-Gerät-Modus wählen"
          >
            <UserCheck size={16} />
          </button>
        </div>
      </div>

      {/* Main Responsive Arena */}
      <div className="chess-arena mchess-arena">
        {/* BOARD COLUMN */}
        <div className="mchess-board-col">
          {/* Compact 3P/4P Army Roster Strip above board on mobile */}
          <div className="mchess-roster-grid">
            {state.colorOrder.map((col) => {
              const pid = state.playerByColor[col] ?? '';
              const meta = MULTI_CHESS_COLOR_META[col];
              const alive = state.aliveColors.includes(col);
              const isTurn = !isFinished && state.turn === col;
              const isWinner =
                isFinished && state.winnerColors.includes(col);
              const pts = state.points[col] ?? 0;

              return (
                <div
                  key={col}
                  className={`mchess-player-pill ${isTurn ? 'is-turn' : ''} ${
                    !alive ? 'is-dead' : ''
                  } ${isWinner ? 'is-winner' : ''}`}
                  style={{
                    borderColor: isTurn
                      ? '#facc15'
                      : alive
                      ? meta.hex
                      : 'rgba(148, 163, 184, 0.25)',
                  }}
                >
                  <span
                    className="mchess-dot"
                    style={{
                      backgroundColor: alive ? meta.hex : '#64748b',
                    }}
                  />
                  <PlayerAvatarDot
                    playerId={pid}
                    players={players}
                    name={nameOf(pid)}
                    color={colorOf(pid, match.playerIds.indexOf(pid))}
                    size={18}
                  />
                  <div className="mchess-pill-text">
                    <StyledPlayerName
                      playerId={pid}
                      players={players}
                      name={nameOf(pid)}
                      as="strong"
                    />
                    <span className="mchess-pill-sub">
                      {!alive
                        ? 'Aus'
                        : state.isTeams
                        ? col === 'r' || col === 'y'
                          ? 'Team R/G'
                          : 'Team B/Gr'
                        : `${pts} Pkt.`}
                    </span>
                  </div>
                  {isWinner && <Crown size={12} className="gold-icon" />}
                </div>
              );
            })}
          </div>

          {/* 4-PLAYER 14x14 CROSS BOARD OR 3-PLAYER 96-SQ REGULAR HEXAGON BOARD */}
          <div className={`mchess-board-wrap ${is3P ? 'is-hex' : 'is-cross'}`}>
            {!is3P ? (
              <div
                className="mchess-4p-grid"
                role="grid"
                aria-label="4-Personen-Schachbrett"
              >
                {cells4P.map((cell) => {
                  if (!cell.valid) {
                    return (
                      <div
                        key={`c-${cell.visR}-${cell.visC}`}
                        className="mchess-4p-corner"
                        aria-hidden="true"
                      />
                    );
                  }
                  const piece = displayedState.pieces[String(cell.sq)];
                  const isSelected = selectedSquare === cell.sq;
                  const isLast =
                    latestMove?.from === cell.sq || latestMove?.to === cell.sq;
                  const isDraft =
                    draftMove?.from === cell.sq || draftMove?.to === cell.sq;
                  const isCheck = checkedKingSquares.has(cell.sq);
                  const hasLegal = legalTargetMap.has(cell.sq);
                  const isCap = legalTargetMap.get(cell.sq) === true;

                  return (
                    <button
                      key={cell.sq}
                      type="button"
                      role="gridcell"
                      aria-label={multiSqToLabel(cell.sq, '4p_cross')}
                      className={`chess-sq mchess-4p-sq ${
                        cell.isLight ? 'is-light' : 'is-dark'
                      } ${cell.isPromoEdge ? 'is-promo-rank' : ''} ${
                        isLast ? 'is-last-move' : ''
                      } ${isDraft ? 'is-draft-move' : ''} ${
                        isSelected ? 'is-selected' : ''
                      } ${isCheck ? 'is-check' : ''}`}
                      onClick={() => handleSquareTap(cell.sq)}
                    >
                      {hasLegal && !isCap && (
                        <span className="chess-legal-dot" aria-hidden="true" />
                      )}
                      {hasLegal && isCap && (
                        <span className="chess-legal-ring" aria-hidden="true" />
                      )}
                      {piece && (
                        <span className="chess-piece-wrap mchess-piece-wrap">
                          <ChessPieceSvg
                            type={piece.type}
                            color={piece.color}
                            dead={Boolean(piece.dead)}
                          />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              /* 3-PLAYER 96-SQUARE REGULAR HEXAGON SVG BOARD */
              <svg
                viewBox="-112 -106 224 212"
                className="mchess-3p-svg"
                role="grid"
                aria-label="3-Personen-Schachbrett"
              >
                <g transform={`rotate(${svgAngle3P})`}>
                  {/* Outer ornate hexagon frame */}
                  <polygon
                    points="-50,86.6 -100,0 -50,-86.6 50,-86.6 100,0 50,86.6"
                    className="mchess-hex-outer-frame"
                  />

                  {/* Colored Army Back-Rank Trim Bars (Red bottom, Blue top-left, Green top-right) */}
                  <line x1="-50" y1="88.8" x2="50" y2="88.8" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="-52" y1="-87.5" x2="-101.8" y2="-1" stroke="#3b82f6" strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="101.8" y1="-1" x2="52" y2="-87.5" stroke="#22c55e" strokeWidth="3.5" strokeLinecap="round" />

                  {/* All 96 Quadrilaterals */}
                  {HEX_3P_SQUARES_GEOM.map((g) => {
                    const piece = displayedState.pieces[String(g.sq)];
                    const isSelected = selectedSquare === g.sq;
                    const isLast =
                      latestMove?.from === g.sq || latestMove?.to === g.sq;
                    const isDraft =
                      draftMove?.from === g.sq || draftMove?.to === g.sq;
                    const isCheck = checkedKingSquares.has(g.sq);
                    const hasLegal = legalTargetMap.has(g.sq);
                    const isCap = legalTargetMap.get(g.sq) === true;

                    return (
                      <g
                        key={g.sq}
                        className="mchess-hex-cell"
                        onClick={() => handleSquareTap(g.sq)}
                      >
                        <polygon
                          points={g.points}
                          className={`mchess-hex-poly ${
                            g.isLight ? 'is-light' : 'is-dark'
                          }`}
                        />
                        {isLast && (
                          <polygon
                            points={g.points}
                            fill="rgba(245, 208, 66, 0.56)"
                            pointerEvents="none"
                          />
                        )}
                        {isDraft && (
                          <polygon
                            points={g.points}
                            fill="rgba(56, 189, 248, 0.5)"
                            pointerEvents="none"
                          />
                        )}
                        {isSelected && (
                          <polygon
                            points={g.points}
                            fill="rgba(56, 189, 248, 0.56)"
                            pointerEvents="none"
                          />
                        )}
                        {isCheck && (
                          <polygon
                            points={g.points}
                            fill="rgba(239, 68, 68, 0.65)"
                            pointerEvents="none"
                          />
                        )}

                        {hasLegal && !isCap && (
                          <circle
                            cx={g.cx}
                            cy={g.cy}
                            r="3.1"
                            fill="rgba(15, 23, 42, 0.42)"
                            pointerEvents="none"
                          />
                        )}
                        {hasLegal && isCap && (
                          <circle
                            cx={g.cx}
                            cy={g.cy}
                            r="6.2"
                            fill="none"
                            stroke="rgba(15, 23, 42, 0.55)"
                            strokeWidth="1.9"
                            pointerEvents="none"
                          />
                        )}

                        {piece && (
                          <g
                            transform={`translate(${g.cx.toFixed(
                              2
                            )} ${g.cy.toFixed(2)}) rotate(${-svgAngle3P}) translate(-6.8 -6.8)`}
                            pointerEvents="none"
                          >
                            <ChessPieceSvg
                              type={piece.type}
                              color={piece.color}
                              dead={Boolean(piece.dead)}
                              size={13.6}
                            />
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Subtle Center Rosette Hub Marker */}
                  <circle
                    cx="0"
                    cy="0"
                    r="2.4"
                    fill="#facc15"
                    stroke="#0f172a"
                    strokeWidth="0.9"
                    pointerEvents="none"
                  />
                </g>
              </svg>
            )}

            {/* Pawn Promotion Modal */}
            {pendingPromotion && (
              <div className="chess-board-overlay">
                <div className="surface-card chess-promo-modal stack-sm">
                  <strong>Bauernumwandlung wählen</strong>
                  <div className="chess-promo-row">
                    {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                      <button
                        key={promo}
                        type="button"
                        className="chess-promo-btn"
                        onClick={() =>
                          executeOrDraft(
                            pendingPromotion.from,
                            pendingPromotion.to,
                            promo
                          )
                        }
                      >
                        <ChessPieceSvg
                          type={promo}
                          color={state.turn}
                          size={38}
                        />
                        <span>
                          {promo === 'q'
                            ? 'Dame'
                            : promo === 'r'
                            ? 'Turm'
                            : promo === 'b'
                            ? 'Läufer'
                            : 'Springer'}
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setPendingPromotion(null)}
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SIDE / ACTION PANEL */}
        <div className="chess-side-col">
          {isFinished && (
            <div className="chess-panel-card is-gold stack-sm">
              <div className="player-ident" style={{ gap: 9 }}>
                <Trophy size={22} className="gold-icon" />
                <div>
                  <strong>
                    {state.isDraw
                      ? 'Unentschieden!'
                      : state.isTeams && state.winnerColors[0]
                      ? `Team ${getMultiTeamLabel(state.winnerColors[0])} gewinnt!`
                      : `${state.winnerColors
                          .map((c) => nameOf(state.playerByColor[c] ?? ''))
                          .join(' & ')} gewinnt!`}
                  </strong>
                  <span className="muted-xs block" style={{ color: '#e2e8f0' }}>
                    {formatChessEndReason(state.endReason)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm btn-full"
                onClick={() =>
                  onRematch({
                    ...match,
                    config: {
                      ...config,
                      liveState: undefined,
                      multiState: undefined,
                    },
                  })
                }
              >
                <RotateCcw size={14} />
                <span>Neue Partie</span>
              </button>
            </div>
          )}

          {draftMove && !isFinished && (
            <div className="chess-panel-card is-highlight stack-xs">
              <div className="player-ident" style={{ gap: 6 }}>
                <ShieldCheck size={16} className="gold-icon" />
                <strong>
                  Zug absenden:{' '}
                  <span className="mono">
                    {draftMove.previewState.moves[
                      draftMove.previewState.moves.length - 1
                    ]?.notation ?? ''}
                  </span>
                </strong>
              </div>
              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1.3 }}
                  disabled={saving}
                  onClick={() => {
                    const next = draftMove.previewState;
                    setDraftMove(null);
                    void commitState(next);
                  }}
                >
                  <Check size={15} />
                  <span>Zug bestätigen</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  disabled={saving}
                  onClick={() => setDraftMove(null)}
                >
                  <X size={15} />
                  <span>Verwerfen</span>
                </button>
              </div>
            </div>
          )}

          {!isFinished && !draftMove && (
            <div className="chess-panel-card stack-xs">
              <div className="section-row-head">
                <span style={{ fontSize: '0.82rem', fontWeight: 800 }}>
                  {canControlCurrentTurn
                    ? seatMode === 'pass_device'
                      ? `${nameOf(activeTurnPid)} (${
                          MULTI_CHESS_COLOR_META[state.turn].shortLabel
                        }) am Zug`
                      : `✨ Du bist am Zug (${MULTI_CHESS_COLOR_META[state.turn].shortLabel})!`
                    : `⏳ Am Zug: ${nameOf(activeTurnPid)} (${
                        MULTI_CHESS_COLOR_META[state.turn].shortLabel
                      })`}
                </span>
              </div>

              {state.lastEventText && (
                <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                  {state.lastEventText}
                </span>
              )}

              {latestMove && (
                <div className="chess-last-move-row">
                  <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                    Letzter Zug:{' '}
                    <strong className="mono">{latestMove.notation}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ minHeight: 30, padding: '4px 10px' }}
                    onClick={() => void handleShareLatest()}
                  >
                    <Share2 size={13} />
                    <span>Zug teilen</span>
                  </button>
                </div>
              )}

              {shareFeedback && (
                <span className="chess-feedback-pill">{shareFeedback}</span>
              )}
            </div>
          )}

          {/* Desktop / Landscape Move List */}
          <div className="chess-panel-card chess-desktop-history stack-xs">
            <strong style={{ fontSize: '0.8rem' }}>
              Zugliste ({state.moves.length})
            </strong>
            {renderMoveHistoryList()}
          </div>

          {!isFinished &&
            myPlayableColor !== null &&
            state.aliveColors.includes(myPlayableColor) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm btn-full"
                disabled={saving}
                onClick={() => {
                  const pName = nameOf(
                    state.playerByColor[myPlayableColor] ?? ''
                  );
                  if (
                    window.confirm(
                      `${pName} (${MULTI_CHESS_COLOR_META[myPlayableColor].shortLabel}): Wirklich aufgeben? Deine Figuren werden grau.`
                    )
                  ) {
                    void commitState(
                      applyMultiChessResign(state, myPlayableColor, nameOf)
                    );
                  }
                }}
              >
                <Flag size={14} />
                <span>Aufgeben</span>
              </button>
            )}
        </div>
      </div>

      {/* Mobile Move History Drawer */}
      {showHistoryDrawer && (
        <div
          className="sb-drawer-backdrop"
          onClick={() => setShowHistoryDrawer(false)}
        >
          <div
            className="surface-card sb-drawer-modal stack-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-row-head">
              <strong>Zugliste ({state.moves.length} Züge)</strong>
              <button
                type="button"
                className="mini-icon-btn"
                onClick={() => setShowHistoryDrawer(false)}
                aria-label="Schließen"
              >
                <X size={15} />
              </button>
            </div>
            {renderMoveHistoryList()}
          </div>
        </div>
      )}

      {/* Perspective / Seat Modal */}
      {showSeatModal && (
        <div
          className="sb-drawer-backdrop"
          onClick={() => setShowSeatModal(false)}
        >
          <div
            className="surface-card sb-drawer-modal stack-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-row-head">
              <strong>Farbe &amp; Modus</strong>
              <button
                type="button"
                className="mini-icon-btn"
                onClick={() => setShowSeatModal(false)}
                aria-label="Schließen"
              >
                <X size={15} />
              </button>
            </div>
            <div className="stack-xs">
              {state.colorOrder.map((col) => {
                const pid = state.playerByColor[col] ?? '';
                const meta = MULTI_CHESS_COLOR_META[col];
                return (
                  <button
                    key={col}
                    type="button"
                    className={`btn btn-full ${
                      seatMode === col ? 'btn-primary' : 'btn-secondary'
                    }`}
                    onClick={() => {
                      saveMultiSeat(match.id, col);
                      setSeatMode(col);
                      setRotOffset(0);
                      setShowSeatModal(false);
                    }}
                  >
                    <span
                      className="mchess-dot"
                      style={{ backgroundColor: meta.hex }}
                    />
                    <span>
                      {meta.label} ({nameOf(pid)})
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                className={`btn btn-full ${
                  seatMode === 'pass_device' ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => {
                  saveMultiSeat(match.id, 'pass_device');
                  setSeatMode('pass_device');
                  setRotOffset(0);
                  setShowSeatModal(false);
                }}
              >
                Ein Gerät (alle Farben abwechselnd)
              </button>
              <button
                type="button"
                className={`btn btn-full ${
                  seatMode === 'spectator' ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => {
                  saveMultiSeat(match.id, 'spectator');
                  setSeatMode('spectator');
                  setShowSeatModal(false);
                }}
              >
                Zuschauen (nur Ansicht)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
