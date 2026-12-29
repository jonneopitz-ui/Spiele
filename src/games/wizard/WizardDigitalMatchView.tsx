import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Check,
  Cloud,
  Crown,
  Eye,
  GripVertical,
  Hand,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Wand2,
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
  type TableSeatIdentity,
  type TrickPlayEntry,
  type WizardCardSpec,
  type WizardCardSuit,
} from '../../core/cardEngine';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, RoundRecord } from '../../core/types';
import {
  WIZARD_SUIT_LABELS,
  advanceAfterTrickReview,
  createWizardDigitalRoundState,
  formatWizardCardShort,
  getForbiddenWizardBid,
  getLegalWizardPlayableIds,
  getTrumpLabel,
  getWizardCardPlayPrompt,
  playWizardCard,
  resolveWizardHexeSwap,
  resolveWizardTrumpSelection,
  resolveWizardWolkeAdjust,
  scoreDigitalWizardRound,
  submitWizardBid,
  submitWizardJongleurPick,
} from './digitalEngine';
import {
  WIZARD_TRUMP_SUITS,
  evaluateWizardMatch,
  getEffectiveBid,
} from './scoring';
import type {
  WizardConfig,
  WizardDigitalState,
  WizardRoundData,
  WizardTrickCardPlay,
} from './types';

const WIZARD_BACK_SPEC: WizardCardSpec = {
  deck: 'wizard',
  id: 'wizard-card-back',
  kind: 'wizard',
};

const FOUR_SUITS: readonly { id: WizardCardSuit; label: string; color: string }[] = [
  { id: 'blue', label: 'Blau', color: '#3b82f6' },
  { id: 'red', label: 'Rot', color: '#ef4444' },
  { id: 'green', label: 'Grün', color: '#10b981' },
  { id: 'yellow', label: 'Gelb', color: '#eab308' },
];

function formatDeclaredLabel(play: WizardTrickCardPlay): string | undefined {
  if (play.declaredRole) {
    return play.declaredRole === 'wizard' ? 'als Wizard' : 'als Narr';
  }
  if (play.declaredSuit) {
    return WIZARD_SUIT_LABELS[play.declaredSuit];
  }
  if (
    play.card.kind === 'special' &&
    play.card.specialId === 'vampir' &&
    play.vampirCopiedCard
  ) {
    return `Kopie: ${formatWizardCardShort(play.vampirCopiedCard)}`;
  }
  return undefined;
}

export const WizardDigitalMatchView: React.FC<
  MatchViewProps<WizardConfig, WizardRoundData>
