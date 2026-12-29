import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flag,
  Handshake,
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
import { MultiChessMatchView } from './MultiChessMatchView';
import {
  applyChessDrawOffer,
  applyChessDrawResponse,
  applyChessMove,
  applyChessResign,
  buildChessFinalRound,
  computeCapturedAndMaterial,
  createInitialChessState,
  findKingSquare,
  formatChessEndReason,
  generateLegalMoves,
  isKingInCheck,
  parseFen,
  squareToAlgebraic,
} from './engine';
import {
  isBrowserNotificationSupported,
  isChessNotificationActive,
  requestChessNotificationPermission,
  saveChessNotifyPref,
  shareChessMove,
} from './notifications';
import type {
  ChessColor,
  ChessConfig,
  ChessLiveState,
  ChessPromotionPiece,
  ChessRoundData,
} from './types';

type ChessSeatMode = 'white' | 'black' | 'pass_device' | 'spectator';

const CHESS_SEAT_KEY_PREFIX = 'spieleblock_chess_seat_v1_';
const FILES_LABEL = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

function loadSavedChessSeat(matchId: string): ChessSeatMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${CHESS_SEAT_KEY_PREFIX}${matchId}`);
    if (
      raw === 'white' ||
      raw === 'black' ||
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

function saveChessSeat(matchId: string, mode: ChessSeatMode): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${CHESS_SEAT_KEY_PREFIX}${matchId}`, mode);
  } catch {
    // Ignore storage errors
  }
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'gerade eben';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `vor ${diffMin} Min.`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `vor ${diffH} Std.`;
  const diffD = Math.floor(diffH / 24);
  return `vor ${diffD} ${diffD === 1 ? 'Tag' : 'Tagen'}`;
}

export const ChessMatchView: React.FC<
  MatchViewProps<ChessConfig, ChessRoundData>
> = (props) => {
  const isMulti =
    props.match.playerIds.length >= 3 ||
    props.match.config.variant === 'ffa3p' ||
    props.match.config.variant === 'ffa4p' ||
    props.match.config.variant === 'teams4p' ||
    Boolean(props.match.config.multiState);

  if (isMulti) {
    return <MultiChessMatchView {...props} />;
  }
  return <Chess2PMatchView {...props} />;
};

const Chess2PMatchView: React.FC<
  MatchViewProps<ChessConfig, ChessRoundData>
