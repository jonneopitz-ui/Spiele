import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Gift,
  GripVertical,
  Hand,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { ScoreLineChart } from '../../components/ScoreLineChart';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import {
  CardTableShell,
  OpponentSeatBadge,
  PlayingCard,
  SeatDragOverlay,
  distributeOpponentSeats,
  loadSavedTableSeat,
  swapPlayerIdsInOrder,
  useSeatDragSwap,
  type Flip7CardSpec,
  type TableSeatIdentity,
} from '../../core/cardEngine';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, RoundRecord } from '../../core/types';
import {
  applyDigitalHit,
  applyDigitalStay,
  createInitialFlip7DigitalState,
  getActivePlayerIds,
  getFlip7CardVariant,
  resolveDigitalPendingAction,
  scoreDigitalFlip7Round,
  startNextFlip7DigitalRound,
} from './digitalEngine';
import { evaluateFlip7Match, isFlipmas } from './scoring';
import type {
  Flip7Config,
  Flip7DigitalState,
  Flip7RoundData,
} from './types';

export const Flip7DigitalMatchView: React.FC<
  MatchViewProps<Flip7Config, Flip7RoundData>
> = ({ match, players, onSaveMatch, onBack, onRematch }) => {
  const config = match.config;
  const state = config.digitalState;

  const [seat, setSeat] = useState<TableSeatIdentity | null>(() =>
    loadSavedTableSeat(match.id)
  );
  const [saving, setSaving] = useState(false);
  const [deckPulling, setDeckPulling] = useState(false);
  const deckPullTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (deckPullTimerRef.current !== null) {
        window.clearTimeout(deckPullTimerRef.current);
      }
    };
  }, []);

  const deckBackCard = useMemo<Flip7CardSpec>(
    () => ({
      deck: 'flip7',
      id: 'flip7-deck-back-placeholder',
      variant: getFlip7CardVariant(config),
      kind: 'number',
      value: 7,
    }),
    [config]
  );

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const evaluation = useMemo(() => evaluateFlip7Match(match), [match]);
  const flipmas = isFlipmas(config);
  const isVengeance = config.edition === 'vengeance';

  const editionTitle = isVengeance
    ? 'Echt fies'
    : flipmas
    ? 'Flipmas'
    : 'Flip 7';
  const tableTheme = isVengeance
    ? 'flip7-vengeance'
    : flipmas
    ? 'flip7-flipmas'
    : 'flip7-classic';

  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current) return;
    initRef.current = true;
    const fresh = createInitialFlip7DigitalState(
      match.playerIds,
      config,
      nameOf
    );
    const updated: Match<Flip7Config, Flip7RoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: { ...config, digitalState: fresh },
    };
    void onSaveMatch(updated);
  }, [state, match, config, onSaveMatch]);

  const commitDigitalState = async (
    nextState: Flip7DigitalState,
    commitRoundNow = false
  ) => {
    setSaving(true);
    try {
      let nextRounds: RoundRecord<Flip7RoundData>[] = match.rounds;
      const workingState = { ...nextState };

      if (
        commitRoundNow &&
        workingState.lastCommittedRoundNumber < workingState.roundNumber
      ) {
        const { scores, data } = scoreDigitalFlip7Round(
          workingState,
          match.playerIds,
          config
        );
        const rec: RoundRecord<Flip7RoundData> = {
          id: createId(),
          roundNumber: match.rounds.length + 1,
          timestamp: Date.now(),
          scores,
          data,
        };
        nextRounds = [...match.rounds, rec];
        workingState.lastCommittedRoundNumber = workingState.roundNumber;
      }

      const draftMatch: Match<Flip7Config, Flip7RoundData> = {
        ...match,
        rounds: nextRounds,
        updatedAt: Date.now(),
        config: {
          ...config,
          digitalState: workingState,
        },
      };
      const nextEval = evaluateFlip7Match(draftMatch);
      if (nextEval.status === 'finished') {
        workingState.phase = 'finished';
      }

      await onSaveMatch({
        ...draftMatch,
        status: nextEval.status,
        winnerIds: nextEval.winnerIds,
        finishedAt: nextEval.status === 'finished' ? Date.now() : undefined,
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
    void commitDigitalState(state, true);
  }, [state?.phase, state?.roundNumber, state?.lastCommittedRoundNumber]);

  const activeTurnPlayerId = state
    ? match.playerIds[state.currentTurnIdx] ?? match.playerIds[0]
    : '';
  const pendingAction = state?.pendingActions[0] ?? null;

  const roundPreview = useMemo(() => {
    if (!state) return null;
    return scoreDigitalFlip7Round(state, match.playerIds, config);
  }, [state, match.playerIds, config]);

  const sortedStandings = useMemo(
    () =>
      [...match.playerIds].sort(
        (a, b) => (evaluation.totals[b] ?? 0) - (evaluation.totals[a] ?? 0)
      ),
    [match.playerIds, evaluation.totals]
  );

  const handleSwapSeats = async (playerA: string, playerB: string) => {
    if (saving || !state) return;
    const nextOrder = swapPlayerIdsInOrder(match.playerIds, playerA, playerB);
    if (nextOrder.every((id, i) => id === match.playerIds[i])) return;

    const curTurnPid = match.playerIds[state.currentTurnIdx];
    const curDealerPid = match.playerIds[state.dealerIdx];
    const nextTurnIdx = curTurnPid ? Math.max(0, nextOrder.indexOf(curTurnPid)) : 0;
    const nextDealerIdx = curDealerPid
      ? Math.max(0, nextOrder.indexOf(curDealerPid))
      : 0;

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
            currentTurnIdx: nextTurnIdx,
            dealerIdx: nextDealerIdx,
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
      ? pendingAction?.actorId ?? activeTurnPlayerId
      : null;

  const isMatchFinished =
    match.status === 'finished' || state?.phase === 'finished';

  const seatDrag = useSeatDragSwap({
    enabled: Boolean(state && !isMatchFinished && !saving),
    bottomPlayerId: currentBottomSeatId,
    onSwapPlayers: (a, b) => {
      void handleSwapSeats(a, b);
    },
  });

  const canActFor = (actorId: string, currentSeat: TableSeatIdentity): boolean => {
    if (saving) return false;
    if (currentSeat.kind === 'pass_phone') return true;
    if (currentSeat.kind === 'player') return currentSeat.playerId === actorId;
    return false;
  };

  const triggerHit = (curState: Flip7DigitalState) => {
    setDeckPulling(true);
    if (deckPullTimerRef.current !== null) {
      window.clearTimeout(deckPullTimerRef.current);
    }
    deckPullTimerRef.current = window.setTimeout(() => {
      setDeckPulling(false);
    }, 220);
    const next = applyDigitalHit(curState, match.playerIds, config, nameOf);
    void commitDigitalState(next);
  };

  // Collapsible on-demand scoreboard drawer (zero clutter on the table!)
  const scoreboardDrawer = (
    <div className="stack-md">
      <div className="scoreboard-list">
        {sortedStandings.map((pid, rIdx) => {
          const sc = evaluation.totals[pid] ?? 0;
          const isLead = rIdx === 0 && match.rounds.length > 0 && sc > 0;
          return (
            <div
              key={pid}
              className={`score-row ${isLead ? 'leader-row' : ''}`}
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
                {isLead && <Crown size={14} className="gold-icon" />}
              </div>
              <strong className="mono score-big">
                {sc} / {config.targetScore}
              </strong>
            </div>
          );
        })}
      </div>

      {match.rounds.length > 0 && (
        <ScoreLineChart
          match={match}
          players={players}
          targetScore={config.targetScore}
        />
      )}
    </div>
  );

  return (
    <CardTableShell
      title={editionTitle}
      tableTheme={tableTheme}
      subtitle={
        state
          ? `Rd. ${state.roundNumber} · Ziel ${config.targetScore}`
          : `Ziel ${config.targetScore}`
      }
      match={match}
      players={players}
      seat={seat}
      onSelectSeat={setSeat}
      onBack={onBack}
      scoreboardDrawer={scoreboardDrawer}
    >
      {({ seat: activeSeat }) => {
        if (!state) {
          return (
            <div className="sb-zone-center">
              <div className="sb-table-overlay-card" style={{ textAlign: 'center' }}>
                Kartenstapel wird gemischt &amp; ausgeteilt…
              </div>
            </div>
          );
        }

        const isFinished =
          match.status === 'finished' || state.phase === 'finished';
        const activeIds = getActivePlayerIds(state, match.playerIds);
        const turnCanControl =
          !pendingAction &&
          state.phase === 'playing' &&
          canActFor(activeTurnPlayerId, activeSeat);

        // Anchor the player's own seat (or active player in Pass-the-Phone mode) at the bottom of the tabletop!
        const bottomPlayerId: string | null =
          activeSeat.kind === 'player'
            ? activeSeat.playerId
            : activeSeat.kind === 'pass_phone'
            ? pendingAction?.actorId ?? activeTurnPlayerId
            : null;

        const distributed = distributeOpponentSeats(
          match.playerIds,
          bottomPlayerId
        );

        const renderOpponentSeat = (pid: string) => {
          const pSeat = state.seats[pid];
          if (!pSeat) return null;
          const isTurn =
            state.phase === 'playing' &&
            !pendingAction &&
            activeTurnPlayerId === pid;
          const livePts = roundPreview?.data.results[pid]?.ownPoints ?? 0;
          const totalPts = evaluation.totals[pid] ?? 0;
          const statusLbl =
            pSeat.status === 'flip7'
              ? '✨ FLIP 7'
              : pSeat.status === 'busted'
              ? 'Verzockt'
              : pSeat.status === 'stayed'
              ? 'Stopp'
              : `${pSeat.numberCards.length}/7`;
          const combinedCards = [...pSeat.numberCards, ...pSeat.modifierCards];

          return (
            <OpponentSeatBadge
              key={pid}
              playerId={pid}
              players={players}
              name={nameOf(pid)}
              color={colorOf(pid, match.playerIds.indexOf(pid))}
              isTurn={isTurn}
              dimmed={pSeat.status === 'busted'}
              highlightTone={
                pSeat.status === 'flip7'
                  ? 'gold'
                  : pSeat.status === 'busted'
                  ? 'danger'
                  : pSeat.status === 'stayed'
                  ? 'success'
                  : 'normal'
              }
              statusLabel={statusLbl}
              scoreLabel={`+${livePts} (${totalPts})`}
              openCards={combinedCards}
              openCardsFaceDown={pSeat.status === 'busted'}
              newestCardId={
                state.lastDrawnByPlayerId === pid
                  ? state.lastDrawnCard?.id ?? null
                  : null
              }
              compact={match.playerIds.length >= 6}
              seatDrag={seatDrag}
            />
          );
        };

        const mySeat = bottomPlayerId ? state.seats[bottomPlayerId] : null;
        const myLivePts = bottomPlayerId
          ? roundPreview?.data.results[bottomPlayerId]?.ownPoints ?? 0
          : 0;
        const myTotalPts = bottomPlayerId
          ? evaluation.totals[bottomPlayerId] ?? 0
          : 0;

        const selfDragProps =
          bottomPlayerId !== null
            ? seatDrag.getSelfSeatProps(bottomPlayerId, nameOf(bottomPlayerId))
            : null;

        return (
          <div
            className={`sb-table-board ${
              seatDrag.isTableRotating ? 'is-table-rotating' : ''
            }`}
          >
            <SeatDragOverlay controller={seatDrag} nameOf={nameOf} />
            {/* TOP OPPONENTS */}
            <div className="sb-zone-top">
              {distributed.top.map(renderOpponentSeat)}
            </div>

            {/* LEFT OPPONENTS */}
            <div className="sb-zone-left">
              {distributed.left.map(renderOpponentSeat)}
            </div>

            {/* RIGHT OPPONENTS */}
            <div className="sb-zone-right">
              {distributed.right.map(renderOpponentSeat)}
            </div>

            {/* CENTER TABLETOP: 3D DIGITAL DECK + REVEAL + ACTION OVERLAYS */}
            <div className="sb-zone-center">
              {/* 1. Victory Overlay */}
              {isFinished && evaluation.winnerIds.length > 0 && (
                <div className="sb-table-overlay-card stack-sm">
                  <div className="player-ident" style={{ gap: 10 }}>
                    <Trophy size={24} className="gold-icon" />
                    <div>
                      <strong style={{ fontSize: '1.05rem' }}>
                        {nameOf(evaluation.winnerIds[0])} gewinnt!
                      </strong>
                      <span className="muted-xs block">
                        {evaluation.maxScore} Pkt. in {match.rounds.length}{' '}
                        {match.rounds.length === 1 ? 'Runde' : 'Runden'}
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

              {/* 2. Pending Action Overlay */}
              {!isFinished && pendingAction && (
                <div className="sb-table-overlay-card stack-sm">
                  <div className="section-row-head">
                    <div className="player-ident" style={{ gap: 6 }}>
                      <Zap size={16} className="gold-icon" />
                      <strong>
                        {pendingAction.kind === 'freeze' && 'Freeze – Ziel einfrieren'}
                        {pendingAction.kind === 'flip3_pick_target' &&
                          'Flip 3 – 3 Karten ziehen'}
                        {pendingAction.kind === 'second_chance_gift' &&
                          '2. Chance weitergeben'}
                        {pendingAction.kind === 'geschenkpapier_pick_card' &&
                          'Geschenkpapier – Karte verpacken'}
                        {pendingAction.kind === 'geschenkkarte_pick_target' &&
                          'Geschenkkarte (+10 & Stopp)'}
                        {pendingAction.kind === 'verschenke3_pick_target' &&
                          `Verschenke Drei (${pendingAction.remaining} übrig)`}
                        {pendingAction.kind === 'null_swap' &&
                          'Die Null – Geschenke-Tausch'}
                        {pendingAction.kind === 'vengeance_flip7_choice' &&
                          'Flip 7 (Schwer) – Effekt wählen'}
                      </strong>
                    </div>
                    <StyledPlayerName
                      playerId={pendingAction.actorId}
                      players={players}
                      name={nameOf(pendingAction.actorId)}
                      as="strong"
                    />
                  </div>

                  {!canActFor(pendingAction.actorId, activeSeat) ? (
                    <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                      Warte auf{' '}
                      <strong>{nameOf(pendingAction.actorId)}</strong>…
                    </span>
                  ) : (
                    <>
                      {(pendingAction.kind === 'freeze' ||
                        pendingAction.kind === 'flip3_pick_target' ||
                        pendingAction.kind === 'geschenkkarte_pick_target' ||
                        pendingAction.kind === 'verschenke3_pick_target' ||
                        pendingAction.kind === 'second_chance_gift') && (
                        <div className="chip-row">
                          {activeIds
                            .filter((pid) =>
                              pendingAction.kind === 'second_chance_gift'
                                ? pid !== pendingAction.actorId &&
                                  !state.seats[pid]?.hasSecondChance
                                : true
                            )
                            .map((pid, idx) => (
                              <button
                                key={pid}
                                type="button"
                                disabled={saving}
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  const next = resolveDigitalPendingAction(
                                    state,
                                    match.playerIds,
                                    config,
                                    nameOf,
                                    { targetPlayerId: pid }
                                  );
                                  void commitDigitalState(next);
                                }}
                              >
                                <PlayerAvatarDot
                                  playerId={pid}
                                  players={players}
                                  name={nameOf(pid)}
                                  color={colorOf(pid, idx)}
                                  size={16}
                                />
                                <span>
                                  {nameOf(pid)}
                                  {pid === pendingAction.actorId ? ' (Ich)' : ''}
                                </span>
                              </button>
                            ))}
                        </div>
                      )}

                      {pendingAction.kind === 'geschenkpapier_pick_card' && (
                        <div className="f7d-card-row" style={{ justifyContent: 'center' }}>
                          {(state.seats[pendingAction.actorId]?.numberCards ?? [])
                            .filter((c) => !c.wrapped)
                            .map((c) => (
                              <PlayingCard
                                key={c.id}
                                card={c}
                                size="sm"
                                playable
                                onClick={() => {
                                  const next = resolveDigitalPendingAction(
                                    state,
                                    match.playerIds,
                                    config,
                                    nameOf,
                                    { cardId: c.id }
                                  );
                                  void commitDigitalState(next);
                                }}
                              />
                            ))}
                        </div>
                      )}

                      {pendingAction.kind === 'null_swap' && (
                        <div className="stack-xs">
                          {activeIds
                            .filter((pid) => pid !== pendingAction.actorId)
                            .map((pid) => {
                              const swappable = (
                                state.seats[pid]?.numberCards ?? []
                              ).filter((c) => !c.wrapped);
                              if (swappable.length === 0) return null;
                              const actorSeat = state.seats[pendingAction.actorId];
                              return (
                                <div key={pid} className="f7d-null-swap-row">
                                  <strong style={{ fontSize: '0.76rem' }}>
                                    {nameOf(pid)}:
                                  </strong>
                                  <div className="f7d-card-row">
                                    {swappable.map((c) => {
                                      const dup = actorSeat?.numberCards.some(
                                        (mc) =>
                                          mc.value === c.value && !mc.wrapped
                                      );
                                      return (
                                        <PlayingCard
                                          key={c.id}
                                          card={c}
                                          size="xs"
                                          playable={!dup}
                                          disabled={Boolean(dup)}
                                          onClick={() => {
                                            if (dup) return;
                                            const next =
                                              resolveDigitalPendingAction(
                                                state,
                                                match.playerIds,
                                                config,
                                                nameOf,
                                                {
                                                  targetPlayerId: pid,
                                                  cardId: c.id,
                                                }
                                              );
                                            void commitDigitalState(next);
                                          }}
                                        />
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={saving}
                            onClick={() => {
                              const next = resolveDigitalPendingAction(
                                state,
                                match.playerIds,
                                config,
                                nameOf,
                                { skip: true }
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            Null behalten
                          </button>
                        </div>
                      )}

                      {pendingAction.kind === 'vengeance_flip7_choice' && (
                        <div className="stack-xs">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm btn-full"
                            disabled={saving}
                            onClick={() => {
                              const next = resolveDigitalPendingAction(
                                state,
                                match.playerIds,
                                config,
                                nameOf,
                                { flip7Choice: 'self' }
                              );
                              void commitDigitalState(next, true);
                            }}
                          >
                            <Sparkles size={15} />
                            <span>+15 für mich</span>
                          </button>
                          <div className="chip-row">
                            {match.playerIds
                              .filter((pid) => pid !== pendingAction.actorId)
                              .map((pid) => (
                                <button
                                  key={pid}
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  disabled={saving}
                                  onClick={() => {
                                    const next = resolveDigitalPendingAction(
                                      state,
                                      match.playerIds,
                                      config,
                                      nameOf,
                                      {
                                        flip7Choice: 'attack',
                                        targetPlayerId: pid,
                                      }
                                    );
                                    void commitDigitalState(next, true);
                                  }}
                                >
                                  <Swords size={13} />
                                  <span>{nameOf(pid)} (−15)</span>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* 3. Round Summary Overlay */}
              {!isFinished && state.phase === 'round_summary' && roundPreview && (
                <div className="sb-table-overlay-card stack-sm">
                  <div className="section-row-head">
                    <strong>Runde {state.roundNumber} beendet</strong>
                    {evaluation.isOvertime && (
                      <span className="tag tag-gold">Stechen!</span>
                    )}
                  </div>
                  <div className="f7d-summary-chips">
                    {match.playerIds.map((pid) => {
                      const res = roundPreview.data.results[pid];
                      const pts = res?.finalPoints ?? 0;
                      return (
                        <div key={pid} className="f7d-summary-mini">
                          <strong>{nameOf(pid)}</strong>
                          <strong
                            className={`mono ${
                              pts > 0 ? 'pos-text' : pts < 0 ? 'neg-text' : ''
                            }`}
                          >
                            {pts > 0 ? `+${pts}` : pts}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm btn-full"
                    disabled={saving}
                    onClick={() => {
                      const next = startNextFlip7DigitalRound(
                        state,
                        match.playerIds,
                        config,
                        nameOf
                      );
                      void commitDigitalState(next);
                    }}
                  >
                    <Play size={15} />
                    <span>Runde {state.roundNumber + 1} austeilen</span>
                  </button>
                </div>
              )}

              {/* 4. Interactive 3D Digital Draw Deck, 3D Flip Reveal & Side-Docked Controls */}
              {!isFinished && state.phase === 'playing' && !pendingAction && (
                <div className="f7d-felt-deck-center">
                  <div className="f7d-deck-row">
                    <div className="f7d-deck-arena">
                      {/* Stacked Digital Draw Pile */}
                      <button
                        type="button"
                        className={`f7d-deck-stack-btn ${
                          turnCanControl ? 'is-can-draw' : ''
                        } ${deckPulling ? 'is-pulling' : ''}`}
                        disabled={!turnCanControl || saving}
                        onClick={() => {
                          if (!turnCanControl || saving) return;
                          triggerHit(state);
                        }}
                        aria-label={
                          turnCanControl
                            ? 'Karte vom Stapel ziehen'
                            : `Nachziehstapel (${state.drawPile.length} Karten)`
                        }
                      >
                        {state.drawPile.length > 2 && (
                          <span className="f7d-deck-layer layer-3" aria-hidden="true">
                            <PlayingCard card={deckBackCard} faceDown size="sm" />
                          </span>
                        )}
                        {state.drawPile.length > 1 && (
                          <span className="f7d-deck-layer layer-2" aria-hidden="true">
                            <PlayingCard card={deckBackCard} faceDown size="sm" />
                          </span>
                        )}
                        <span className="f7d-deck-top">
                          <PlayingCard card={deckBackCard} faceDown size="sm" />
                        </span>
                        <span className="f7d-deck-count-badge mono">
                          {state.drawPile.length}
                        </span>
                      </button>

                      {/* 3D Flip Reveal Card */}
                      {state.lastDrawnCard ? (
                        <div
                          key={`${state.roundNumber}-${state.drawPile.length}-${state.discardPile.length}-${state.lastDrawnCard.id}`}
                          className="f7d-flip-reveal-wrap"
                        >
                          <div className="f7d-flip-card-3d">
                            <div className="f7d-flip-face f7d-flip-front">
                              <PlayingCard
                                card={state.lastDrawnCard}
                                size="sm"
                                highlighted
                              />
                            </div>
                            <div
                              className="f7d-flip-face f7d-flip-back"
                              aria-hidden="true"
                            >
                              <PlayingCard
                                card={deckBackCard}
                                faceDown
                                size="sm"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="f7d-reveal-placeholder">
                          <Sparkles size={16} />
                        </div>
                      )}
                    </div>

                    {/* Side-by-Side Hit / Stay Controls (zero vertical overlap with bottom hand dock!) */}
                    <div className="f7d-side-controls">
                      {turnCanControl ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm f7d-ctrl-btn"
                            disabled={saving}
                            onClick={() => triggerHit(state)}
                          >
                            <Play size={15} />
                            <span>Noch eine!</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm f7d-ctrl-btn"
                            disabled={saving}
                            onClick={() => {
                              const next = applyDigitalStay(
                                state,
                                match.playerIds,
                                config,
                                nameOf
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            <Hand size={15} />
                            <span>Stopp</span>
                          </button>
                        </>
                      ) : (
                        <div className="sb-table-toast">
                          Am Zug: <strong>{nameOf(activeTurnPlayerId)}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {state.eventLog[0] && (
                    <div className="sb-table-toast">{state.eventLog[0]}</div>
                  )}
                </div>
              )}
            </div>

            {/* BOTTOM DOCK: YOUR OWN PROMINENT FLIP 7 TABLE ROW */}
            <div className="sb-zone-bottom">
              {mySeat && bottomPlayerId && (
                <div
                  data-seat-drop-id={selfDragProps?.['data-seat-drop-id']}
                  onPointerDown={selfDragProps?.onPointerDown}
                  onContextMenu={selfDragProps?.onContextMenu}
                  className={`f7d-my-dock ${
                    state.phase === 'playing' &&
                    !pendingAction &&
                    activeTurnPlayerId === bottomPlayerId
                      ? 'is-turn'
                      : ''
                  } ${selfDragProps?.className ?? ''}`}
                  title="Kurz gedrückt halten & auf einen anderen Platz ziehen zum Tauschen"
                >
                  <div className="f7d-my-dock-head">
                    <div className="player-ident" style={{ gap: 6 }}>
                      {seatDrag.enabled && (
                        <GripVertical size={12} style={{ opacity: 0.72 }} />
                      )}
                      <PlayerAvatarDot
                        playerId={bottomPlayerId}
                        players={players}
                        name={nameOf(bottomPlayerId)}
                        color={colorOf(
                          bottomPlayerId,
                          match.playerIds.indexOf(bottomPlayerId)
                        )}
                        size={20}
                      />
                      <StyledPlayerName
                        playerId={bottomPlayerId}
                        players={players}
                        name={nameOf(bottomPlayerId)}
                        as="strong"
                      />
                      <span className="f7d-my-status-chip">
                        {mySeat.status === 'flip7'
                          ? '✨ FLIP 7'
                          : mySeat.status === 'busted'
                          ? 'Verzockt'
                          : mySeat.status === 'stayed'
                          ? 'Stopp'
                          : `${mySeat.numberCards.length}/7`}
                      </span>
                      {mySeat.hasSecondChance && (
                        <span className="f7d-my-status-chip is-good">
                          <Shield size={10} /> 2. Chance
                        </span>
                      )}
                      {mySeat.hasGiftCard && (
                        <span className="f7d-my-status-chip is-gold">
                          <Gift size={10} /> +10
                        </span>
                      )}
                      {mySeat.pendingGiftWraps > 0 && (
                        <span className="f7d-my-status-chip">
                          <Gift size={10} /> Papier ({mySeat.pendingGiftWraps}×)
                        </span>
                      )}
                    </div>
                    <span className="mono" style={{ fontSize: '0.78rem' }}>
                      Rd: <strong>+{myLivePts}</strong> · Σ{' '}
                      <strong>{myTotalPts}</strong>
                    </span>
                  </div>

                  <div className="f7d-my-cards-scroll">
                    {mySeat.numberCards.length === 0 &&
                    mySeat.modifierCards.length === 0 ? (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        Noch keine Karten.
                      </span>
                    ) : (
                      <div className="f7d-my-cards-row">
                        {mySeat.numberCards.map((c) => {
                          const isNewest =
                            state.lastDrawnCard?.id === c.id &&
                            state.lastDrawnByPlayerId === bottomPlayerId;
                          return (
                            <PlayingCard
                              key={c.id}
                              card={c}
                              size="sm"
                              faceDown={mySeat.status === 'busted'}
                              highlighted={isNewest}
                              className={isNewest ? 'f7d-card-land' : ''}
                            />
                          );
                        })}
                        {mySeat.modifierCards.map((c) => {
                          const isNewest =
                            state.lastDrawnCard?.id === c.id &&
                            state.lastDrawnByPlayerId === bottomPlayerId;
                          return (
                            <PlayingCard
                              key={c.id}
                              card={c}
                              size="sm"
                              faceDown={
                                mySeat.status === 'busted' &&
                                !(isVengeance && config.difficulty === 'hard')
                              }
                              highlighted={isNewest}
                              className={isNewest ? 'f7d-card-land' : ''}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }}
    </CardTableShell>
  );
};