> = ({ match, players, onSaveMatch, onBack, onRematch }) => {
  const config = match.config;
  const state = config.digitalState;

  const [seat, setSeat] = useState<TableSeatIdentity | null>(() =>
    loadSavedTableSeat(match.id)
  );
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [pendingPlayCard, setPendingPlayCard] = useState<WizardCardSpec | null>(
    null
  );
  const [passPhoneRevealedFor, setPassPhoneRevealedFor] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const evaluation = useMemo(() => evaluateWizardMatch(match), [match]);
  const { totals, totalRounds } = evaluation;

  // Auto-initialize Round 1 when opening a fresh digital Wizard match
  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current) return;
    initRef.current = true;
    const fresh = createWizardDigitalRoundState({
      playerIds: match.playerIds,
      config,
      roundNumber: 1,
      lastCommittedRoundNumber: 0,
      nameOf,
    });
    const updated: Match<WizardConfig, WizardRoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: { ...config, digitalState: fresh },
    };
    void onSaveMatch(updated);
  }, [state, match, config, onSaveMatch]);

  const activeActorId = useMemo(() => {
    if (!state) return '';
    if (state.phase === 'werwolf_swap' || state.phase === 'choose_trump') {
      return state.trumpChooserId ?? '';
    }
    if (state.phase === 'wolke_adjust') return state.pendingWolkePlayerId ?? '';
    if (state.phase === 'hexe_swap') return state.pendingHexePlayerId ?? '';
    if (
      state.phase === 'bidding' ||
      state.phase === 'playing' ||
      state.phase === 'jongleur_pass'
    ) {
      return state.activePlayerId;
    }
    return '';
  }, [state]);

  const turnSig = state
    ? `${state.roundNumber}:${state.phase}:${state.currentTrickNumber}:${activeActorId}:${state.currentTrick.length}`
    : '';
  const prevSigRef = useRef(turnSig);
  useEffect(() => {
    if (prevSigRef.current !== turnSig) {
      prevSigRef.current = turnSig;
      setSelectedCardId(null);
      setPendingPlayCard(null);
      setPassPhoneRevealedFor(null);
    }
  }, [turnSig]);

  const commitDigitalState = async (
    nextState: WizardDigitalState,
    commitRoundNow = false
  ) => {
    setSaving(true);
    try {
      let nextRounds: RoundRecord<WizardRoundData>[] = match.rounds;
      const workingState = { ...nextState };

      if (
        commitRoundNow &&
        workingState.lastCommittedRoundNumber < workingState.roundNumber
      ) {
        const { scores, data } = scoreDigitalWizardRound(
          workingState,
          match.playerIds
        );
        const rec: RoundRecord<WizardRoundData> = {
          id: createId(),
          roundNumber: workingState.roundNumber,
          timestamp: Date.now(),
          scores,
          data,
        };
        nextRounds = [...match.rounds, rec];
        workingState.lastCommittedRoundNumber = workingState.roundNumber;
      }

      const draftMatch: Match<WizardConfig, WizardRoundData> = {
        ...match,
        rounds: nextRounds,
        updatedAt: Date.now(),
        config: {
          ...config,
          digitalState: workingState,
        },
      };
      const nextEval = evaluateWizardMatch(draftMatch);
      if (nextEval.isComplete) {
        workingState.phase = 'finished';
      }

      await onSaveMatch({
        ...draftMatch,
        status: nextEval.isComplete ? 'finished' : 'active',
        winnerIds: nextEval.isComplete ? nextEval.winnerIds : [],
        finishedAt: nextEval.isComplete ? Date.now() : undefined,
        config: {
          ...config,
          digitalState: workingState,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  // Auto-commit round result once phase enters round_summary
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

  const sortedStandings = useMemo(
    () =>
      [...match.playerIds].sort(
        (a, b) => (totals[b] ?? 0) - (totals[a] ?? 0)
      ),
    [match.playerIds, totals]
  );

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
          const sc = totals[pid] ?? 0;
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

  return (
    <CardTableShell
      title="Wizard"
      tableTheme="wizard"
      subtitle={
        state
          ? `Rd. ${state.roundNumber}/${totalRounds} · ${getTrumpLabel(state.trumpSuit)}`
          : `0/${totalRounds}`
      }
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
                Wizard-Karten werden gemischt &amp; ausgeteilt…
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

        const needsPassPhoneGate =
          activeSeat.kind === 'pass_phone' &&
          viewingPlayerId !== null &&
          passPhoneRevealedFor !== viewingPlayerId &&
          state.phase !== 'trick_review' &&
          state.phase !== 'round_summary' &&
          !isFinished;

        // Round 1 Forehead Rule ("Hellsehen"): own single card stays face-down, all opponents' cards are shown face-up!
        const isBlindRound1 =
          config.blindRound1 !== false &&
          state.roundNumber === 1 &&
          state.tricksInRound === 1 &&
          !isFinished &&
          state.phase !== 'round_summary';

        const myHand = viewingPlayerId ? state.hands[viewingPlayerId] ?? [] : [];
        const seatOrder = match.playerIds;
        const distributed = distributeOpponentSeats(seatOrder, viewingPlayerId);
        const seatEdges = buildSeatEdgeMap(seatOrder, viewingPlayerId);

        const trumpMeta = WIZARD_TRUMP_SUITS.find(
          (s) => s.id === state.trumpSuit
        );
        const ledMeta = state.ledSuit
          ? WIZARD_TRUMP_SUITS.find((s) => s.id === state.ledSuit)
          : null;

        const bidsVisible =
          !config.hiddenBids || state.phase !== 'bidding';

        const isMyTrumpTurn =
          (state.phase === 'choose_trump' || state.phase === 'werwolf_swap') &&
          viewingPlayerId !== null &&
          state.trumpChooserId === viewingPlayerId &&
          !needsPassPhoneGate;

        const isMyBidTurn =
          state.phase === 'bidding' &&
          viewingPlayerId !== null &&
          !state.bidSubmittedIds.includes(viewingPlayerId) &&
          (config.hiddenBids || state.activePlayerId === viewingPlayerId) &&
          !needsPassPhoneGate;

        const isMyPlayTurn =
          state.phase === 'playing' &&
          viewingPlayerId !== null &&
          state.activePlayerId === viewingPlayerId &&
          !needsPassPhoneGate;

        const isMyWolkeTurn =
          state.phase === 'wolke_adjust' &&
          viewingPlayerId !== null &&
          state.pendingWolkePlayerId === viewingPlayerId &&
          !needsPassPhoneGate;

        const isMyJongleurTurn =
          state.phase === 'jongleur_pass' &&
          viewingPlayerId !== null &&
          !state.jongleurPicks[viewingPlayerId] &&
          !needsPassPhoneGate;

        const isMyHexeTurn =
          state.phase === 'hexe_swap' &&
          viewingPlayerId !== null &&
          state.pendingHexePlayerId === viewingPlayerId &&
          !needsPassPhoneGate;

        const playableCardIds = isMyPlayTurn
          ? getLegalWizardPlayableIds(myHand, state.ledSuit, state.trickOpenFree)
          : isMyJongleurTurn || isMyHexeTurn
          ? myHand.map((c) => c.id)
          : [];

        const handleTapHandCard = (cardId: string) => {
          if (isMyJongleurTurn && viewingPlayerId) {
            setSelectedCardId((prev) => (prev === cardId ? null : cardId));
            return;
          }
          if (isMyHexeTurn && viewingPlayerId) {
            setSelectedCardId((prev) => (prev === cardId ? null : cardId));
            return;
          }
          if (!isMyPlayTurn) return;
          setPendingPlayCard(null);
          setSelectedCardId((prev) => (prev === cardId ? null : cardId));
        };

        const handleConfirmPlayCard = () => {
          if (!viewingPlayerId || !selectedCardId || saving) return;

          if (isMyJongleurTurn) {
            const next = submitWizardJongleurPick(
              state,
              viewingPlayerId,
              selectedCardId,
              state.biddingOrder,
              nameOf
            );
            setSelectedCardId(null);
            void commitDigitalState(next);
            return;
          }

          if (!isMyPlayTurn) return;
          const cardObj = myHand.find((c) => c.id === selectedCardId);
          if (!cardObj) return;

          const prompt = getWizardCardPlayPrompt(cardObj, state.trumpCard);
          if (prompt) {
            setPendingPlayCard(cardObj);
            return;
          }

          const next = playWizardCard(
            state,
            viewingPlayerId,
            selectedCardId,
            state.biddingOrder,
            nameOf
          );
          setSelectedCardId(null);
          void commitDigitalState(next);
        };

        const activeTrickPlays: WizardTrickCardPlay[] =
          state.completedTrick?.cards ?? state.currentTrick;

        const trickEntries: TrickPlayEntry<WizardCardSpec>[] =
          activeTrickPlays.map((p) => ({
            playerId: p.playerId,
            card: p.card,
            declaredLabel: formatDeclaredLabel(p),
          }));

        const hexeSelectableTrickCardIds =
          isMyHexeTurn && selectedCardId && state.completedTrick
            ? state.completedTrick.cards
                .filter(
                  (p) =>
                    !(p.card.kind === 'special' && p.card.specialId === 'hexe')
                )
                .map((p) => p.card.id)
            : undefined;

        const renderOpponent = (pid: string) => {
          const handCount = state.hands[pid]?.length ?? 0;
          const hasBid = state.bidSubmittedIds.includes(pid);
          const effBid = hasBid
            ? getEffectiveBid(state.bids[pid] ?? 0, state.wolkeDeltas[pid] ?? 0)
            : null;
          const won = state.tricksWon[pid] ?? 0;
          const isTurn =
            !isFinished &&
            ((state.phase === 'playing' && state.activePlayerId === pid) ||
              (state.phase === 'bidding' &&
                !config.hiddenBids &&
                state.activePlayerId === pid) ||
              ((state.phase === 'choose_trump' ||
                state.phase === 'werwolf_swap') &&
                state.trumpChooserId === pid) ||
              (state.phase === 'wolke_adjust' &&
                state.pendingWolkePlayerId === pid) ||
              (state.phase === 'hexe_swap' &&
                state.pendingHexePlayerId === pid));

          const statusLabel =
            effBid !== null
              ? bidsVisible
                ? `Stiche ${won}/${effBid}`
                : 'Getippt ✓'
              : pid === state.dealerId
              ? 'Geber:in'
              : 'Wartet';

          const tone =
            effBid !== null && bidsVisible && state.phase !== 'bidding'
              ? won === effBid
                ? 'success'
                : won > effBid
                ? 'danger'
                : 'normal'
              : 'normal';

          const showOpenForeheadCard =
            isBlindRound1 &&
            activeSeat.kind !== 'table' &&
            !needsPassPhoneGate &&
            handCount > 0;

          return (
            <OpponentSeatBadge
              key={pid}
              playerId={pid}
              players={players}
              name={nameOf(pid)}
              color={colorOf(pid, match.playerIds.indexOf(pid))}
              isTurn={isTurn}
              highlightTone={tone}
              statusLabel={statusLabel}
              scoreLabel={`${totals[pid] ?? 0} Pkt.`}
              hiddenCardCount={showOpenForeheadCard ? undefined : handCount}
              cardBackSpec={showOpenForeheadCard ? undefined : WIZARD_BACK_SPEC}
              openCards={showOpenForeheadCard ? state.hands[pid] : undefined}
              openCardsFaceDown={false}
              prominentOpenCards={showOpenForeheadCard}
              compact={match.playerIds.length >= 5}
              seatDrag={seatDrag}
            />
          );
        };

        const myBidVal =
          viewingPlayerId && state.bidSubmittedIds.includes(viewingPlayerId)
            ? getEffectiveBid(
                state.bids[viewingPlayerId] ?? 0,
                state.wolkeDeltas[viewingPlayerId] ?? 0
              )
            : null;
        const myTricksVal = viewingPlayerId
          ? state.tricksWon[viewingPlayerId] ?? 0
          : 0;
        const forbiddenBid =
          viewingPlayerId && isMyBidTurn
            ? getForbiddenWizardBid(state, viewingPlayerId, config)
            : null;

        const roundSummaryPreview =
          state.phase === 'round_summary'
            ? scoreDigitalWizardRound(state, match.playerIds)
            : null;

        const selectedCardObj = selectedCardId
          ? myHand.find((c) => c.id === selectedCardId) ?? null
          : null;

        const selfDragProps =
          viewingPlayerId !== null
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

            {/* CENTER TABLETOP: TRUMP INDICATOR + TRICK ARENA + PHASE OVERLAYS */}
            <div className="sb-zone-center">
              {/* 1. Final Match Victory */}
              {isFinished && (
                <div className="sb-table-overlay-card stack-sm">
                  <div className="player-ident" style={{ gap: 10 }}>
                    <Trophy size={24} className="gold-icon" />
                    <div>
                      <strong style={{ fontSize: '1.05rem' }}>
                        {evaluation.winnerIds.length === 1
                          ? `${nameOf(evaluation.winnerIds[0])} gewinnt!`
                          : 'Geteilter Sieg!'}
                      </strong>
                      <span className="muted-xs block">
                        Alle {totalRounds} Runden beendet ·{' '}
                        {totals[evaluation.winnerIds[0] ?? ''] ?? 0} Punkte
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
                      <span>Revanche</span>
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

              {/* 2. Pass-the-Phone Gate */}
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

              {/* 3. Trump Selection / Werwolf Swap Overlay */}
              {!isFinished &&
                (state.phase === 'choose_trump' ||
                  state.phase === 'werwolf_swap') &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="player-ident" style={{ gap: 7 }}>
                      <Wand2 size={17} className="gold-icon" />
                      <strong>
                        {state.phase === 'werwolf_swap'
                          ? 'Werwolf-Tausch & Trumpfwahl'
                          : 'Trumpffarbe bestimmen'}
                      </strong>
                    </div>

                    {state.trumpCard && (
                      <div className="wizd-trump-preview-row">
                        <PlayingCard card={state.trumpCard} size="xs" highlighted />
                        <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                          {state.phase === 'werwolf_swap'
                            ? `Du tauschst deinen Werwolf gegen ${formatWizardCardShort(state.trumpCard)} und wählst den Trumpf:`
                            : `${formatWizardCardShort(state.trumpCard)} aufgedeckt – wähle die Trumpffarbe:`}
                        </span>
                      </div>
                    )}

                    {isMyTrumpTurn && viewingPlayerId ? (
                      <div className="wizd-suit-btn-row">
                        {FOUR_SUITS.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            disabled={saving}
                            className="wizd-suit-choice-btn"
                            style={{ borderColor: s.color }}
                            onClick={() => {
                              const next = resolveWizardTrumpSelection(
                                state,
                                viewingPlayerId,
                                s.id,
                                state.biddingOrder,
                                nameOf
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            <span
                              className="dot"
                              style={{ backgroundColor: s.color }}
                            />
                            <span>{s.label}</span>
                          </button>
                        ))}
                        {state.phase === 'werwolf_swap' && (
                          <button
                            type="button"
                            disabled={saving}
                            className="wizd-suit-choice-btn"
                            onClick={() => {
                              const next = resolveWizardTrumpSelection(
                                state,
                                viewingPlayerId,
                                'none',
                                state.biddingOrder,
                                nameOf
                              );
                              void commitDigitalState(next);
                            }}
                          >
                            <span>Kein Trumpf</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        Warte auf Trumpfwahl von{' '}
                        <strong>{nameOf(state.trumpChooserId ?? '')}</strong>…
                      </span>
                    )}
                  </div>
                )}

              {/* 4. Bidding Overlay (Plus/Minus Eins enforced!) */}
              {!isFinished &&
                state.phase === 'bidding' &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="section-row-head">
                      <div className="player-ident" style={{ gap: 6 }}>
                        <Sparkles size={15} className="gold-icon" />
                        <strong>
                          Stichvorhersage (Runde {state.roundNumber})
                        </strong>
                      </div>
                      <span
                        className="wizd-trump-pill"
                        style={{
                          borderColor: trumpMeta?.color ?? '#94a3b8',
                        }}
                      >
                        <span
                          className="dot"
                          style={{
                            backgroundColor: trumpMeta?.color ?? '#94a3b8',
                          }}
                        />
                        {trumpMeta?.shortLabel ?? 'Ohne'}
                      </span>
                    </div>

                    {isBlindRound1 && (
                      <div className="wizd-blind-banner">
                        <Eye size={14} />
                        <span>
                          <strong>Stirn-Runde:</strong> Du siehst oben die Karten der anderen – deine eigene bleibt verdeckt!
                        </span>
                      </div>
                    )}

                    {state.trumpCard && (
                      <div className="wizd-trump-preview-row">
                        <PlayingCard card={state.trumpCard} size="xs" />
                        <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                          Trumpfkarte: <strong>{formatWizardCardShort(state.trumpCard)}</strong>
                          {!config.hiddenBids && (
                            <>
                              {' '}· Bisher angesagt:{' '}
                              <strong>
                                {state.bidSubmittedIds.reduce(
                                  (acc, pid) => acc + (state.bids[pid] ?? 0),
                                  0
                                )}
                                /{state.tricksInRound}
                              </strong>
                            </>
                          )}
                        </span>
                      </div>
                    )}

                    {isMyBidTurn && viewingPlayerId ? (
                      <div className="stack-xs">
                        <div className="wizd-bid-grid">
                          {Array.from(
                            { length: state.tricksInRound + 1 },
                            (_, n) => {
                              const isForbidden = forbiddenBid === n;
                              return (
                                <button
                                  key={n}
                                  type="button"
                                  disabled={saving || isForbidden}
                                  className={`wizd-bid-btn mono ${
                                    isForbidden ? 'is-forbidden' : ''
                                  }`}
                                  title={
                                    isForbidden
                                      ? 'Gesperrt: Stichzahl darf nicht aufgehen'
                                      : `${n} Stiche ansagen`
                                  }
                                  onClick={() => {
                                    const next = submitWizardBid(
                                      state,
                                      viewingPlayerId,
                                      n,
                                      config,
                                      nameOf
                                    );
                                    void commitDigitalState(next);
                                  }}
                                >
                                  {isForbidden ? <Ban size={13} /> : n}
                                </button>
                              );
                            }
                          )}
                        </div>
                        {forbiddenBid !== null && (
                          <span className="muted-xs" style={{ color: '#fca5a5' }}>
                            Plus/Minus Eins: <strong>{forbiddenBid}</strong> ist gesperrt (Stichzahl darf nicht aufgehen).
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        {config.hiddenBids
                          ? `Warte auf verdeckte Tipps (${state.bidSubmittedIds.length}/${state.biddingOrder.length})…`
                          : `Am Zug für Vorhersage: ${nameOf(state.activePlayerId)}…`}
                      </span>
                    )}
                  </div>
                )}

              {/* 5. Special Card Play Choice Modal (Gestaltenwandler Role OR Jongleur/Wolke Suit) */}
              {!isFinished &&
                state.phase === 'playing' &&
                pendingPlayCard &&
                viewingPlayerId && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="player-ident" style={{ gap: 8 }}>
                      <PlayingCard card={pendingPlayCard} size="xs" highlighted />
                      <div>
                        <strong>{formatWizardCardShort(pendingPlayCard)}</strong>
                        <span className="muted-xs block" style={{ color: '#cbd5e1' }}>
                          {getWizardCardPlayPrompt(
                            pendingPlayCard,
                            state.trumpCard
                          ) === 'role'
                            ? 'Als Wizard oder als Narr ausspielen?'
                            : 'Welche Farbe soll diese Karte annehmen?'}
                        </span>
                      </div>
                    </div>

                    {getWizardCardPlayPrompt(
                      pendingPlayCard,
                      state.trumpCard
                    ) === 'role' ? (
                      <div className="inline-form">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ flex: 1 }}
                          disabled={saving}
                          onClick={() => {
                            const next = playWizardCard(
                              state,
                              viewingPlayerId,
                              pendingPlayCard.id,
                              state.biddingOrder,
                              nameOf,
                              { declaredRole: 'wizard' }
                            );
                            setPendingPlayCard(null);
                            setSelectedCardId(null);
                            void commitDigitalState(next);
                          }}
                        >
                          Als Wizard (W)
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ flex: 1 }}
                          disabled={saving}
                          onClick={() => {
                            const next = playWizardCard(
                              state,
                              viewingPlayerId,
                              pendingPlayCard.id,
                              state.biddingOrder,
                              nameOf,
                              { declaredRole: 'jester' }
                            );
                            setPendingPlayCard(null);
                            setSelectedCardId(null);
                            void commitDigitalState(next);
                          }}
                        >
                          Als Narr (N)
                        </button>
                      </div>
                    ) : (
                      <div className="wizd-suit-btn-row">
                        {FOUR_SUITS.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            disabled={saving}
                            className="wizd-suit-choice-btn"
                            style={{ borderColor: s.color }}
                            onClick={() => {
                              const next = playWizardCard(
                                state,
                                viewingPlayerId,
                                pendingPlayCard.id,
                                state.biddingOrder,
                                nameOf,
                                { declaredSuit: s.id }
                              );
                              setPendingPlayCard(null);
                              setSelectedCardId(null);
                              void commitDigitalState(next);
                            }}
                          >
                            <span
                              className="dot"
                              style={{ backgroundColor: s.color }}
                            />
                            <span>{s.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              {/* 6. Active Playing / Post-Trick Special / Trick Review Felt Stage */}
              {!isFinished &&
                (state.phase === 'playing' ||
                  state.phase === 'wolke_adjust' ||
                  state.phase === 'jongleur_pass' ||
                  state.phase === 'hexe_swap' ||
                  state.phase === 'trick_review') &&
                !needsPassPhoneGate &&
                !pendingPlayCard && (
                  <div className="wizd-felt-center">
                    {/* Compact Trump & Led-Suit Status Strip */}
                    <div className="wizd-felt-status-row">
                      <span
                        className="wizd-trump-pill"
                        style={{
                          borderColor: trumpMeta?.color ?? '#94a3b8',
                        }}
                      >
                        <span
                          className="dot"
                          style={{
                            backgroundColor: trumpMeta?.color ?? '#94a3b8',
                          }}
                        />
                        Trumpf: {trumpMeta?.shortLabel ?? 'Ohne'}
                      </span>

                      {ledMeta && state.phase === 'playing' && (
                        <span
                          className="wizd-trump-pill"
                          style={{ borderColor: ledMeta.color }}
                        >
                          <span
                            className="dot"
                            style={{ backgroundColor: ledMeta.color }}
                          />
                          Bedienen: {ledMeta.shortLabel}
                        </span>
                      )}

                      <span className="wizd-trump-pill mono">
                        Stich {state.currentTrickNumber}/{state.tricksInRound}
                      </span>
                    </div>

                    {/* Reusable Center Trick Arena */}
                    <TrickArena
                      entries={trickEntries}
                      nameOf={nameOf}
                      seatEdges={seatEdges}
                      winnerPlayerId={state.completedTrick?.winnerId ?? null}
                      nullified={Boolean(state.completedTrick?.bombeNullified)}
                      emptyPrompt={`${nameOf(state.trickLeadPlayerId)} spielt an…`}
                      cardSize="sm"
                      selectableCardIds={hexeSelectableTrickCardIds}
                      onSelectCard={
                        isMyHexeTurn && viewingPlayerId && selectedCardId
                          ? (trickCardId) => {
                              const next = resolveWizardHexeSwap(
                                state,
                                viewingPlayerId,
                                selectedCardId,
                                trickCardId,
                                nameOf
                              );
                              setSelectedCardId(null);
                              void commitDigitalState(next);
                            }
                          : undefined
                      }
                    />

                    {/* Post-trick: Wolke ±1 Choice */}
                    {state.phase === 'wolke_adjust' && (
                      <div className="sb-table-overlay-card stack-xs">
                        <div className="player-ident" style={{ gap: 6 }}>
                          <Cloud size={16} className="gold-icon" />
                          <strong>Wolke: Stichvorhersage ändern</strong>
                        </div>
                        {isMyWolkeTurn && viewingPlayerId ? (
                          <div className="inline-form">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ flex: 1 }}
                              disabled={
                                saving ||
                                (state.bids[viewingPlayerId] ?? 0) +
                                  (state.wolkeDeltas[viewingPlayerId] ?? 0) <=
                                  0
                              }
                              onClick={() => {
                                const next = resolveWizardWolkeAdjust(
                                  state,
                                  viewingPlayerId,
                                  -1,
                                  nameOf
                                );
                                void commitDigitalState(next);
                              }}
                            >
                              Tipp −1
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              style={{ flex: 1 }}
                              disabled={saving}
                              onClick={() => {
                                const next = resolveWizardWolkeAdjust(
                                  state,
                                  viewingPlayerId,
                                  1,
                                  nameOf
                                );
                                void commitDigitalState(next);
                              }}
                            >
                              Tipp +1
                            </button>
                          </div>
                        ) : (
                          <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                            Warte auf Wolke-Wahl von{' '}
                            <strong>
                              {nameOf(state.pendingWolkePlayerId ?? '')}
                            </strong>
                            …
                          </span>
                        )}
                      </div>
                    )}

                    {/* Post-trick: Jongleur Pass Prompt */}
                    {state.phase === 'jongleur_pass' && (
                      <div className="sb-table-toast">
                        {isMyJongleurTurn
                          ? '🤹 Jongleur: Wähle unten 1 Handkarte zum Weitergeben!'
                          : `🤹 Warte auf Weitergabe (${Object.keys(state.jongleurPicks).length}/${match.playerIds.length})…`}
                      </div>
                    )}

                    {/* Post-trick: Hexe Swap Prompt */}
                    {state.phase === 'hexe_swap' && (
                      <div className="sb-table-toast">
                        {isMyHexeTurn
                          ? selectedCardId
                            ? '🧹 Tippe jetzt oben die Karte aus dem Stich an, die du nehmen möchtest!'
                            : '🧹 Hexe: Wähle zuerst unten 1 Handkarte zum Abgeben!'
                          : `🧹 ${nameOf(state.pendingHexePlayerId ?? '')} tauscht per Hexe…`}
                      </div>
                    )}

                    {/* Completed Trick Review Continue Button */}
                    {state.phase === 'trick_review' && state.completedTrick && (
                      <div className="wizd-review-bar">
                        <span className="sb-table-toast">
                          {state.completedTrick.bombeNullified
                            ? `💣 Bombe! ${nameOf(state.completedTrick.nextLeadId)} eröffnet neu.`
                            : `✨ ${nameOf(state.completedTrick.winnerId ?? '')} holt Stich ${state.currentTrickNumber}!`}
                        </span>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={saving}
                          onClick={() => {
                            const next = advanceAfterTrickReview(state, nameOf);
                            void commitDigitalState(next);
                          }}
                        >
                          <Play size={14} />
                          <span>
                            {state.currentTrickNumber >= state.tricksInRound
                              ? 'Runde auswerten'
                              : 'Nächster Stich →'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

              {/* 7. Round Summary Overlay */}
              {!isFinished &&
                state.phase === 'round_summary' &&
                roundSummaryPreview && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="section-row-head">
                      <strong>Runde {state.roundNumber} ausgewertet</strong>
                      <span className="tag tag-gold">Gespeichert</span>
                    </div>
                    <div className="wizd-summary-grid">
                      {match.playerIds.map((pid) => {
                        const entry = roundSummaryPreview.data.entries[pid];
                        const pts = entry?.points ?? 0;
                        const effBid = entry
                          ? getEffectiveBid(entry.bid, entry.wolkeDelta ?? 0)
                          : 0;
                        return (
                          <div key={pid} className="wizd-summary-chip">
                            <strong>{nameOf(pid)}</strong>
                            <span className="muted-xs mono">
                              {entry?.tricks ?? 0}/{effBid}
                            </span>
                            <strong
                              className={`mono ${
                                pts >= 0 ? 'pos-text' : 'neg-text'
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
                        const next = createWizardDigitalRoundState({
                          playerIds: match.playerIds,
                          config,
                          roundNumber: state.roundNumber + 1,
                          lastCommittedRoundNumber:
                            state.lastCommittedRoundNumber,
                          nameOf,
                        });
                        void commitDigitalState(next);
                      }}
                    >
                      <Play size={15} />
                      <span>Runde {state.roundNumber + 1} austeilen</span>
                    </button>
                  </div>
                )}
            </div>

            {/* BOTTOM DOCK: COMPACT OWN STATUS + ACTION BUTTON + FULL-WIDTH HAND FAN */}
            <div className="sb-zone-bottom">
              {/* Floating Confirm Play / Blind Forehead Play / Jongleur Bar */}
              {isMyPlayTurn &&
              isBlindRound1 &&
              !pendingPlayCard &&
              viewingPlayerId !== null &&
              myHand.length === 1 ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={saving}
                  onClick={() => {
                    const blindCard = myHand[0];
                    if (!blindCard || saving) return;
                    const prompt = getWizardCardPlayPrompt(
                      blindCard,
                      state.trumpCard
                    );
                    if (prompt) {
                      setPendingPlayCard(blindCard);
                      return;
                    }
                    const next = playWizardCard(
                      state,
                      viewingPlayerId,
                      blindCard.id,
                      state.biddingOrder,
                      nameOf
                    );
                    setSelectedCardId(null);
                    void commitDigitalState(next);
                  }}
                >
                  <Play size={15} />
                  <span>Stirn-Karte ausspielen</span>
                </button>
              ) : (
                (isMyPlayTurn || isMyJongleurTurn) &&
                !pendingPlayCard &&
                selectedCardObj && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={saving}
                    onClick={handleConfirmPlayCard}
                  >
                    <Check size={15} />
                    <span>
                      {isMyJongleurTurn
                        ? `${formatWizardCardShort(selectedCardObj)} weitergeben`
                        : isBlindRound1
                        ? 'Stirn-Karte ausspielen'
                        : `${formatWizardCardShort(selectedCardObj)} spielen`}
                    </span>
                  </button>
                )
              )}

              {/* Compact Own Bid / Tricks Status Strip */}
              {!isFinished &&
                viewingPlayerId &&
                !needsPassPhoneGate &&
                state.phase !== 'round_summary' && (
                  <div
                    data-seat-drop-id={selfDragProps?.['data-seat-drop-id']}
                    onPointerDown={selfDragProps?.onPointerDown}
                    onContextMenu={selfDragProps?.onContextMenu}
                    className={`wizd-my-meta-bar ${selfDragProps?.className ?? ''}`}
                    title="Kurz gedrückt halten & auf einen anderen Platz ziehen zum Tauschen"
                  >
                    {seatDrag.enabled && (
                      <GripVertical size={12} style={{ opacity: 0.72 }} />
                    )}
                    <strong>{nameOf(viewingPlayerId)}</strong>
                    {myBidVal !== null && (
                      <span className="mono">
                        Stiche: <strong>{myTricksVal}/{myBidVal}</strong>
                      </span>
                    )}
                    <span className="mono">
                      Σ <strong>{totals[viewingPlayerId] ?? 0}</strong>
                    </span>
                    {state.phase === 'playing' && !isMyPlayTurn && (
                      <span style={{ opacity: 0.85 }}>
                        · Am Zug: <strong>{nameOf(state.activePlayerId)}</strong>
                      </span>
                    )}
                  </div>
                )}

              {/* Full-Width Tabletop Hand Fan */}
              {!isFinished &&
                state.phase !== 'round_summary' &&
                viewingPlayerId &&
                !needsPassPhoneGate &&
                !privacyVeil && (
                  <CardHand
                    cards={myHand}
                    playableIds={
                      isMyPlayTurn || isMyJongleurTurn || isMyHexeTurn
                        ? playableCardIds
                        : undefined
                    }
                    selectedIds={selectedCardId ? [selectedCardId] : []}
                    onToggleSelect={
                      isMyPlayTurn || isMyJongleurTurn || isMyHexeTurn
                        ? handleTapHandCard
                        : undefined
                    }
                    disabled={saving}
                    size="md"
                    variant="table"
                    forceFaceDown={isBlindRound1}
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