> = ({ match, players, onSaveMatch, onBack, onRematch }) => {
  const { designStyle, resolvedTheme } = useDesign();
  const config = match.config;
  const state = config.liveState;

  const myProfilePlayer = useMemo(
    () => resolveMyProfilePlayer(players, loadMyProfileRef()),
    [players]
  );

  const [seatMode, setSeatMode] = useState<ChessSeatMode>(() => {
    const saved = loadSavedChessSeat(match.id);
    if (saved) return saved;
    if (state && myProfilePlayer) {
      if (state.whitePlayerId === myProfilePlayer.id) return 'white';
      if (state.blackPlayerId === myProfilePlayer.id) return 'black';
    }
    return 'pass_device';
  });

  const autoSeatRef = useRef(false);
  useEffect(() => {
    if (!state || autoSeatRef.current) return;
    autoSeatRef.current = true;
    const saved = loadSavedChessSeat(match.id);
    if (saved) {
      setSeatMode(saved);
      return;
    }
    if (myProfilePlayer) {
      if (state.whitePlayerId === myProfilePlayer.id) {
        setSeatMode('white');
      } else if (state.blackPlayerId === myProfilePlayer.id) {
        setSeatMode('black');
      }
    }
  }, [state, match.id, myProfilePlayer]);

  const [flippedOverride, setFlippedOverride] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: number;
    to: number;
  } | null>(null);
  const [draftMove, setDraftMove] = useState<{
    from: number;
    to: number;
    promotion?: ChessPromotionPiece;
    previewState: ChessLiveState;
  } | null>(null);

  const [reviewPly, setReviewPly] = useState<number | null>(null);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showSeatModal, setShowSeatModal] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(() =>
    isChessNotificationActive()
  );
  const [saving, setSaving] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current) return;
    initRef.current = true;
    const fresh = createInitialChessState(match.playerIds, config);
    void onSaveMatch({
      ...match,
      updatedAt: Date.now(),
      config: { ...config, liveState: fresh },
    });
  }, [state, match, config, onSaveMatch]);

  const moveCount = state?.moves.length ?? 0;
  const prevMoveCountRef = useRef(moveCount);
  useEffect(() => {
    if (prevMoveCountRef.current !== moveCount) {
      prevMoveCountRef.current = moveCount;
      setSelectedSquare(null);
      setPendingPromotion(null);
      setDraftMove(null);
      setReviewPly(null);
    }
  }, [moveCount]);

  const commitChessState = async (nextState: ChessLiveState) => {
    setSaving(true);
    try {
      let nextRounds: RoundRecord<ChessRoundData>[] = match.rounds;
      let status = match.status;
      let winnerIds = match.winnerIds;
      let finishedAt = match.finishedAt;

      if (nextState.status === 'finished' && match.rounds.length === 0) {
        const fin = buildChessFinalRound(nextState, nameOf);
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
          liveState: nextState,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const displayedState = useMemo(() => {
    if (!state) return null;
    if (draftMove) return draftMove.previewState;
    if (reviewPly === null || reviewPly >= state.moves.length) return state;

    let cursor = createInitialChessState(
      [state.whitePlayerId, state.blackPlayerId],
      { ...config, colorAssignment: 'p1_white' }
    );
    for (let i = 0; i < reviewPly; i++) {
      const m = state.moves[i];
      const next = applyChessMove(cursor, m.from, m.to, m.promotion);
      if (next) cursor = next;
    }
    return cursor;
  }, [state, draftMove, reviewPly, config]);

  const parsedPos = useMemo(
    () => (displayedState ? parseFen(displayedState.fen) : null),
    [displayedState]
  );

  const livePos = useMemo(
    () => (state ? parseFen(state.fen) : null),
    [state]
  );

  const allLegalMoves = useMemo(
    () => (livePos && state?.status === 'playing' ? generateLegalMoves(livePos) : []),
    [livePos, state?.status]
  );

  const legalMovesForSelected = useMemo(() => {
    if (selectedSquare === null) return [];
    return allLegalMoves.filter((m) => m.from === selectedSquare);
  }, [allLegalMoves, selectedSquare]);

  const capturedInfo = useMemo(
    () =>
      parsedPos
        ? computeCapturedAndMaterial(parsedPos.board)
        : { capturedByWhite: [], capturedByBlack: [], whiteAdvantage: 0 },
    [parsedPos]
  );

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
      setShareFeedback('Dieser Browser unterstützt keine nativen Benachrichtigungen – nutze „Zug teilen“.');
    } else {
      setShareFeedback('Benachrichtigungen im Browser blockiert – nutze „Zug teilen“.');
    }
    window.setTimeout(() => setShareFeedback(null), 3200);
  };

  const handleShareLatestMove = async () => {
    if (!state || state.moves.length === 0) return;
    const latest = state.moves[state.moves.length - 1];
    const actorId =
      latest.color === 'w' ? state.whitePlayerId : state.blackPlayerId;
    const opponentId =
      latest.color === 'w' ? state.blackPlayerId : state.whitePlayerId;
    const outcome = await shareChessMove({
      matchId: match.id,
      actorName: nameOf(actorId),
      opponentName: nameOf(opponentId),
      move: latest,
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

  if (!state || !displayedState || !parsedPos) {
    return (
      <div className={stageClass}>
        <div className="chess-loading-box">Schachbrett wird aufgebaut…</div>
      </div>
    );
  }

  const isFinished = state.status === 'finished' || match.status === 'finished';
  const isReviewingHistory =
    reviewPly !== null && reviewPly < state.moves.length;

  const baseBottomColor: ChessColor =
    seatMode === 'black'
      ? 'b'
      : seatMode === 'pass_device'
      ? state.turn
      : 'w';
  const bottomColor: ChessColor = flippedOverride
    ? baseBottomColor === 'w'
      ? 'b'
      : 'w'
    : baseBottomColor;
  const topColor: ChessColor = bottomColor === 'w' ? 'b' : 'w';

  const canControlCurrentTurn =
    !isFinished &&
    !isReviewingHistory &&
    !saving &&
    (seatMode === 'pass_device' ||
      (seatMode === 'white' && state.turn === 'w') ||
      (seatMode === 'black' && state.turn === 'b'));

  const myPlayableColor: ChessColor | null =
    seatMode === 'white'
      ? 'w'
      : seatMode === 'black'
      ? 'b'
      : seatMode === 'pass_device'
      ? state.turn
      : null;

  const activeTurnPlayerId =
    state.turn === 'w' ? state.whitePlayerId : state.blackPlayerId;
  const latestMove =
    displayedState.moves.length > 0
      ? displayedState.moves[displayedState.moves.length - 1]
      : null;

  const checkedKingSq = isKingInCheck(parsedPos.board, parsedPos.turn)
    ? findKingSquare(parsedPos.board, parsedPos.turn)
    : -1;

  const executeOrDraftMove = (
    from: number,
    to: number,
    promotion?: ChessPromotionPiece
  ) => {
    const next = applyChessMove(state, from, to, promotion);
    if (!next) return;
    setSelectedSquare(null);
    setPendingPromotion(null);

    if (config.confirmMoves) {
      setDraftMove({ from, to, promotion, previewState: next });
    } else {
      void commitChessState(next);
    }
  };

  const handleSquareTap = (sq: number) => {
    if (!canControlCurrentTurn || pendingPromotion || draftMove) return;

    const clickedPiece = parsedPos.board[sq];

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
        executeOrDraftMove(selectedSquare, sq);
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === state.turn) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const renderPlayerStrip = (color: ChessColor, position: 'top' | 'bottom') => {
    const pid = color === 'w' ? state.whitePlayerId : state.blackPlayerId;
    const isTurn = !isFinished && state.turn === color;
    const captured =
      color === 'w'
        ? capturedInfo.capturedByWhite
        : capturedInfo.capturedByBlack;
    const capturedColor: ChessColor = color === 'w' ? 'b' : 'w';
    const adv =
      color === 'w'
        ? capturedInfo.whiteAdvantage
        : -capturedInfo.whiteAdvantage;
    const isWinner = isFinished && state.winnerColor === color;

    return (
      <div
        className={`chess-player-bar pos-${position} ${
          isTurn ? 'is-turn' : ''
        } ${isWinner ? 'is-winner' : ''}`}
      >
        <div className="player-ident" style={{ gap: 8, minWidth: 0 }}>
          <span
            className={`chess-color-swatch ${color === 'w' ? 'is-w' : 'is-b'}`}
            title={color === 'w' ? 'Weiß' : 'Schwarz'}
          />
          <PlayerAvatarDot
            playerId={pid}
            players={players}
            name={nameOf(pid)}
            color={colorOf(pid, match.playerIds.indexOf(pid))}
            size={24}
          />
          <div style={{ minWidth: 0 }}>
            <div className="chess-player-name-row">
              <StyledPlayerName
                playerId={pid}
                players={players}
                name={nameOf(pid)}
                as="strong"
              />
              {isWinner && <Crown size={13} className="gold-icon" />}
              {isTurn && (
                <span className="chess-turn-dot" aria-label="Am Zug" />
              )}
            </div>
            <div className="chess-captured-row">
              {captured.map((pt, i) => (
                <span key={`${pt}-${i}`} className="chess-cap-piece">
                  <ChessPieceSvg type={pt} color={capturedColor} size={14} />
                </span>
              ))}
              {adv > 0 && <span className="chess-mat-adv mono">+{adv}</span>}
            </div>
          </div>
        </div>

        <span className="chess-color-label">
          {color === 'w' ? 'Weiß' : 'Schwarz'}
        </span>
      </div>
    );
  };

  const movePairs: {
    num: number;
    w: (typeof state.moves)[number];
    b?: (typeof state.moves)[number];
  }[] = [];
  for (let i = 0; i < state.moves.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      w: state.moves[i],
      b: state.moves[i + 1],
    });
  }

  const legalTargetMap = new Map<number, boolean>();
  for (const m of legalMovesForSelected) {
    legalTargetMap.set(m.to, Boolean(m.captured));
  }

  const incomingDrawOffer =
    !isFinished &&
    state.drawOfferBy !== null &&
    (seatMode === 'pass_device' ||
      (myPlayableColor !== null && state.drawOfferBy !== myPlayableColor));

  const ownPendingDrawOffer =
    !isFinished &&
    state.drawOfferBy !== null &&
    myPlayableColor !== null &&
    state.drawOfferBy === myPlayableColor &&
    seatMode !== 'pass_device';

  const renderMoveHistoryList = () => (
    <div className="chess-moves-list">
      {movePairs.length === 0 ? (
        <span className="muted-xs" style={{ padding: '6px 4px', display: 'block' }}>
          Noch keine Züge – Weiß eröffnet!
        </span>
      ) : (
        movePairs.map((pair) => (
          <div key={pair.num} className="chess-move-pair-row">
            <span className="chess-move-num mono">{pair.num}.</span>
            <button
              type="button"
              className={`chess-move-btn mono ${
                reviewPly === pair.w.ply ? 'active' : ''
              }`}
              onClick={() =>
                setReviewPly(
                  pair.w.ply === state.moves.length ? null : pair.w.ply
                )
              }
            >
              {pair.w.san}
            </button>
            {pair.b ? (
              <button
                type="button"
                className={`chess-move-btn mono ${
                  reviewPly === pair.b.ply ? 'active' : ''
                }`}
                onClick={() => {
                  const blackPly = pair.b?.ply;
                  if (blackPly === undefined) return;
                  setReviewPly(blackPly === state.moves.length ? null : blackPly);
                }}
              >
                {pair.b.san}
              </button>
            ) : (
              <span />
            )}
          </div>
        ))
      )}
    </div>
  );

  const displaySquares: number[] = [];
  for (let visR = 0; visR < 8; visR++) {
    for (let visC = 0; visC < 8; visC++) {
      const r = bottomColor === 'w' ? visR : 7 - visR;
      const c = bottomColor === 'w' ? visC : 7 - visC;
      displaySquares.push(r * 8 + c);
    }
  }

  return (
    <div className={stageClass}>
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
            <strong>Schach</strong>
            <span>
              {isFinished
                ? formatChessEndReason(state.endReason)
                : `Zug ${Math.floor(state.moves.length / 2) + 1} · ${nameOf(
                    activeTurnPlayerId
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
                  ? 'Benachrichtigung aktiv (klicken zum Ausschalten)'
                  : 'Benachrichtigung bei gegnerischem Zug aktivieren'
              }
            >
              {notifyEnabled ? <Bell size={16} /> : <BellOff size={16} />}
            </button>
          )}
          <button
            type="button"
            className="sb-hud-btn"
            onClick={() => setFlippedOverride((f) => !f)}
            aria-label="Brett drehen"
            title="Brett drehen"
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
            title="Zugliste & Verlauf"
          >
            <History size={16} />
          </button>
          <button
            type="button"
            className="sb-hud-btn"
            onClick={() => setShowSeatModal(true)}
            aria-label="Perspektive / Modus wechseln"
            title="Seite / Ein-Gerät-Modus wählen"
          >
            <UserCheck size={16} />
          </button>
        </div>
      </div>

      <div className="chess-arena">
        <div className="chess-board-col">
          {renderPlayerStrip(topColor, 'top')}

          <div className="chess-board-frame">
            <div className="chess-board-grid" role="grid" aria-label="Schachbrett">
              {displaySquares.map((sq, visIdx) => {
                const r = Math.floor(sq / 8);
                const c = sq % 8;
                const isLight = (r + c) % 2 === 0;
                const piece = parsedPos.board[sq];
                const isSelected = selectedSquare === sq;
                const isLastFrom = latestMove?.from === sq;
                const isLastTo = latestMove?.to === sq;
                const isDraftTarget =
                  draftMove?.from === sq || draftMove?.to === sq;
                const isCheckSq = checkedKingSq === sq;
                const hasLegalTarget = legalTargetMap.has(sq);
                const isCaptureTarget = legalTargetMap.get(sq) === true;

                const visRow = Math.floor(visIdx / 8);
                const visCol = visIdx % 8;
                const showRankLabel = visCol === 0;
                const showFileLabel = visRow === 7;

                return (
                  <button
                    key={sq}
                    type="button"
                    role="gridcell"
                    aria-label={`${squareToAlgebraic(sq)}${
                      piece ? ` ${piece.color === 'w' ? 'Weiß' : 'Schwarz'} ${piece.type}` : ''
                    }`}
                    className={`chess-sq ${isLight ? 'is-light' : 'is-dark'} ${
                      isLastFrom || isLastTo ? 'is-last-move' : ''
                    } ${isDraftTarget ? 'is-draft-move' : ''} ${
                      isSelected ? 'is-selected' : ''
                    } ${isCheckSq ? 'is-check' : ''}`}
                    onClick={() => handleSquareTap(sq)}
                  >
                    {showRankLabel && (
                      <span className="chess-coord chess-coord-rank">
                        {8 - r}
                      </span>
                    )}
                    {showFileLabel && (
                      <span className="chess-coord chess-coord-file">
                        {FILES_LABEL[c]}
                      </span>
                    )}

                    {hasLegalTarget && !isCaptureTarget && (
                      <span className="chess-legal-dot" aria-hidden="true" />
                    )}
                    {hasLegalTarget && isCaptureTarget && (
                      <span className="chess-legal-ring" aria-hidden="true" />
                    )}

                    {piece && (
                      <span className="chess-piece-wrap">
                        <ChessPieceSvg type={piece.type} color={piece.color} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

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
                          executeOrDraftMove(
                            pendingPromotion.from,
                            pendingPromotion.to,
                            promo
                          )
                        }
                      >
                        <ChessPieceSvg
                          type={promo}
                          color={state.turn}
                          size={40}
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

          {renderPlayerStrip(bottomColor, 'bottom')}
        </div>

        <div className="chess-side-col">
          {isFinished && (
            <div className="chess-panel-card is-gold stack-sm">
              <div className="player-ident" style={{ gap: 9 }}>
                <Trophy size={22} className="gold-icon" />
                <div>
                  <strong>
                    {state.winnerColor === 'draw'
                      ? 'Unentschieden (Remis)!'
                      : `${nameOf(
                          state.winnerColor === 'w'
                            ? state.whitePlayerId
                            : state.blackPlayerId
                        )} gewinnt!`}
                  </strong>
                  <span className="muted-xs block" style={{ color: '#e2e8f0' }}>
                    {formatChessEndReason(state.endReason)} ·{' '}
                    {Math.ceil(state.moves.length / 2)} Züge
                  </span>
                </div>
              </div>
              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() =>
                    onRematch({
                      ...match,
                      config: {
                        ...config,
                        colorAssignment:
                          state.whitePlayerId === match.playerIds[0]
                            ? 'p2_white'
                            : 'p1_white',
                        liveState: undefined,
                      },
                    })
                  }
                >
                  <RotateCcw size={14} />
                  <span>Revanche (Farben tauschen)</span>
                </button>
              </div>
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
                    ]?.san ?? ''}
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
                    void commitChessState(next);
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

          {incomingDrawOffer && (
            <div className="chess-panel-card is-gold stack-xs">
              <strong>
                🤝{' '}
                {nameOf(
                  state.drawOfferBy === 'w'
                    ? state.whitePlayerId
                    : state.blackPlayerId
                )}{' '}
                bietet Remis an!
              </strong>
              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  disabled={saving}
                  onClick={() =>
                    void commitChessState(applyChessDrawResponse(state, true))
                  }
                >
                  Annehmen
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  disabled={saving}
                  onClick={() =>
                    void commitChessState(applyChessDrawResponse(state, false))
                  }
                >
                  Ablehnen
                </button>
              </div>
            </div>
          )}

          {isReviewingHistory && (
            <div className="chess-panel-card stack-xs">
              <div className="section-row-head">
                <span className="muted-xs" style={{ color: '#fef08a' }}>
                  Ansicht: nach Halbzug {reviewPly}/{state.moves.length}
                </span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ minHeight: 28, padding: '3px 10px' }}
                  onClick={() => setReviewPly(null)}
                >
                  Live-Stand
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
                      ? `${nameOf(activeTurnPlayerId)} (${
                          state.turn === 'w' ? 'Weiß' : 'Schwarz'
                        }) ist am Zug`
                      : '✨ Du bist am Zug!'
                    : `⏳ Warte auf ${nameOf(activeTurnPlayerId)}…`}
                </span>
                {state.moves.length > 0 && (
                  <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                    {formatRelativeTime(state.lastMoveTimestamp)}
                  </span>
                )}
              </div>

              {latestMove && !isReviewingHistory && (
                <div className="chess-last-move-row">
                  <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                    Letzter Zug:{' '}
                    <strong className="mono">{latestMove.san}</strong> (
                    {squareToAlgebraic(latestMove.from)}→
                    {squareToAlgebraic(latestMove.to)})
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ minHeight: 30, padding: '4px 10px' }}
                    onClick={() => void handleShareLatestMove()}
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

          <div className="chess-panel-card chess-desktop-history stack-xs">
            <div className="section-row-head">
              <strong style={{ fontSize: '0.8rem' }}>Zugliste</strong>
              <div className="row-actions" style={{ gap: 4 }}>
                <button
                  type="button"
                  className="mini-icon-btn"
                  disabled={state.moves.length === 0 || reviewPly === 0}
                  aria-label="Einen Zug zurück"
                  onClick={() =>
                    setReviewPly((prev) =>
                      prev === null
                        ? Math.max(0, state.moves.length - 1)
                        : Math.max(0, prev - 1)
                    )
                  }
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  className="mini-icon-btn"
                  disabled={reviewPly === null}
                  aria-label="Einen Zug vor"
                  onClick={() =>
                    setReviewPly((prev) => {
                      if (prev === null) return null;
                      const next = prev + 1;
                      return next >= state.moves.length ? null : next;
                    })
                  }
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
            {renderMoveHistoryList()}
          </div>

          {!isFinished && myPlayableColor !== null && (
            <div className="chess-footer-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                disabled={saving || ownPendingDrawOffer || incomingDrawOffer}
                onClick={() => {
                  if (
                    window.confirm(
                      'Möchtest du deinem Gegenüber Remis anbieten?'
                    )
                  ) {
                    void commitChessState(
                      applyChessDrawOffer(state, myPlayableColor)
                    );
                  }
                }}
              >
                <Handshake size={14} />
                <span>
                  {ownPendingDrawOffer ? 'Remis angeboten' : 'Remis'}
                </span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                disabled={saving}
                onClick={() => {
                  const resigningName = nameOf(
                    myPlayableColor === 'w'
                      ? state.whitePlayerId
                      : state.blackPlayerId
                  );
                  if (
                    window.confirm(
                      `${resigningName}: Diese Schachpartie wirklich aufgeben?`
                    )
                  ) {
                    void commitChessState(
                      applyChessResign(state, myPlayableColor)
                    );
                  }
                }}
              >
                <Flag size={14} />
                <span>Aufgeben</span>
              </button>
            </div>
          )}
        </div>
      </div>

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
              <strong>Zugliste ({state.moves.length} Halbzüge)</strong>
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
              <strong>Perspektive &amp; Modus</strong>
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
              {(
                [
                  [
                    'white',
                    `Weiß spielen (${nameOf(state.whitePlayerId)})`,
                  ],
                  [
                    'black',
                    `Schwarz spielen (${nameOf(state.blackPlayerId)})`,
                  ],
                  ['pass_device', 'Ein Gerät (beide Farben abwechselnd)'],
                  ['spectator', 'Zuschauen (nur Ansicht)'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={`btn btn-full ${
                    seatMode === mode ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => {
                    saveChessSeat(match.id, mode);
                    setSeatMode(mode);
                    setFlippedOverride(false);
                    setShowSeatModal(false);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
