import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Flame,
  GripVertical,
  Hand,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { ScoreLineChart } from '../../components/ScoreLineChart';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import {
  CardHand,
  CardTableShell,
  OpponentSeatBadge,
  PlayingCard,
  SeatDragOverlay,
  distributeOpponentSeats,
  loadSavedTableSeat,
  swapPlayerIdsInOrder,
  useSeatDragSwap,
  type DalmutiCardSpec,
  type TableSeatIdentity,
} from '../../core/cardEngine';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, RoundRecord } from '../../core/types';
import {
  applyDalmutiPass,
  applyDalmutiPlay,
  createInitialDalmutiDigitalState,
  getLegalDalmutiQuickCombos,
  resolveDalmutiRevolution,
  startDalmutiRound1,
  startNextDalmutiDigitalRound,
  submitDalmutiTaxReturn,
  validateDalmutiPlay,
} from './digitalEngine';
import {
  calculateDalmutiRound,
  evaluateDalmutiMatch,
  getDalmutiRoleMeta,
  getRoleForPosition,
} from './scoring';
import type {
  DalmutiConfig,
  DalmutiDigitalState,
  DalmutiRoundData,
} from './types';

const DALMUTI_BACK_SPEC: DalmutiCardSpec = {
  deck: 'dalmuti',
  id: 'dalmuti-card-back',
  rank: 1,
};

export const DalmutiDigitalMatchView: React.FC<
  MatchViewProps<DalmutiConfig, DalmutiRoundData>
