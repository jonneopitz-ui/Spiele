import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Coffee,
  Crown,
  GripVertical,
  Hand,
  Layers,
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
  TrickArena,
  buildSeatEdgeMap,
  distributeOpponentSeats,
  loadSavedTableSeat,
  swapPlayerIdsInOrder,
  useSeatDragSwap,
  type GermanDeckCardSpec,
  type TableSeatIdentity,
  type TrickPlayEntry,
} from '../../core/cardEngine';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, RoundRecord } from '../../core/types';
import {
  SKAT_BID_VALUES,
  SKAT_GERMAN_GAME_OPTIONS,
  advanceSkatAfterTrick,
  applySkatBidAction,
  chooseSkatPickup,
  createSkatDigitalRoundState,
  formatGermanCardShort,
  formatSkatGameLabel,
  getLegalSkatPlayableIds,
  playSkatCard,
  scoreDigitalSkatRound,
  submitSkatDeclaration,
  submitSkatDiscard,
} from './digitalEngine';
import { evaluateSkatMatch, getNextDealerId } from './scoring';
import type {
  SkatConfig,
  SkatDigitalState,
  SkatGameType,
  SkatRoundData,
} from './types';

const GERMAN_BACK_SPEC: GermanDeckCardSpec = {
  deck: 'german',
  id: 'skat-german-back',
  suit: 'eichel',
  rank: 'A',
};

export const SkatDigitalMatchView: React.FC<
  MatchViewProps<SkatConfig, SkatRoundData>
