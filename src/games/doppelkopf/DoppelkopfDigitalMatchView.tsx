import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Coffee,
  Crown,
  GripVertical,
  Hand,
  Megaphone,
  Play,
  RotateCcw,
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
  DOKO_SOLO_OPTIONS,
  advanceDokoAfterTrick,
  createDokoDigitalRoundState,
  formatDokoCardShort,
  formatDokoGameMode,
  getLegalDokoPlayableIds,
  hasBothEichelOber,
  playDokoCard,
  scoreDigitalDokoRound,
  submitDokoAnnouncement,
  submitDokoVorbehalt,
} from './digitalEngine';
import { evaluateDokoMatch, getNextDokoDealerId } from './scoring';
import type {
  DokoConfig,
  DokoDigitalState,
  DokoRoundData,
} from './types';

const GERMAN_BACK_SPEC: GermanDeckCardSpec = {
  deck: 'german',
  id: 'doko-german-back',
  suit: 'eichel',
  rank: 'O',
};

export const DoppelkopfDigitalMatchView: React.FC<
  MatchViewProps<DokoConfig, DokoRoundData>
> = ({ match, players, onSaveMatch, onBack, onRematch }) => {
  const config = match.config;
  const state = config.digitalState;
  const withNines = config.withNines !== false;

  const [seat, setSeat] = useState<TableSeatIdentity | null>(() =>
    loadSavedTableSeat(match.id)
  );
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showSoloPicker, setShowSoloPicker] = useState(false);
  const [passPhoneRevealedFor, setPassPhoneRevealedFor] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const evaluation = useMemo(() => evaluateDokoMatch(match), [match]);

  // Auto-initialize Hand 1 on first open
  const initRef = useRef(false);
  useEffect(() => {
    if (state || initRef.current) return;
    initRef.current = true;
    const fresh = createDokoDigitalRoundState({
      allPlayerIds: match.playerIds,
      dealerId: config.currentDealerId,
      pausedPlayerIds: config.pausedPlayerIds,
      withNines,
      roundNumber: 1,
      lastCommittedRoundNumber: 0,
      nameOf,
    });
    const updated: Match<DokoConfig, DokoRoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: {
        ...config,
        currentDealerId: fresh.seats.dealerId,
        digitalState: fresh,
      },
    };
    void onSaveMatch(updated);
  }, [state, match, config, withNines, onSaveMatch]);

  const activeActorId = state ? state.activePlayerId : '';
  const turnSig = state
    ? `${state.roundNumber}:${state.phase}:${state.currentTrickNumber}:${activeActorId}:${state.currentTrick.length}`
    : '';
  const prevSigRef = useRef(turnSig);
  useEffect(() => {
    if (prevSigRef.current !== turnSig) {
      prevSigRef.current = turnSig;
      setSelectedCardId(null);
      setShowSoloPicker(false);
      setPassPhoneRevealedFor(null);
    }
  }, [turnSig]);

  const commitDigitalState = async (
    nextState: DokoDigitalState,
    commitRoundNow = false,
    forceFinishMatch = false
  ) => {
    setSaving(true);
    try {
      let nextRounds: RoundRecord<DokoRoundData>[] = match.rounds;
      const workingState = { ...nextState };

      if (
        commitRoundNow &&
        workingState.lastCommittedRoundNumber < workingState.roundNumber
      ) {
        const { scores, data } = scoreDigitalDokoRound(
          workingState,
          match.playerIds
        );
        const rec: RoundRecord<DokoRoundData> = {
          id: createId(),
          roundNumber: match.rounds.length + 1,
          timestamp: Date.now(),
          scores,
          data,
        };
        nextRounds = [...match.rounds, rec];
        workingState.lastCommittedRoundNumber = workingState.roundNumber;
      }

      const draftMatch: Match<DokoConfig, DokoRoundData> = {
        ...match,
        rounds: nextRounds,
        updatedAt: Date.now(),
        config: {
          ...config,
          currentDealerId: workingState.seats.dealerId,
          digitalState: workingState,
        },
      };
      const nextEval = evaluateDokoMatch(draftMatch);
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
    if (!isCurrentlyPaused && activeAfter.length < 4) return;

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
                {sc > 0 ? `+${sc}` : sc}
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
  const myOwnCantPause = !myOwnPaused && activeNonPausedCount <= 4;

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
        <span className="muted-xs">Mind. 4 aktiv</span>
      </div>

      <span className="muted-xs">
        Du kannst Plätze direkt am Tisch per <strong>Halten &amp; Ziehen</strong> tauschen – oder hier per Pfeile und Pause steuern.
      </span>

      <div className="stack-xs">
        {match.playerIds.map((pid, idx) => {
          const isPaused = pausedSet.has(pid);
          const inRunningHand = Boolean(state?.activeOrder.includes(pid));
          const cantPause = !isPaused && activeNonPausedCount <= 4;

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
      title="Doppelkopf"
      tableTheme="german"
      subtitle={
        state
          ? `Spiel ${state.roundNumber} · ${formatDokoGameMode(state.gameMode)}`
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
                Altenburger Doppelkopf-Blatt wird gemischt &amp; ausgeteilt…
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

        const isMyVorbehalt = state.phase === 'vorbehalt' && isMyTurn;
        const isMyPlayTurn = state.phase === 'playing' && isMyTurn;

        const playableIds = isMyPlayTurn
          ? getLegalDokoPlayableIds(myHand, state.currentTrick, state.gameMode)
          : [];

        const activeTrickPlays =
          state.completedTrick?.cards ?? state.currentTrick;
        const trickEntries: TrickPlayEntry<GermanDeckCardSpec>[] =
          activeTrickPlays.map((p) => ({
            playerId: p.playerId,
            card: p.card,
          }));

        const viewerIsRe =
          viewingPlayerId !== null && state.rePlayerIds.includes(viewingPlayerId);

        // Eligible quick announcements for current viewer during active play
        const myAnnouncements: {
          level: 'party' | 90 | 60 | 30 | 1;
          label: string;
        }[] = [];
        if (
          state.phase === 'playing' &&
          isViewerPlaying &&
          viewingPlayerId !== null &&
          !needsPassPhoneGate &&
          !state.hochzeitPendingPartner
        ) {
          const hc = myHand.length;
          const maxT = state.totalTricks;
          if (viewerIsRe) {
            if (!state.reAnnounced && hc >= maxT - 1) {
              myAnnouncements.push({ level: 'party', label: 'Re!' });
            } else if (state.reAnnounced) {
              if (state.reMinLevel === 0 && hc >= maxT - 2) {
                myAnnouncements.push({ level: 90, label: 'Keine 90' });
              } else if (state.reMinLevel === 90 && hc >= maxT - 3) {
                myAnnouncements.push({ level: 60, label: 'Keine 60' });
              } else if (state.reMinLevel === 60 && hc >= maxT - 4) {
                myAnnouncements.push({ level: 30, label: 'Keine 30' });
              } else if (state.reMinLevel === 30 && hc >= maxT - 5) {
                myAnnouncements.push({ level: 1, label: 'Schwarz' });
              }
            }
          } else {
            if (!state.kontraAnnounced && hc >= maxT - 1) {
              myAnnouncements.push({ level: 'party', label: 'Kontra!' });
            } else if (state.kontraAnnounced) {
              if (state.kontraMinLevel === 0 && hc >= maxT - 2) {
                myAnnouncements.push({ level: 90, label: 'Keine 90' });
              } else if (state.kontraMinLevel === 90 && hc >= maxT - 3) {
                myAnnouncements.push({ level: 60, label: 'Keine 60' });
              } else if (state.kontraMinLevel === 60 && hc >= maxT - 4) {
                myAnnouncements.push({ level: 30, label: 'Keine 30' });
              } else if (state.kontraMinLevel === 30 && hc >= maxT - 5) {
                myAnnouncements.push({ level: 1, label: 'Schwarz' });
              }
            }
          }
        }

        const renderOpponent = (pid: string) => {
          const isPlayingThisHand = state.activeOrder.includes(pid);
          const handCount = isPlayingThisHand ? state.hands[pid]?.length ?? 0 : 0;
          const isTurn =
            isPlayingThisHand &&
            !isFinished &&
            state.phase !== 'trick_review' &&
            state.phase !== 'round_summary' &&
            state.activePlayerId === pid;
          const isRevealedRe =
            isPlayingThisHand && state.revealedReIds.includes(pid);
          const allReKnown =
            state.revealedReIds.length >= state.rePlayerIds.length &&
            !state.hochzeitPendingPartner;
          const willPauseNext = pausedSet.has(pid) && isPlayingThisHand;
          const baseStatusLbl = !isPlayingThisHand
            ? 'Ab nächstem Spiel'
            : state.phase === 'vorbehalt'
            ? state.vorbehalte[pid]
              ? state.vorbehalte[pid] === 'gesund'
                ? 'Gesund'
                : 'Vorbehalt!'
              : 'Wartet'
            : isRevealedRe
            ? pid === state.declarerId && state.gameMode !== 'normal'
              ? formatDokoGameMode(state.gameMode)
              : 'Re'
            : allReKnown
            ? 'Kontra'
            : 'Offen';
          const statusLbl = willPauseNext
            ? `${baseStatusLbl} · Pause`
            : baseStatusLbl;

          return (
            <OpponentSeatBadge
              key={pid}
              playerId={pid}
              players={players}
              name={nameOf(pid)}
              color={colorOf(pid, match.playerIds.indexOf(pid))}
              isTurn={isTurn}
              dimmed={!isPlayingThisHand}
              highlightTone={isRevealedRe ? 'gold' : 'normal'}
              statusLabel={statusLbl}
              scoreLabel={
                isPlayingThisHand ? `${state.eyesWon[pid] ?? 0} Aug.` : undefined
              }
              hiddenCardCount={isPlayingThisHand ? handCount : undefined}
              cardBackSpec={isPlayingThisHand ? GERMAN_BACK_SPEC : undefined}
              compact={tableOrder.length >= 6}
              seatDrag={seatDrag}
            />
          );
        };

        const roundSummaryPreview =
          state.phase === 'round_summary'
            ? scoreDigitalDokoRound(state, match.playerIds)
            : null;

        const selectedCardObj = selectedCardId
          ? myHand.find((c) => c.id === selectedCardId) ?? null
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
                        {evaluation.maxScore > 0
                          ? `+${evaluation.maxScore}`
                          : evaluation.maxScore}{' '}
                        Pkt.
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

              {/* 3. VORBEHALTE (Gesund / Hochzeit / Solo) */}
              {!isFinished &&
                state.phase === 'vorbehalt' &&
                !needsPassPhoneGate && (
                  <div className="sb-table-overlay-card stack-sm">
                    <div className="section-row-head">
                      <strong>Vorbehalte (Spiel {state.roundNumber})</strong>
                      <span className="tag tag-gold">
                        {Object.keys(state.vorbehalte).length}/4
                      </span>
                    </div>

                    {isMyVorbehalt && viewingPlayerId !== null ? (
                      !showSoloPicker ? (
                        <div className="stack-xs">
                          <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                            Prüfe dein Blatt – spielst du gesund oder meldest du Vorbehalt?
                          </span>
                          <div className="inline-form">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              style={{ flex: 1.2 }}
                              disabled={saving}
                              onClick={() => {
                                const next = submitDokoVorbehalt(
                                  state,
                                  viewingPlayerId,
                                  'gesund',
                                  nameOf
                                );
                                void commitDigitalState(next);
                              }}
                            >
                              <Check size={15} />
                              <span>Gesund</span>
                            </button>

                            {hasBothEichelOber(myHand) && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ flex: 1 }}
                                disabled={saving}
                                onClick={() => {
                                  const next = submitDokoVorbehalt(
                                    state,
                                    viewingPlayerId,
                                    'hochzeit',
                                    nameOf
                                  );
                                  void commitDigitalState(next);
                                }}
                              >
                                <span>💍 Hochzeit</span>
                              </button>
                            )}

                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ flex: 1 }}
                              disabled={saving}
                              onClick={() => setShowSoloPicker(true)}
                            >
                              <Crown size={14} />
                              <span>Solo…</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="stack-xs">
                          <div className="section-row-head">
                            <span className="muted-xs" style={{ color: '#e2e8f0' }}>
                              Solo-Art wählen:
                            </span>
                            <button
                              type="button"
                              className="text-btn"
                              onClick={() => setShowSoloPicker(false)}
                            >
                              Zurück
                            </button>
                          </div>
                          <div className="dokod-solo-grid">
                            {DOKO_SOLO_OPTIONS.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={saving}
                                className="dokod-solo-btn"
                                onClick={() => {
                                  const next = submitDokoVorbehalt(
                                    state,
                                    viewingPlayerId,
                                    opt.id,
                                    nameOf
                                  );
                                  setShowSoloPicker(false);
                                  void commitDigitalState(next);
                                }}
                              >
                                {opt.shortLabel}
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    ) : (
                      <span className="muted-xs" style={{ color: '#cbd5e1' }}>
                        Warte auf Vorbehalt von{' '}
                        <strong>{nameOf(state.activePlayerId)}</strong>…
                      </span>
                    )}
                  </div>
                )}

              {/* 4. ACTIVE TRICK PLAY & TRICK REVIEW */}
              {!isFinished &&
                (state.phase === 'playing' || state.phase === 'trick_review') &&
                !needsPassPhoneGate && (
                  <div className="dokod-felt-center">
                    <div className="dokod-status-pills">
                      <span className="dokod-pill">
                        {formatDokoGameMode(state.gameMode)}
                      </span>
                      {state.reAnnounced && (
                        <span className="dokod-pill is-re">
                          Re
                          {state.reMinLevel === 1
                            ? ' Schwarz'
                            : state.reMinLevel > 0
                            ? ` K${state.reMinLevel}`
                            : ''}
                        </span>
                      )}
                      {state.kontraAnnounced && (
                        <span className="dokod-pill is-kontra">
                          Kontra
                          {state.kontraMinLevel === 1
                            ? ' Schwarz'
                            : state.kontraMinLevel > 0
                            ? ` K${state.kontraMinLevel}`
                            : ''}
                        </span>
                      )}
                      <span className="dokod-pill mono">
                        Stich {state.currentTrickNumber}/{state.totalTricks}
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
                      <div className="dokod-review-bar">
                        <span className="sb-table-toast">
                          ✨ {nameOf(state.completedTrick.winnerId)} holt{' '}
                          {state.completedTrick.eyes} Augen
                          {state.completedTrick.notes.length > 0
                            ? ` · ${state.completedTrick.notes.join(' · ')}`
                            : ''}
                        </span>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={saving}
                          onClick={() => {
                            const next = advanceDokoAfterTrick(state, nameOf);
                            void commitDigitalState(next);
                          }}
                        >
                          <Play size={14} />
                          <span>
                            {state.currentTrickNumber >= state.totalTricks
                              ? 'Spiel abrechnen'
                              : 'Nächster Stich →'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

              {/* 5. ROUND SUMMARY */}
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

                    <div className="dokod-summary-chips">
                      {state.activeOrder.map((pid) => {
                        const delta = roundSummaryPreview.scores[pid] ?? 0;
                        const isRe = state.rePlayerIds.includes(pid);
                        return (
                          <div key={pid} className="dokod-summary-chip">
                            <strong>{nameOf(pid)}</strong>
                            <span className="muted-xs">
                              {isRe ? 'Re' : 'Ko'}
                            </span>
                            <strong
                              className={`mono ${
                                delta > 0
                                  ? 'pos-text'
                                  : delta < 0
                                  ? 'neg-text'
                                  : ''
                              }`}
                            >
                              {delta > 0 ? `+${delta}` : delta}
                            </strong>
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
                          const nextDealer = getNextDokoDealerId(
                            match.playerIds,
                            state.seats.dealerId,
                            config.pausedPlayerIds
                          );
                          const next = createDokoDigitalRoundState({
                            allPlayerIds: match.playerIds,
                            dealerId: nextDealer,
                            pausedPlayerIds: config.pausedPlayerIds,
                            withNines,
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
                              'Diese Doppelkopf-Liste jetzt beenden und die Sieger:innen festlegen?'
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

            {/* BOTTOM DOCK: ANNOUNCEMENTS + PLAY BUTTON + FULL-WIDTH ALTENBURGER HAND */}
            <div className="sb-zone-bottom">
              <div className="dokod-bottom-actions">
                {myAnnouncements.map((ann) => (
                  <button
                    key={String(ann.level)}
                    type="button"
                    className="dokod-announce-btn"
                    disabled={saving}
                    onClick={() => {
                      if (viewingPlayerId === null) return;
                      const next = submitDokoAnnouncement(
                        state,
                        viewingPlayerId,
                        ann.level,
                        nameOf
                      );
                      void commitDigitalState(next);
                    }}
                  >
                    <Megaphone size={12} />
                    <span>{ann.label}</span>
                  </button>
                ))}

                {isMyPlayTurn &&
                  viewingPlayerId !== null &&
                  selectedCardObj !== null && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={saving}
                      onClick={() => {
                        const next = playDokoCard(
                          state,
                          viewingPlayerId,
                          selectedCardObj.id,
                          nameOf
                        );
                        setSelectedCardId(null);
                        void commitDigitalState(next);
                      }}
                    >
                      <Check size={15} />
                      <span>{formatDokoCardShort(selectedCardObj)} spielen</span>
                    </button>
                  )}
              </div>

              {!isFinished &&
                viewingPlayerId !== null &&
                !needsPassPhoneGate &&
                state.phase !== 'round_summary' && (
                  <div
                    data-seat-drop-id={selfDragProps?.['data-seat-drop-id']}
                    onPointerDown={selfDragProps?.onPointerDown}
                    onContextMenu={selfDragProps?.onContextMenu}
                    className={`dokod-my-meta-bar ${selfDragProps?.className ?? ''}`}
                    title="Kurz gedrückt halten & auf einen anderen Platz ziehen zum Tauschen"
                  >
                    {seatDrag.enabled && viewerAtTable && (
                      <GripVertical size={12} style={{ opacity: 0.72 }} />
                    )}
                    <strong>{nameOf(viewingPlayerId)}</strong>
                    {isViewerPlaying ? (
                      <>
                        <span style={{ color: viewerIsRe ? '#fde047' : '#93c5fd', fontWeight: 800 }}>
                          {state.hochzeitPendingPartner && !viewerIsRe
                            ? 'Offen'
                            : viewerIsRe
                            ? 'Re'
                            : 'Kontra'}
                        </span>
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
                    playableIds={isMyPlayTurn ? playableIds : undefined}
                    selectedIds={selectedCardId ? [selectedCardId] : []}
                    onToggleSelect={
                      isMyPlayTurn
                        ? (cid) =>
                            setSelectedCardId((prev) =>
                              prev === cid ? null : cid
                            )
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