> = ({ match, players, onSaveMatch, onBack, onRematch }) => {
  const config = match.config;
  const state = config.digitalState;

  const [seat, setSeat] = useState<TableSeatIdentity | null>(() =>
    loadSavedTableSeat(match.id)
  );
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [passPhoneRevealedFor, setPassPhoneRevealedFor] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const evaluation = useMemo(() => evaluateDalmutiMatch(match), [match]);
  const isPointsMode = config.scoringMode === 'points';

  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current) return;
    initRef.current = true;
    const fresh = createInitialDalmutiDigitalState(match.playerIds, nameOf);
    const updated: Match<DalmutiConfig, DalmutiRoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: { ...config, digitalState: fresh },
    };
    void onSaveMatch(updated);
  }, [state, match, config, onSaveMatch]);

  const activeActorId = useMemo(() => {
    if (!state) return '';
    if (state.phase === 'revolution') return state.revolutionCandidateId ?? '';
    if (state.phase === 'taxes') return state.pendingTaxReturns[0]?.giverId ?? '';
    if (state.phase === 'playing') {
      return state.seatOrder[state.currentTurnIdx] ?? '';
    }
    return '';
  }, [state]);

  const turnSig = state
    ? `${state.roundNumber}:${state.phase}:${activeActorId}:${state.tablePlay?.cards.length ?? 0}`
    : '';
  const prevSigRef = useRef(turnSig);
  useEffect(() => {
    if (prevSigRef.current !== turnSig) {
      prevSigRef.current = turnSig;
      setSelectedCardIds([]);
      setPassPhoneRevealedFor(null);
    }
  }, [turnSig]);

  const commitDigitalState = async (
    nextState: DalmutiDigitalState,
    commitRoundNow = false,
    forceFinishMatch = false
  ) => {
    setSaving(true);
    try {
      let nextRounds: RoundRecord<DalmutiRoundData>[] = match.rounds;
      const workingState = { ...nextState };

      if (
        commitRoundNow &&
        workingState.lastCommittedRoundNumber < workingState.roundNumber &&
        workingState.finishOrder.length === workingState.seatOrder.length
      ) {
        const { scores, data } = calculateDalmutiRound(
          workingState.finishOrder,
          config
        );
        const rec: RoundRecord<DalmutiRoundData> = {
          id: createId(),
          roundNumber: match.rounds.length + 1,
          timestamp: Date.now(),
          scores,
          data,
        };
        nextRounds = [...match.rounds, rec];
        workingState.lastCommittedRoundNumber = workingState.roundNumber;
      }

      const draftMatch: Match<DalmutiConfig, DalmutiRoundData> = {
        ...match,
        rounds: nextRounds,
        updatedAt: Date.now(),
        config: {
          ...config,
          digitalState: workingState,
        },
      };
      const nextEval = evaluateDalmutiMatch(draftMatch);
      const shouldFinish = forceFinishMatch;

      if (shouldFinish) {
        workingState.phase = 'finished';
      }

      await onSaveMatch({
        ...draftMatch,
        status: shouldFinish ? 'finished' : 'active',
        winnerIds: shouldFinish ? nextEval.leaderIds : [],
        finishedAt: shouldFinish ? Date.now() : undefined,
        config: {
          ...config,
          digitalState: workingState,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const autoCommitRef = useRef<number>(0);
  useEffect(() => {
    if (
      !state ||
      state.phase !== 'round_summary' ||
      state.lastCommittedRoundNumber >= state.roundNumber ||
      autoCommitRef.current === state.roundNumber
    ) {
      return;
    }
    autoCommitRef.current = state.roundNumber;
    void commitDigitalState(state, true, false);
  }, [state?.phase, state?.roundNumber, state?.lastCommittedRoundNumber]);

  const handleSwapPreGameSeats = async (playerA: string, playerB: string) => {
    if (saving || !state || state.phase !== 'seating') return;
    const nextOrder = swapPlayerIdsInOrder(match.playerIds, playerA, playerB);
    if (nextOrder.every((id, i) => id === match.playerIds[i])) return;
    setSaving(true);
    try {
      await onSaveMatch({
        ...match,
        playerIds: nextOrder,
        updatedAt: Date.now(),
        config: {
          ...config,
          digitalState: {
            ...state,
            seatOrder: nextOrder,
          },
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const currentBottomSeatId =
    seat?.kind === 'player'
      ? seat.playerId
      : seat?.kind === 'pass_phone'
      ? state?.phase === 'seating'
        ? match.playerIds[0] ?? null
        : activeActorId || null
      : null;

  const seatDrag = useSeatDragSwap({
    enabled: Boolean(state?.phase === 'seating' && !saving),
    bottomPlayerId: currentBottomSeatId,
    onSwapPlayers: (a, b) => {
      void handleSwapPreGameSeats(a, b);
    },
  });

  const sortedStandings = useMemo(() => {
    return [...match.playerIds].sort((a, b) => {
      if (isPointsMode) {
        return (evaluation.totals[b] ?? 0) - (evaluation.totals[a] ?? 0);
      }
      const avgA = evaluation.avgRanks[a] ?? 99;
      const avgB = evaluation.avgRanks[b] ?? 99;
      return avgA - avgB;
    });
  }, [match.playerIds, isPointsMode, evaluation.totals, evaluation.avgRanks]);

  // Collapsible on-demand scoreboard drawer (kept off the tabletop until tapped!)
  const scoreboardDrawer = (
    <div className="stack-md">
      <div className="scoreboard-list">
        {sortedStandings.map((pid, rIdx) => {
          const sc = evaluation.totals[pid] ?? 0;
          const avg = evaluation.avgRanks[pid];
          return (
            <div
              key={pid}
              className={`score-row ${
                rIdx === 0 && match.rounds.length > 0 ? 'leader-row' : ''
              }`}
            >
              <div className="player-ident" style={{ gap: 7 }}>
                <span className="muted-xs mono">{rIdx + 1}.</span>
                <PlayerAvatarDot
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  color={colorOf(pid, match.playerIds.indexOf(pid))}
                  size={24}
                />
                <StyledPlayerName
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  as="strong"
                />
                {rIdx === 0 && match.rounds.length > 0 && (
                  <Crown size={14} className="gold-icon" />
                )}
              </div>
              <strong className="mono score-big">
                {isPointsMode
                  ? sc
                  : avg !== null
                  ? `Ø ${avg.toFixed(2)}`
                  : '–'}
              </strong>
            </div>
          );
        })}
      </div>

      {isPointsMode && match.rounds.length > 0 && (
        <ScoreLineChart
          match={match}
          players={players}
          targetScore={
            config.endMode === 'target' ? config.targetScore : undefined
          }
        />
      )}
    </div>
  );

  return (
    <CardTableShell
      title="Große:r Dalmuti"
      tableTheme="dalmuti"
      subtitle={state ? `Rd. ${state.roundNumber}` : '80 Karten'}
      match={match}
      players={players}
      seat={seat}
      onSelectSeat={setSeat}
      onBack={onBack}
      scoreboardDrawer={scoreboardDrawer}
    >
      {({ seat: activeSeat, privacyVeil }) => {
        if (!state) {
          return (
            <div className="sb-zone-center">
              <div className="sb-table-overlay-card" style={{ textAlign: 'center' }}>
                80 Karten werden gemischt &amp; ausgeteilt…
              </div>
            </div>
          );
        }

        const isFinished =
          match.status === 'finished' || state.phase === 'finished';

        const viewingPlayerId: string | null =
          activeSeat.kind === 'player'
            ? activeSeat.playerId
            : activeSeat.kind === 'pass_phone'
            ? state.phase === 'seating'
              ? match.playerIds[0] ?? null
              : activeActorId || null
            : null;

        const needsPassPhoneGate =
          activeSeat.kind === 'pass_phone' &&
          viewingPlayerId !== null &&
          passPhoneRevealedFor !== viewingPlayerId &&
          state.phase !== 'seating' &&
          state.phase !== 'round_summary' &&
          !isFinished;

        const myTaxReturn = viewingPlayerId
          ? state.pendingTaxReturns.find((t) => t.giverId === viewingPlayerId)
          : undefined;

        const isMyRevolution =
          state.phase === 'revolution' &&
          viewingPlayerId !== null &&
          state.revolutionCandidateId === viewingPlayerId;

        const isMyTurn =
          state.phase === 'playing' &&
          viewingPlayerId !== null &&
          activeActorId === viewingPlayerId &&
          !needsPassPhoneGate;

        const myHand = viewingPlayerId ? state.hands[viewingPlayerId] ?? [] : [];
        const selectedCards = myHand.filter((c) =>
          selectedCardIds.includes(c.id)
        );
        const playValidation = validateDalmutiPlay(
          selectedCards,
          state.tablePlay
        );
        const quickCombos = isMyTurn
          ? getLegalDalmutiQuickCombos(myHand, state.tablePlay)
          : [];

        const toggleCardSelection = (cardId: string) => {
          setSelectedCardIds((prev) => {
            if (prev.includes(cardId)) {
              return prev.filter((id) => id !== cardId);
            }
            if (myTaxReturn) {
              if (prev.length >= myTaxReturn.count) {
                return [...prev.slice(1), cardId];
              }
              return [...prev, cardId];
            }
            return [...prev, cardId];
          });
        };

        const activeSeatRing =
          state.phase === 'seating' ? match.playerIds : state.seatOrder;
        const distributed = distributeOpponentSeats(
          activeSeatRing,
          viewingPlayerId
        );

        const renderOpponent = (pid: string) => {
          const seatIdx = state.seatOrder.indexOf(pid);
          const handCount = state.hands[pid]?.length ?? 0;
          const finishPos = state.finishOrder.indexOf(pid);
          const isTurn = state.phase === 'playing' && activeActorId === pid;
          const passed = state.passedIds.includes(pid);
          const roleMeta = getDalmutiRoleMeta(
            getRoleForPosition(seatIdx, state.seatOrder.length)
          );
          const isSeating = state.phase === 'seating';
          const statusLabel = isSeating
            ? 'Halten zum Tauschen'
            : finishPos >= 0
            ? `Platz ${finishPos + 1} ✓`
            : passed
            ? 'Passt'
            : state.roundNumber > 1
            ? roleMeta.shortLabel
            : undefined;

          return (
            <OpponentSeatBadge
              key={pid}
              playerId={pid}
              players={players}
              name={nameOf(pid)}
              color={colorOf(pid, match.playerIds.indexOf(pid))}
              isTurn={isTurn}
              dimmed={passed}
              highlightTone={finishPos >= 0 ? 'success' : 'normal'}
              statusLabel={statusLabel}
              hiddenCardCount={isSeating ? undefined : handCount}
              cardBackSpec={isSeating ? undefined : DALMUTI_BACK_SPEC}
              compact={activeSeatRing.length >= 6}
              seatDrag={seatDrag}
            />
          );
        };

        const myRoleIdx = viewingPlayerId
          ? state.seatOrder.indexOf(viewingPlayerId)
          : -1;
        const myRoleMeta =
          myRoleIdx >= 0 && state.roundNumber > 1
            ? getDalmutiRoleMeta(
                getRoleForPosition(myRoleIdx, state.seatOrder.length)
              )
            : null;
        const myFinishPos = viewingPlayerId
          ? state.finishOrder.indexOf(viewingPlayerId)
          : -1;

        const selfDragProps =
          state.phase === 'seating' && viewingPlayerId !== null
            ? seatDrag.getSelfSeatProps(viewingPlayerId, nameOf(viewingPlayerId))
            : null;

        return (
          <div
            className={`sb-table-board ${
              seatDrag.isTableRotating ? 'is-table-rotating' : ''
            }`}
          >
            <SeatDragOverlay controller={seatDrag} nameOf={nameOf} />
            {/* TOP OPPONENTS */}
            <div className="sb-zone-top">{distributed.top.map(renderOpponent)}</div>

            {/* LEFT OPPONENTS */}
            <div className="sb-zone-left">
              {distributed.left.map(renderOpponent)}
            </div>

            {/* RIGHT OPPONENTS */}
            <div className="sb-zone-right">
              {distributed.right.map(renderOpponent)}
            </div>

            {/* CENTER TABLETOP ARENA */}
            <div className="sb-zone-center">
              {/* 1. Final Match Victory */}
              {isFinished && (
                <div className="sb-table-overlay-card stack-sm">
                  <div className="player-ident" style={{ gap: 10 }}>
                    <Trophy size={24} className="gold-icon" />
                    <div>
                      <strong style={{ fontSize: '1.05rem' }}>
                        {evaluation.leaderIds.length === 1
                          ? `${nameOf(evaluation.leaderIds[0])} gewinnt!`
                          : 'Geteilter Sieg!'}
                      </strong>
                      <span className="muted-xs block">
                        {match.rounds.length}{' '}
                        {match.rounds.length === 1 ? 'Runde' : 'Runden'}
                        {isPointsMode ? ` · ${evaluation.maxScore} Pkt.` : ''}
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
                          config: { ...config, digitalState: undefined },
                        })
                      }
                    >
                      <RotateCcw size={15} />
                      <span>Neue Partie</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={onBack}
                    >
                      Beenden
                    </button>
                  </div>
                </div>
              )}

              {/* 1b. Pre-Game Seating Arrangement before Round 1 */}
              {!isFinished && state.phase === 'seating' && (
                <div
                  className="sb-table-overlay-card stack-sm"
                  style={{ textAlign: 'center' }}
                >
                  <div
                    className="player-ident"
                    style={{ justifyContent: 'center', gap: 7 }}
                  >
                    <Crown size={18} className="gold-icon" />
                    <strong>Sitzordnung vor Runde 1</strong>
                  </div>
                  <p className="muted-xs" style={{ margin: 0, color: '#e2e8f0' }}>
                    Halte einen Platz kurz gedrückt &amp; ziehe ihn auf einen anderen, bis alle digital dort sitzen, wo sie am Tisch sitzen. Wer die <strong>1</strong> erhält, eröffnet Runde 1!
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-full"
                    disabled={saving}
                    onClick={() => {
                      const next = startDalmutiRound1(
                        state,
                        match.playerIds,
                        nameOf
                      );
                      void commitDigitalState(next);
                    }}
                  >
                    <Play size={16} />
                    <span>Runde 1 austeilen &amp; starten</span>
                  </button>
                </div>
              )}

              {/* 2. Pass-the-Phone Anti-Spoiler Gate */}
              {needsPassPhoneGate && viewingPlayerId && (
                <div
                  className="sb-table-overlay-card stack-sm"
                  style={{ textAlign: 'center' }}
                >
                  <div
                    className="player-ident"
                    style={{ justifyContent: 'center', gap: 8 }}
                  >
                    <PlayerAvatarDot
                      playerId={viewingPlayerId}
                      players={players}
                      name={nameOf(viewingPlayerId)}
                      color={colorOf(
                        viewingPlayerId,
                        match.playerIds.indexOf(viewingPlayerId)
                      )}
                      size={28}
                    />
                    <strong>Handy an {nameOf(viewingPlayerId)}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-full"
                    onClick={() => setPassPhoneRevealedFor(viewingPlayerId)}
                  >
                    <Hand size={16} />
                    <span>Handkarten zeigen</span>
                  </button>
                </div>
              )}

              {/* 3. Revolution Prompt */}
              {!isFinished &&
                state.phase === 'revolution' &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="player-ident" style={{ gap: 7 }}>
                      <Flame size={17} className="gold-icon" />
                      <strong>
                        {state.seatOrder[state.seatOrder.length - 1] ===
                        state.revolutionCandidateId
                          ? 'Große Revolution!'
                          : 'Revolution möglich!'}
                      </strong>
                    </div>
                    {isMyRevolution ? (
                      <>
                        <p className="muted-xs" style={{ margin: 0, color: '#e2e8f0' }}>
                          Beide Narren auf der Hand! Keine Steuern
                          {state.seatOrder[state.seatOrder.length - 1] ===
                          state.revolutionCandidateId
                            ? ' & Rangfolge komplett umdrehen?'
                            : ' in dieser Runde?'}
                        </p>
                        <div className="inline-form">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1 }}
                            disabled={saving}
                            onClick={() => {
                              const next = resolveDalmutiRevolution(
                                state,
                                true,
                                nameOf
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            <Flame size={15} />
                            <span>Ausrufen!</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={saving}
                            onClick={() => {
                              const next = resolveDalmutiRevolution(
                                state,
                                false,
                                nameOf
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            Verzichten
                          </button>
                        </div>
                      </>
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        Warte auf{' '}
                        <strong>
                          {nameOf(state.revolutionCandidateId ?? '')}
                        </strong>
                        …
                      </span>
                    )}
                  </div>
                )}

              {/* 4. Tax Return Prompt */}
              {!isFinished &&
                state.phase === 'taxes' &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="player-ident" style={{ gap: 7 }}>
                      <Crown size={17} className="gold-icon" />
                      <strong>Steuertausch</strong>
                    </div>
                    {myTaxReturn ? (
                      <>
                        <p className="muted-xs" style={{ margin: 0, color: '#e2e8f0' }}>
                          Erhalten von{' '}
                          <strong>{nameOf(myTaxReturn.receiverId)}</strong>:{' '}
                          <strong>
                            {myTaxReturn.receivedRanks
                              .map((r) => (r === 13 ? 'Narr' : String(r)))
                              .join(' & ')}
                          </strong>
                          . Wähle {myTaxReturn.count}{' '}
                          {myTaxReturn.count === 1 ? 'Karte' : 'Karten'} unten zurück:
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm btn-full"
                          disabled={
                            saving ||
                            selectedCardIds.length !== myTaxReturn.count
                          }
                          onClick={() => {
                            const next = submitDalmutiTaxReturn(
                              state,
                              myTaxReturn.giverId,
                              selectedCardIds,
                              nameOf
                            );
                            setSelectedCardIds([]);
                            void commitDigitalState(next);
                          }}
                        >
                          <Check size={15} />
                          <span>
                            {selectedCardIds.length}/{myTaxReturn.count} an{' '}
                            {nameOf(myTaxReturn.receiverId)} geben
                          </span>
                        </button>
                      </>
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        Steuertausch durch{' '}
                        <strong>
                          {state.pendingTaxReturns
                            .map((t) => nameOf(t.giverId))
                            .join(' & ')}
                        </strong>
                        …
                      </span>
                    )}
                  </div>
                )}

              {/* 5. Active Play Trick on Felt */}
              {!isFinished && state.phase === 'playing' && !needsPassPhoneGate && (
                <div className="dmd-felt-center">
                  {state.tablePlay ? (
                    <div className="dmd-trick-pile">
                      <div className="dmd-table-cards">
                        {state.tablePlay.cards.map((c, i) => (
                          <span
                            key={c.id}
                            className="dmd-trick-card-slot"
                            style={{
                              marginLeft: i === 0 ? 0 : -14,
                              transform: `rotate(${((i - (state.tablePlay!.cards.length - 1) / 2) * 4).toFixed(1)}deg)`,
                            }}
                          >
                            <PlayingCard card={c} size="md" highlighted />
                          </span>
                        ))}
                      </div>
                      <span className="sb-table-toast">
                        <strong>
                          {state.tablePlay.count}×{' '}
                          {state.tablePlay.effectiveRank === 13
                            ? 'Narr'
                            : state.tablePlay.effectiveRank}
                        </strong>{' '}
                        ({nameOf(state.tablePlay.playerId)}) · schlagen mit{' '}
                        {state.tablePlay.count}× &lt;{' '}
                        {state.tablePlay.effectiveRank === 13
                          ? 'N'
                          : state.tablePlay.effectiveRank}{' '}
                        oder mehr ≤{' '}
                        {state.tablePlay.effectiveRank === 13
                          ? 'N'
                          : state.tablePlay.effectiveRank}
                      </span>
                    </div>
                  ) : (
                    <div className="dmd-open-lead-pill">
                      Freies Anspiel ·{' '}
                      <strong>{nameOf(activeActorId)}</strong> eröffnet
                    </div>
                  )}

                  {!state.tablePlay && state.eventLog[0] && (
                    <span className="sb-table-toast">{state.eventLog[0]}</span>
                  )}
                </div>
              )}

              {/* 6. Round Summary Overlay */}
              {!isFinished && state.phase === 'round_summary' && (
                <div className="sb-table-overlay-card stack-sm">
                  <div className="section-row-head">
                    <strong>Runde {state.roundNumber} – Neue Ämter</strong>
                    {evaluation.goalReached && (
                      <span className="tag tag-gold">
                        <Sparkles size={11} /> Ziel erreicht
                      </span>
                    )}
                  </div>

                  <div className="dmd-summary-grid">
                    {state.finishOrder.map((pid, posIdx) => {
                      const roleMeta = getDalmutiRoleMeta(
                        getRoleForPosition(posIdx, state.finishOrder.length)
                      );
                      const pts = isPointsMode
                        ? Math.max(0, state.finishOrder.length - 1 - posIdx)
                        : 0;
                      return (
                        <div key={pid} className="dmd-summary-chip">
                          <span className="mono">{posIdx + 1}.</span>
                          <StyledPlayerName
                            playerId={pid}
                            players={players}
                            name={nameOf(pid)}
                            as="strong"
                          />
                          <span style={{ color: roleMeta.color, fontSize: '0.7rem', fontWeight: 800 }}>
                            {roleMeta.shortLabel}
                          </span>
                          {isPointsMode && (
                            <strong className="mono pos-text">+{pts}</strong>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="inline-form">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      disabled={saving}
                      onClick={() => {
                        const next = startNextDalmutiDigitalRound(state, nameOf);
                        void commitDigitalState(next);
                      }}
                    >
                      <Play size={15} />
                      <span>Runde {state.roundNumber + 1}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={saving}
                      onClick={() => {
                        if (
                          window.confirm(
                            'Diese Dalmuti-Partie jetzt beenden und die Sieger:innen festlegen?'
                          )
                        ) {
                          void commitDigitalState(state, false, true);
                        }
                      }}
                    >
                      <Trophy size={14} />
                      <span>Beenden</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* BOTTOM DOCK: FLOATING ACTION BAR + YOUR FULL-WIDTH HAND FAN */}
            <div className="sb-zone-bottom">
              {/* Compact Floating Action Controls right above your cards */}
              {isMyTurn && (
                <div className="dmd-action-dock">
                  {quickCombos.length > 0 && (
                    <div className="dmd-quick-strip">
                      {quickCombos.map((combo) => (
                        <button
                          key={combo.cardIds.join(',')}
                          type="button"
                          className="dmd-quick-chip"
                          onClick={() => setSelectedCardIds(combo.cardIds)}
                        >
                          {combo.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="dmd-btn-strip">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={saving || !playValidation.valid}
                      onClick={() => {
                        if (!viewingPlayerId || !playValidation.valid) return;
                        const next = applyDalmutiPlay(
                          state,
                          viewingPlayerId,
                          selectedCardIds,
                          nameOf
                        );
                        setSelectedCardIds([]);
                        void commitDigitalState(next);
                      }}
                    >
                      <Play size={14} />
                      <span>
                        {selectedCards.length > 0 && playValidation.valid
                          ? `${selectedCards.length}× ${
                              playValidation.effectiveRank === 13
                                ? 'Narr'
                                : playValidation.effectiveRank
                            } spielen`
                          : 'Ausspielen'}
                      </span>
                    </button>

                    {state.tablePlay && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={saving}
                        onClick={() => {
                          if (!viewingPlayerId) return;
                          const next = applyDalmutiPass(
                            state,
                            viewingPlayerId,
                            nameOf
                          );
                          setSelectedCardIds([]);
                          void commitDigitalState(next);
                        }}
                      >
                        <SkipForward size={14} />
                        <span>Passen</span>
                      </button>
                    )}

                    {selectedCards.length > 0 && !playValidation.valid && (
                      <span className="dmd-error-pill">
                        {playValidation.reason}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Subtle own-seat badge if waiting / finished */}
              {!isFinished &&
                state.phase === 'playing' &&
                !isMyTurn &&
                viewingPlayerId &&
                !needsPassPhoneGate && (
                  <div className="sb-table-toast">
                    {myFinishPos >= 0
                      ? `Du bist fertig (Platz ${myFinishPos + 1} ✓) · Am Zug: ${nameOf(activeActorId)}`
                      : `${myRoleMeta ? `${myRoleMeta.shortLabel} · ` : ''}Am Zug: ${nameOf(activeActorId)}`}
                  </div>
                )}

              {/* Draggable Own Bottom Seat Pill during Pre-Game Seating */}
              {!isFinished &&
                state.phase === 'seating' &&
                viewingPlayerId !== null && (
                  <div
                    data-seat-drop-id={selfDragProps?.['data-seat-drop-id']}
                    onPointerDown={selfDragProps?.onPointerDown}
                    onContextMenu={selfDragProps?.onContextMenu}
                    className={`sb-table-toast ${selfDragProps?.className ?? ''}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 14px',
                    }}
                    title="Kurz gedrückt halten & auf einen anderen Platz ziehen zum Tauschen"
                  >
                    <GripVertical size={13} style={{ opacity: 0.78 }} />
                    <strong>{nameOf(viewingPlayerId)}</strong>
                    <span style={{ opacity: 0.8 }}>
                      · Dein Platz (halten zum Umsetzen)
                    </span>
                  </div>
                )}

              {/* Full-Width Tabletop Hand Fan */}
              {!isFinished &&
                state.phase !== 'seating' &&
                state.phase !== 'round_summary' &&
                viewingPlayerId &&
                !needsPassPhoneGate &&
                !privacyVeil && (
                  <CardHand
                    cards={myHand}
                    selectedIds={selectedCardIds}
                    onToggleSelect={
                      isMyTurn || Boolean(myTaxReturn)
                        ? toggleCardSelection
                        : undefined
                    }
                    disabled={saving}
                    size="md"
                    variant="table"
                    allowPrivacyHide={false}
                    label={`Handkarten von ${nameOf(viewingPlayerId)}`}
                  />
                )}

              {privacyVeil && viewingPlayerId && !isFinished && (
                <div className="sb-table-toast">
                  Sichtschutz aktiv – tippe oben rechts aufs Auge.
                </div>
              )}
            </div>
          </div>
        );
      }}
    </CardTableShell>
  );
};