> = ({ match, players, onSaveMatch, onBack, onRematch }) => {
  const config = match.config;
  const state = config.digitalState;

  const [seat, setSeat] = useState<TableSeatIdentity | null>(() =>
    loadSavedTableSeat(match.id)
  );
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [draftGameType, setDraftGameType] = useState<SkatGameType>('kreuz');
  const [draftSchneider, setDraftSchneider] = useState(false);
  const [draftSchwarz, setDraftSchwarz] = useState(false);
  const [draftOuvert, setDraftOuvert] = useState(false);
  const [passPhoneRevealedFor, setPassPhoneRevealedFor] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const evaluation = useMemo(() => evaluateSkatMatch(match), [match]);

  // Auto-initialize Hand 1 on first open
  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current) return;
    initRef.current = true;
    const fresh = createSkatDigitalRoundState({
      allPlayerIds: match.playerIds,
      dealerId: config.currentDealerId,
      pausedPlayerIds: config.pausedPlayerIds,
      roundNumber: 1,
      lastCommittedRoundNumber: 0,
      nameOf,
    });
    const updated: Match<SkatConfig, SkatRoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: {
        ...config,
        currentDealerId: fresh.seats.dealerId,
        digitalState: fresh,
      },
    };
    void onSaveMatch(updated);
  }, [state, match, config, onSaveMatch]);

  const activeActorId = state ? state.activePlayerId : '';
  const turnSig = state
    ? `${state.roundNumber}:${state.phase}:${state.currentTrickNumber}:${activeActorId}:${state.currentTrick.length}:${state.currentBid}:${state.biddingTurnRole}`
    : '';
  const prevSigRef = useRef(turnSig);
  useEffect(() => {
    if (prevSigRef.current !== turnSig) {
      prevSigRef.current = turnSig;
      setSelectedCardIds([]);
      setPassPhoneRevealedFor(null);
      if (state?.phase === 'declare') {
        setDraftSchneider(false);
        setDraftSchwarz(false);
        setDraftOuvert(false);
      }
    }
  }, [turnSig, state?.phase]);

  const commitDigitalState = async (
    nextState: SkatDigitalState,
    commitRoundNow = false,
    forceFinishMatch = false
  ) => {
    setSaving(true);
    try {
      let nextRounds: RoundRecord<SkatRoundData>[] = match.rounds;
      const workingState = { ...nextState };

      if (
        commitRoundNow &&
        workingState.lastCommittedRoundNumber < workingState.roundNumber
      ) {
        const { scores, data } = scoreDigitalSkatRound(
          workingState,
          match.playerIds,
          nameOf
        );
        const rec: RoundRecord<SkatRoundData> = {
          id: createId(),
          roundNumber: match.rounds.length + 1,
          timestamp: Date.now(),
          scores,
          data,
        };
        nextRounds = [...match.rounds, rec];
        workingState.lastCommittedRoundNumber = workingState.roundNumber;
      }

      const draftMatch: Match<SkatConfig, SkatRoundData> = {
        ...match,
        rounds: nextRounds,
        updatedAt: Date.now(),
        config: {
          ...config,
          currentDealerId: workingState.seats.dealerId,
          digitalState: workingState,
        },
      };
      const nextEval = evaluateSkatMatch(draftMatch);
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
          currentDealerId: workingState.seats.dealerId,
          digitalState: workingState,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  // Auto-commit round result when entering round_summary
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

  const sortedStandings = useMemo(
    () =>
      [...match.playerIds].sort(
        (a, b) => (evaluation.totals[b] ?? 0) - (evaluation.totals[a] ?? 0)
      ),
    [match.playerIds, evaluation.totals]
  );

  const pausedIds = config.pausedPlayerIds ?? [];
  const pausedSet = useMemo(() => new Set(pausedIds), [pausedIds]);

  const handleTogglePausePlayer = async (pid: string) => {
    if (saving) return;
    const isCurrentlyPaused = pausedSet.has(pid);
    const activeAfter = match.playerIds.filter((id) =>
      id === pid ? isCurrentlyPaused : !pausedSet.has(id)
    );
    if (!isCurrentlyPaused && activeAfter.length < 3) return;

    const nextPaused = isCurrentlyPaused
      ? pausedIds.filter((id) => id !== pid)
      : [...pausedIds, pid];

    setSaving(true);
    try {
      await onSaveMatch({
        ...match,
        updatedAt: Date.now(),
        config: {
          ...config,
          pausedPlayerIds: nextPaused,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSwapSeats = async (playerA: string, playerB: string) => {
    if (saving) return;
    const nextOrder = swapPlayerIdsInOrder(match.playerIds, playerA, playerB);
    if (nextOrder.every((id, i) => id === match.playerIds[i])) return;
    setSaving(true);
    try {
      await onSaveMatch({
        ...match,
        playerIds: nextOrder,
        updatedAt: Date.now(),
      });
    } finally {
      setSaving(false);
    }
  };

  const currentBottomSeatId =
    seat?.kind === 'player'
      ? seat.playerId
      : seat?.kind === 'pass_phone'
      ? activeActorId || null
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

  const scoreboardDrawer = (
    <div className="stack-md">
      <div className="scoreboard-list">
        {sortedStandings.map((pid, rIdx) => {
          const sc = evaluation.totals[pid] ?? 0;
          const isLead = rIdx === 0 && match.rounds.length > 0;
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
              <strong className={`mono score-big ${sc < 0 ? 'neg-text' : ''}`}>
                {sc}
              </strong>
            </div>
          );
        })}
      </div>

      {match.rounds.length > 0 && (
        <ScoreLineChart match={match} players={players} />
      )}
    </div>
  );

  const myOwnPlayerId = seat?.kind === 'player' ? seat.playerId : null;
  const activeNonPausedCount = match.playerIds.filter(
    (id) => !pausedSet.has(id)
  ).length;
  const myOwnPaused = myOwnPlayerId !== null && pausedSet.has(myOwnPlayerId);
  const myOwnCantPause = !myOwnPaused && activeNonPausedCount <= 3;

  const tableDrawer = (
    <div className="stack-sm">
      {myOwnPlayerId !== null && (
        <button
          type="button"
          className={`btn btn-full ${
            myOwnPaused ? 'btn-primary' : 'btn-secondary'
          }`}
          disabled={saving || myOwnCantPause}
          onClick={() => void handleTogglePausePlayer(myOwnPlayerId)}
        >
          <Coffee size={16} />
          <span>
            {myOwnPaused
              ? 'Ich bin wieder da (ab nächstem Spiel)'
              : 'Ich mache Pause'}
          </span>
        </button>
      )}

      <div className="section-row-head">
        <span className="field-label" style={{ marginBottom: 0 }}>
          Alle Personen &amp; Sitzfolge
        </span>
        <span className="muted-xs">Mind. 3 aktiv</span>
      </div>

      <span className="muted-xs">
        Du kannst Plätze direkt am Tisch per <strong>Halten &amp; Ziehen</strong> tauschen – oder hier per Pfeile und Pause steuern.
      </span>

      <div className="stack-xs">
        {match.playerIds.map((pid, idx) => {
          const isPaused = pausedSet.has(pid);
          const inRunningHand = Boolean(state?.activeOrder.includes(pid));
          const cantPause = !isPaused && activeNonPausedCount <= 3;

          return (
            <div key={pid} className="sb-pause-row">
              <div className="player-ident" style={{ gap: 7, minWidth: 0 }}>
                <PlayerAvatarDot
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  color={colorOf(pid, idx)}
                  size={20}
                />
                <div style={{ minWidth: 0 }}>
                  <StyledPlayerName
                    playerId={pid}
                    players={players}
                    name={nameOf(pid)}
                    as="strong"
                  />
                  <span className="muted-xs block">
                    {isPaused
                      ? inRunningHand
                        ? 'Pausiert ab nächstem Spiel'
                        : 'Pausiert'
                      : inRunningHand
                      ? 'Spielt gerade'
                      : 'Am Tisch (ab nächstem Spiel)'}
                  </span>
                </div>
              </div>

              <div className="row-actions" style={{ gap: 4, flexShrink: 0 }}>
                <button
                  type="button"
                  className="mini-icon-btn"
                  disabled={saving || idx === 0}
                  aria-label="Einen Platz nach vorne"
                  onClick={() => {
                    if (idx > 0) {
                      void handleSwapSeats(pid, match.playerIds[idx - 1]);
                    }
                  }}
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className="mini-icon-btn"
                  disabled={saving || idx === match.playerIds.length - 1}
                  aria-label="Einen Platz nach hinten"
                  onClick={() => {
                    if (idx < match.playerIds.length - 1) {
                      void handleSwapSeats(pid, match.playerIds[idx + 1]);
                    }
                  }}
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    isPaused ? 'btn-primary' : 'btn-secondary'
                  }`}
                  style={{ minHeight: 28, padding: '3px 8px' }}
                  disabled={saving || cantPause}
                  onClick={() => void handleTogglePausePlayer(pid)}
                >
                  <Coffee size={12} />
                  <span>{isPaused ? 'Wieder da' : 'Pause'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <CardTableShell
      title="Skat"
      tableTheme="german"
      subtitle={
        state
          ? `Spiel ${state.roundNumber} · ${formatSkatGameLabel(
              state.gameType,
              state.isRamsch
            )}`
          : 'Altenburger Blatt'
      }
      match={match}
      players={players}
      seat={seat}
      onSelectSeat={setSeat}
      onBack={onBack}
      scoreboardDrawer={scoreboardDrawer}
      tableDrawer={tableDrawer}
      pausedCount={pausedIds.length}
    >
      {({ seat: activeSeat, privacyVeil }) => {
        if (!state) {
          return (
            <div className="sb-zone-center">
              <div className="sb-table-overlay-card" style={{ textAlign: 'center' }}>
                32 Altenburger Karten werden gemischt &amp; ausgeteilt…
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
            ? activeActorId || null
            : null;

        const isViewerPlaying =
          viewingPlayerId !== null &&
          state.activeOrder.includes(viewingPlayerId);

        const needsPassPhoneGate =
          activeSeat.kind === 'pass_phone' &&
          viewingPlayerId !== null &&
          passPhoneRevealedFor !== viewingPlayerId &&
          state.phase !== 'trick_review' &&
          state.phase !== 'round_summary' &&
          !isFinished;

        const myHand =
          viewingPlayerId !== null && isViewerPlaying
            ? state.hands[viewingPlayerId] ?? []
            : [];

        // Show all players currently seated at the table (active + sitting-out + returning from pause)
        // in live match.playerIds order so returning players can sit down & be dragged to their real spot!
        const tableOrder = match.playerIds.filter(
          (pid) => !pausedSet.has(pid) || state.activeOrder.includes(pid)
        );
        const viewerAtTable =
          viewingPlayerId !== null && tableOrder.includes(viewingPlayerId);
        const distributed = distributeOpponentSeats(
          tableOrder,
          viewerAtTable ? viewingPlayerId : null
        );
        const seatEdges = buildSeatEdgeMap(
          tableOrder,
          viewerAtTable ? viewingPlayerId : null
        );

        const isMyTurn =
          viewingPlayerId !== null &&
          activeActorId === viewingPlayerId &&
          !needsPassPhoneGate;

        const isMyDiscardTurn = state.phase === 'skat_discard' && isMyTurn;
        const isMyPlayTurn = state.phase === 'playing' && isMyTurn;

        const playableIds = isMyPlayTurn
          ? getLegalSkatPlayableIds(
              myHand,
              state.currentTrick,
              state.gameType,
              state.isRamsch
            )
          : isMyDiscardTurn
          ? myHand.map((c) => c.id)
          : [];

        const handleToggleCard = (cardId: string) => {
          if (isMyDiscardTurn) {
            setSelectedCardIds((prev) => {
              if (prev.includes(cardId)) {
                return prev.filter((id) => id !== cardId);
              }
              if (prev.length >= 2) {
                return [prev[1], cardId];
              }
              return [...prev, cardId];
            });
            return;
          }
          if (!isMyPlayTurn) return;
          setSelectedCardIds((prev) => (prev[0] === cardId ? [] : [cardId]));
        };

        const activeTrickPlays =
          state.completedTrick?.cards ?? state.currentTrick;
        const trickEntries: TrickPlayEntry<GermanDeckCardSpec>[] =
          activeTrickPlays.map((p) => ({
            playerId: p.playerId,
            card: p.card,
          }));

        const seatRoleName = (pid: string): string => {
          if (pid === state.soloPlayerId) return 'Alleinspiel';
          if (pid === state.seats.vorhandId) return 'Vorhand';
          if (pid === state.seats.mittelhandId) return 'Mittelhand';
          return 'Hinterhand';
        };

        const renderOpponent = (pid: string) => {
          const isPlayingThisHand = state.activeOrder.includes(pid);
          const handCards = isPlayingThisHand ? state.hands[pid] ?? [] : [];
          const isTurn =
            isPlayingThisHand &&
            !isFinished &&
            state.phase !== 'trick_review' &&
            state.phase !== 'round_summary' &&
            state.activePlayerId === pid;
          const showOuvertHand =
            isPlayingThisHand &&
            state.ouvert &&
            state.soloPlayerId === pid &&
            (state.phase === 'playing' || state.phase === 'trick_review');
          const willPauseNext = pausedSet.has(pid) && isPlayingThisHand;
          const statusLbl = !isPlayingThisHand
            ? 'Ab nächstem Spiel'
            : willPauseNext
            ? `${seatRoleName(pid)} · Pause`
            : seatRoleName(pid);

          return (
            <OpponentSeatBadge
              key={pid}
              playerId={pid}
              players={players}
              name={nameOf(pid)}
              color={colorOf(pid, match.playerIds.indexOf(pid))}
              isTurn={isTurn}
              dimmed={!isPlayingThisHand}
              highlightTone={pid === state.soloPlayerId ? 'gold' : 'normal'}
              statusLabel={statusLbl}
              scoreLabel={isPlayingThisHand ? `${state.eyesWon[pid] ?? 0} Aug.` : undefined}
              hiddenCardCount={
                !isPlayingThisHand || showOuvertHand ? undefined : handCards.length
              }
              cardBackSpec={
                !isPlayingThisHand || showOuvertHand ? undefined : GERMAN_BACK_SPEC
              }
              openCards={showOuvertHand ? handCards : undefined}
              openCardsFaceDown={false}
              compact={tableOrder.length >= 5}
              seatDrag={seatDrag}
            />
          );
        };

        const candidateBidValue =
          SKAT_BID_VALUES[state.nextBidIndex] ?? 240;

        const roundSummaryPreview =
          state.phase === 'round_summary'
            ? scoreDigitalSkatRound(state, match.playerIds, nameOf)
            : null;

        const selectedSingleCard =
          selectedCardIds.length === 1
            ? myHand.find((c) => c.id === selectedCardIds[0]) ?? null
            : null;

        const selfDragProps =
          viewingPlayerId !== null && viewerAtTable
            ? seatDrag.getSelfSeatProps(viewingPlayerId, nameOf(viewingPlayerId))
            : null;

        return (
          <div
            className={`sb-table-board ${
              seatDrag.isTableRotating ? 'is-table-rotating' : ''
            }`}
          >
            <SeatDragOverlay controller={seatDrag} nameOf={nameOf} />
            {/* TOP / LEFT / RIGHT OPPONENTS */}
            <div className="sb-zone-top">{distributed.top.map(renderOpponent)}</div>
            <div className="sb-zone-left">
              {distributed.left.map(renderOpponent)}
            </div>
            <div className="sb-zone-right">
              {distributed.right.map(renderOpponent)}
            </div>

            {/* CENTER TABLETOP */}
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
                        {match.rounds.length} Spiele · Höchststand:{' '}
                        {evaluation.maxScore} Pkt.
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
                      <span>Neue Liste</span>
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

              {/* 2. Pass-the-Phone Anti-Spoiler Gate */}
              {needsPassPhoneGate && viewingPlayerId !== null && (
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
                    <span>Blatt anzeigen</span>
                  </button>
                </div>
              )}

              {/* 3. REIZEN (Bidding) */}
              {!isFinished &&
                state.phase === 'bidding' &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="section-row-head">
                      <strong>Reizen (Spiel {state.roundNumber})</strong>
                      <span className="tag tag-gold mono">
                        {state.currentBid > 0
                          ? `Aktuell: ${state.currentBid}`
                          : 'Noch kein Gebot'}
                      </span>
                    </div>

                    <div className="skatd-skat-pair">
                      <PlayingCard card={GERMAN_BACK_SPEC} faceDown size="xs" />
                      <PlayingCard card={GERMAN_BACK_SPEC} faceDown size="xs" />
                      <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                        {state.biddingStage === 'vh_solo_18'
                          ? `${nameOf(state.seats.vorhandId)}: 18 reizen oder Ramsch?`
                          : state.biddingTurnRole === 'asker'
                          ? `${nameOf(state.bidAskerId)} sagt ${nameOf(state.bidResponderId)} an`
                          : `${nameOf(state.bidResponderId)} hört ${candidateBidValue} von ${nameOf(state.bidAskerId)}`}
                      </span>
                    </div>

                    {isMyTurn && viewingPlayerId !== null ? (
                      <div className="inline-form">
                        {state.biddingStage === 'vh_solo_18' ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1.3 }}
                            disabled={saving}
                            onClick={() => {
                              const next = applySkatBidAction(
                                state,
                                viewingPlayerId,
                                'bid',
                                nameOf
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            <Play size={14} />
                            <span>18 reizen</span>
                          </button>
                        ) : state.biddingTurnRole === 'asker' ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1.3 }}
                            disabled={saving}
                            onClick={() => {
                              const next = applySkatBidAction(
                                state,
                                viewingPlayerId,
                                'bid',
                                nameOf
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            <Play size={14} />
                            <span>{candidateBidValue} reizen</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1.3 }}
                            disabled={saving}
                            onClick={() => {
                              const next = applySkatBidAction(
                                state,
                                viewingPlayerId,
                                'hold',
                                nameOf
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            <Check size={14} />
                            <span>Ja ({candidateBidValue} halten)</span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ flex: 1 }}
                          disabled={saving}
                          onClick={() => {
                            const next = applySkatBidAction(
                              state,
                              viewingPlayerId,
                              'pass',
                              nameOf
                            );
                            void commitDigitalState(next);
                          }}
                        >
                          <SkipForward size={14} />
                          <span>
                            {state.biddingStage === 'vh_solo_18'
                              ? 'Passen (Ramsch)'
                              : 'Passen'}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        Warte auf <strong>{nameOf(state.activePlayerId)}</strong>…
                      </span>
                    )}
                  </div>
                )}

              {/* 4. SKAT DECISION (Aufnehmen vs Hand) */}
              {!isFinished &&
                state.phase === 'skat_decision' &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="section-row-head">
                      <strong>Skat aufnehmen?</strong>
                      <span className="tag tag-gold mono">
                        Reizwert {state.currentBid}
                      </span>
                    </div>
                    {isMyTurn && viewingPlayerId !== null ? (
                      <div className="inline-form">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ flex: 1 }}
                          disabled={saving}
                          onClick={() => {
                            const next = chooseSkatPickup(
                              state,
                              viewingPlayerId,
                              true,
                              nameOf
                            );
                            void commitDigitalState(next);
                          }}
                        >
                          <Layers size={15} />
                          <span>Skat aufnehmen</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ flex: 1 }}
                          disabled={saving}
                          onClick={() => {
                            const next = chooseSkatPickup(
                              state,
                              viewingPlayerId,
                              false,
                              nameOf
                            );
                            void commitDigitalState(next);
                          }}
                        >
                          <Hand size={15} />
                          <span>Hand spielen</span>
                        </button>
                      </div>
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        <strong>{nameOf(state.soloPlayerId ?? '')}</strong> entscheidet über den Skat…
                      </span>
                    )}
                  </div>
                )}

              {/* 5. SKAT DISCARD (Drücken) */}
              {!isFinished &&
                state.phase === 'skat_discard' &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <strong>2 Karten in den Skat drücken</strong>
                    {isMyDiscardTurn && viewingPlayerId !== null ? (
                      <>
                        <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                          Wähle unten aus deinen 12 Karten genau 2 Karten zum Drücken:
                        </span>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm btn-full"
                          disabled={saving || selectedCardIds.length !== 2}
                          onClick={() => {
                            const next = submitSkatDiscard(
                              state,
                              viewingPlayerId,
                              selectedCardIds,
                              nameOf
                            );
                            setSelectedCardIds([]);
                            void commitDigitalState(next);
                          }}
                        >
                          <Check size={15} />
                          <span>{selectedCardIds.length}/2 Karten drücken</span>
                        </button>
                      </>
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        <strong>{nameOf(state.soloPlayerId ?? '')}</strong> drückt 2 Karten…
                      </span>
                    )}
                  </div>
                )}

              {/* 6. SPIELANSAGE (Declare Game Type) */}
              {!isFinished &&
                state.phase === 'declare' &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="section-row-head">
                      <strong>Spiel ansagen</strong>
                      <span className="tag tag-gold mono">
                        Reizwert {state.currentBid}
                        {state.isHandGame ? ' · Hand' : ''}
                      </span>
                    </div>

                    {isMyTurn && viewingPlayerId !== null ? (
                      <div className="stack-xs">
                        <div className="skatd-game-grid">
                          {SKAT_GERMAN_GAME_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              className={`skatd-game-btn ${
                                draftGameType === opt.id ? 'selected' : ''
                              }`}
                              style={{ borderColor: opt.color }}
                              onClick={() => setDraftGameType(opt.id)}
                            >
                              <strong>{opt.shortLabel}</strong>
                              <span className="mono" style={{ fontSize: '0.68rem', opacity: 0.85 }}>
                                ×{opt.base}
                              </span>
                            </button>
                          ))}
                        </div>

                        <div className="chip-row">
                          {draftGameType !== 'null' && state.isHandGame && (
                            <>
                              <button
                                type="button"
                                className={`pill-btn ${draftSchneider ? 'active' : ''}`}
                                onClick={() => setDraftSchneider((v) => !v)}
                              >
                                Schneider ang.
                              </button>
                              <button
                                type="button"
                                className={`pill-btn ${draftSchwarz ? 'active' : ''}`}
                                onClick={() => {
                                  setDraftSchwarz((v) => {
                                    if (!v) setDraftSchneider(true);
                                    return !v;
                                  });
                                }}
                              >
                                Schwarz ang.
                              </button>
                            </>
                          )}
                          {(draftGameType === 'null' || state.isHandGame) && (
                            <button
                              type="button"
                              className={`pill-btn ${draftOuvert ? 'active' : ''}`}
                              onClick={() => setDraftOuvert((v) => !v)}
                            >
                              Ouvert
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          className="btn btn-primary btn-sm btn-full"
                          disabled={saving}
                          onClick={() => {
                            const next = submitSkatDeclaration(
                              state,
                              viewingPlayerId,
                              {
                                gameType: draftGameType,
                                schneiderAnnounced: draftSchneider,
                                schwarzAnnounced: draftSchwarz,
                                ouvert: draftOuvert,
                              },
                              nameOf
                            );
                            void commitDigitalState(next);
                          }}
                        >
                          <Play size={15} />
                          <span>
                            {formatSkatGameLabel(draftGameType, false)} starten
                          </span>
                        </button>
                      </div>
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        <strong>{nameOf(state.soloPlayerId ?? '')}</strong> sagt das Spiel an…
                      </span>
                    )}
                  </div>
                )}

              {/* 7. ACTIVE TRICK PLAY & TRICK REVIEW */}
              {!isFinished &&
                (state.phase === 'playing' || state.phase === 'trick_review') &&
                !needsPassPhoneGate && (
                  <div className="skatd-felt-center">
                    <div className="skatd-status-pills">
                      <span className="skatd-pill">
                        {formatSkatGameLabel(state.gameType, state.isRamsch)}
                        {state.isHandGame ? ' · Hand' : ''}
                        {state.ouvert ? ' · Ouvert' : ''}
                      </span>
                      {state.soloPlayerId && (
                        <span className="skatd-pill">
                          Solo: {nameOf(state.soloPlayerId)}
                        </span>
                      )}
                      <span className="skatd-pill mono">
                        Stich {state.currentTrickNumber}/10
                      </span>
                    </div>

                    <TrickArena
                      entries={trickEntries}
                      nameOf={nameOf}
                      seatEdges={seatEdges}
                      winnerPlayerId={state.completedTrick?.winnerId ?? null}
                      emptyPrompt={`${nameOf(state.trickLeadPlayerId)} spielt an…`}
                      cardSize="sm"
                    />

                    {state.phase === 'trick_review' && state.completedTrick && (
                      <div className="skatd-review-bar">
                        <span className="sb-table-toast">
                          ✨ {nameOf(state.completedTrick.winnerId)} holt{' '}
                          {state.completedTrick.eyes} Augen!
                        </span>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={saving}
                          onClick={() => {
                            const next = advanceSkatAfterTrick(state, nameOf);
                            void commitDigitalState(next);
                          }}
                        >
                          <Play size={14} />
                          <span>
                            {state.currentTrickNumber >= 10 ||
                            (!state.isRamsch &&
                              state.gameType === 'null' &&
                              state.soloPlayerId !== null &&
                              (state.tricksWon[state.soloPlayerId] ?? 0) > 0)
                              ? 'Spiel abrechnen'
                              : 'Nächster Stich →'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

              {/* 8. ROUND SUMMARY */}
              {!isFinished &&
                state.phase === 'round_summary' &&
                roundSummaryPreview && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="section-row-head">
                      <strong>Spiel {state.roundNumber} abgerechnet</strong>
                      {evaluation.goalReached && (
                        <span className="tag tag-gold">
                          <Sparkles size={11} /> Ziel erreicht
                        </span>
                      )}
                    </div>

                    <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                      {roundSummaryPreview.data.summaryText}
                    </span>

                    <div className="skatd-summary-chips">
                      {state.activeOrder.map((pid) => {
                        const delta = roundSummaryPreview.scores[pid] ?? 0;
                        return (
                          <div key={pid} className="skatd-summary-chip">
                            <strong>{nameOf(pid)}</strong>
                            <span className="muted-xs mono">
                              {state.eyesWon[pid] ?? 0}A
                            </span>
                            {delta !== 0 && (
                              <strong
                                className={`mono ${
                                  delta > 0 ? 'pos-text' : 'neg-text'
                                }`}
                              >
                                {delta > 0 ? `+${delta}` : delta}
                              </strong>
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
                          const nextDealer = getNextDealerId(
                            match.playerIds,
                            state.seats.dealerId,
                            config.pausedPlayerIds
                          );
                          const next = createSkatDigitalRoundState({
                            allPlayerIds: match.playerIds,
                            dealerId: nextDealer,
                            pausedPlayerIds: config.pausedPlayerIds,
                            roundNumber: state.roundNumber + 1,
                            lastCommittedRoundNumber:
                              state.lastCommittedRoundNumber,
                            nameOf,
                          });
                          void commitDigitalState(next);
                        }}
                      >
                        <Play size={15} />
                        <span>Spiel {state.roundNumber + 1}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={saving}
                        onClick={() => {
                          if (
                            window.confirm(
                              'Diese Skat-Liste jetzt beenden und die Sieger:innen festlegen?'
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

            {/* BOTTOM DOCK: OWN HAND FAN & PLAY BUTTON */}
            <div className="sb-zone-bottom">
              {isMyPlayTurn &&
                viewingPlayerId !== null &&
                selectedSingleCard !== null && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={saving}
                    onClick={() => {
                      const next = playSkatCard(
                        state,
                        viewingPlayerId,
                        selectedSingleCard.id,
                        nameOf
                      );
                      setSelectedCardIds([]);
                      void commitDigitalState(next);
                    }}
                  >
                    <Check size={15} />
                    <span>{formatGermanCardShort(selectedSingleCard)} spielen</span>
                  </button>
                )}

              {!isFinished &&
                viewingPlayerId !== null &&
                !needsPassPhoneGate &&
                state.phase !== 'round_summary' && (
                  <div
                    data-seat-drop-id={selfDragProps?.['data-seat-drop-id']}
                    onPointerDown={selfDragProps?.onPointerDown}
                    onContextMenu={selfDragProps?.onContextMenu}
                    className={`skatd-my-meta-bar ${selfDragProps?.className ?? ''}`}
                    title="Kurz gedrückt halten & auf einen anderen Platz ziehen zum Tauschen"
                  >
                    {seatDrag.enabled && viewerAtTable && (
                      <GripVertical size={12} style={{ opacity: 0.72 }} />
                    )}
                    <strong>{nameOf(viewingPlayerId)}</strong>
                    {isViewerPlaying ? (
                      <>
                        <span>{seatRoleName(viewingPlayerId)}</span>
                        <span className="mono">
                          {state.eyesWon[viewingPlayerId] ?? 0} Aug.
                        </span>
                      </>
                    ) : (
                      <span>Setzt dieses Spiel aus (Zuschauer:in)</span>
                    )}
                    {state.phase === 'playing' && !isMyPlayTurn && (
                      <span style={{ opacity: 0.85 }}>
                        · Am Zug: <strong>{nameOf(state.activePlayerId)}</strong>
                      </span>
                    )}
                  </div>
                )}

              {!isFinished &&
                state.phase !== 'round_summary' &&
                viewingPlayerId !== null &&
                isViewerPlaying &&
                !needsPassPhoneGate &&
                !privacyVeil && (
                  <CardHand
                    cards={myHand}
                    playableIds={
                      isMyPlayTurn || isMyDiscardTurn ? playableIds : undefined
                    }
                    selectedIds={selectedCardIds}
                    onToggleSelect={
                      isMyPlayTurn || isMyDiscardTurn
                        ? handleToggleCard
                        : undefined
                    }
                    disabled={saving}
                    size="md"
                    variant="table"
                    allowPrivacyHide={false}
                    label={`Blatt von ${nameOf(viewingPlayerId)}`}
                  />
                )}

              {privacyVeil && viewingPlayerId !== null && !isFinished && (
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
