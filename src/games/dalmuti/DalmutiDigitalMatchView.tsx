import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Flame,
  Hand,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { ScoreLineChart } from '../../components/ScoreLineChart';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import {
  CardHand,
  CardTableShell,
  PlayingCard,
  loadSavedTableSeat,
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
  const [showChart, setShowChart] = useState(false);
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

  return (
    <CardTableShell
      title="Große:r Dalmuti · Digital"
      subtitle={state ? `Runde ${state.roundNumber} · 80 Karten` : '80 Karten'}
      match={match}
      players={players}
      seat={seat}
      onSelectSeat={setSeat}
      onBack={onBack}
      headerActions={
        match.rounds.length > 0 && isPointsMode ? (
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowChart((v) => !v)}
            aria-label="Punkteverlauf ein- oder ausblenden"
            title="Punkteverlauf"
          >
            <TrendingUp size={18} />
          </button>
        ) : null
      }
    >
      {({ seat: activeSeat, privacyVeil }) => {
        if (!state) {
          return (
            <div className="surface-card empty-box">
              80 Karten werden gemischt &amp; ausgeteilt…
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
          Boolean(viewingPlayerId) &&
          passPhoneRevealedFor !== viewingPlayerId &&
          state.phase !== 'round_summary' &&
          !isFinished;

        const myTaxReturn = viewingPlayerId
          ? state.pendingTaxReturns.find((t) => t.giverId === viewingPlayerId)
          : undefined;

        const isMyRevolution =
          state.phase === 'revolution' &&
          Boolean(viewingPlayerId) &&
          state.revolutionCandidateId === viewingPlayerId;

        const isMyTurn =
          state.phase === 'playing' &&
          Boolean(viewingPlayerId) &&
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

        return (
          <div className="stack-md">
            {/* 1. Final Match Victory Banner */}
            {isFinished && (
              <div className="surface-card banner-winner stack-md">
                <div className="player-ident">
                  <Trophy size={26} className="gold-icon" />
                  <div>
                    <h2 style={{ margin: 0 }}>
                      {evaluation.leaderIds.length === 1
                        ? `${nameOf(evaluation.leaderIds[0])} gewinnt!`
                        : 'Geteilter Sieg!'}
                    </h2>
                    <span className="muted-xs">
                      {match.rounds.length}{' '}
                      {match.rounds.length === 1 ? 'Runde' : 'Runden'} gespielt
                      {isPointsMode
                        ? ` · Höchststand: ${evaluation.maxScore} Pkt.`
                        : ''}
                    </span>
                  </div>
                </div>
                <div className="inline-form">
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={() =>
                      onRematch({
                        ...match,
                        config: { ...config, digitalState: undefined },
                      })
                    }
                  >
                    <RotateCcw size={16} />
                    <span>Neue Partie</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={onBack}
                  >
                    Beenden
                  </button>
                </div>
              </div>
            )}

            {/* 2. Seating Hierarchy & Card Counts Strip */}
            <div className="surface-card stack-xs">
              <div className="section-row-head">
                <span className="field-label" style={{ marginBottom: 0 }}>
                  Hofstaat &amp; Handkarten (Runde {state.roundNumber})
                </span>
                <span className="muted-xs">
                  {state.finishOrder.length}/{state.seatOrder.length} fertig
                </span>
              </div>

              <div className="dmd-seat-strip">
                {state.seatOrder.map((pid, idx) => {
                  const cnt = state.hands[pid]?.length ?? 0;
                  const finishPos = state.finishOrder.indexOf(pid);
                  const isTurn =
                    state.phase === 'playing' && activeActorId === pid;
                  const passed = state.passedIds.includes(pid);
                  const roleMeta = getDalmutiRoleMeta(
                    getRoleForPosition(idx, state.seatOrder.length)
                  );
                  return (
                    <div
                      key={pid}
                      className={`dmd-seat-pill ${isTurn ? 'is-turn' : ''} ${
                        finishPos >= 0 ? 'is-out' : ''
                      } ${passed ? 'is-passed' : ''}`}
                    >
                      <PlayerAvatarDot
                        playerId={pid}
                        players={players}
                        name={nameOf(pid)}
                        color={colorOf(pid, match.playerIds.indexOf(pid))}
                        size={18}
                      />
                      <div className="dmd-seat-text">
                        <StyledPlayerName
                          playerId={pid}
                          players={players}
                          name={nameOf(pid)}
                          as="strong"
                        />
                        <span className="muted-xs" style={{ fontSize: '0.67rem' }}>
                          {finishPos >= 0
                            ? `Platz ${finishPos + 1} ✓`
                            : passed
                            ? `${cnt} K. · Passt`
                            : state.roundNumber > 1
                            ? `${roleMeta.shortLabel} · ${cnt} K.`
                            : `${cnt} Karten`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {state.eventLog[0] && (
                <div className="dmd-ticker-line">{state.eventLog[0]}</div>
              )}
            </div>

            {/* 3. PASS-THE-PHONE ANTI-SPOILER HANDOFF SCREEN */}
            {needsPassPhoneGate && viewingPlayerId && (
              <div className="surface-card dmd-handoff-card stack-md">
                <div className="player-ident" style={{ justifyContent: 'center', gap: 10 }}>
                  <PlayerAvatarDot
                    playerId={viewingPlayerId}
                    players={players}
                    name={nameOf(viewingPlayerId)}
                    color={colorOf(
                      viewingPlayerId,
                      match.playerIds.indexOf(viewingPlayerId)
                    )}
                    size={34}
                  />
                  <div>
                    <h3 style={{ margin: 0 }}>
                      Handy an {nameOf(viewingPlayerId)} geben
                    </h3>
                    <span className="muted-xs">
                      {state.phase === 'revolution'
                        ? 'Du hast beide Narren – Revolution prüfen!'
                        : state.phase === 'taxes'
                        ? 'Steuer-Rückgabe wählen'
                        : 'Du bist am Zug!'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-full btn-lg"
                  onClick={() => setPassPhoneRevealedFor(viewingPlayerId)}
                >
                  <Hand size={18} />
                  <span>Meine Handkarten anzeigen</span>
                </button>
              </div>
            )}

            {/* 4. REVOLUTION PROMPT */}
            {!isFinished &&
              state.phase === 'revolution' &&
              !needsPassPhoneGate && (
                <div className="surface-card dmd-action-card stack-sm">
                  <div className="player-ident" style={{ gap: 7 }}>
                    <Flame size={18} className="gold-icon" />
                    <strong>
                      {state.seatOrder[state.seatOrder.length - 1] ===
                      state.revolutionCandidateId
                        ? 'Große Revolution möglich!'
                        : 'Revolution möglich!'}
                    </strong>
                  </div>
                  {isMyRevolution ? (
                    <>
                      <p className="muted-xs" style={{ margin: 0 }}>
                        Du hältst beide <strong>Narren</strong>!{' '}
                        {state.seatOrder[state.seatOrder.length - 1] ===
                        state.revolutionCandidateId
                          ? 'Als Große:r Diener:in kannst du die gesamte Rangfolge umdrehen und alle Steuern streichen!'
                          : 'Du kannst eine Revolution ausrufen, sodass in dieser Runde keine Steuern gezahlt werden.'}
                      </p>
                      <div className="inline-form">
                        <button
                          type="button"
                          className="btn btn-primary"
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
                          <Flame size={16} />
                          <span>Revolution ausrufen!</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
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
                    <span className="muted-xs">
                      Warte, ob{' '}
                      <strong>
                        {nameOf(state.revolutionCandidateId ?? '')}
                      </strong>{' '}
                      eine Revolution ausruft…
                    </span>
                  )}
                </div>
              )}

            {/* 5. TAX RETURN PROMPT */}
            {!isFinished &&
              state.phase === 'taxes' &&
              !needsPassPhoneGate && (
                <div className="surface-card dmd-action-card stack-sm">
                  <div className="player-ident" style={{ gap: 7 }}>
                    <Crown size={18} className="gold-icon" />
                    <strong>Steuertausch</strong>
                  </div>
                  {myTaxReturn ? (
                    <>
                      <p className="muted-xs" style={{ margin: 0 }}>
                        Du hast von{' '}
                        <strong>{nameOf(myTaxReturn.receiverId)}</strong>{' '}
                        automatisch{' '}
                        <strong>
                          {myTaxReturn.receivedRanks
                            .map((r) => (r === 13 ? 'Narr' : String(r)))
                            .join(' & ')}
                        </strong>{' '}
                        erhalten. Wähle unten genau{' '}
                        <strong>
                          {myTaxReturn.count}{' '}
                          {myTaxReturn.count === 1 ? 'Karte' : 'Karten'}
                        </strong>{' '}
                        als Rückgabe aus:
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary btn-full"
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
                        <Check size={16} />
                        <span>
                          {selectedCardIds.length}/{myTaxReturn.count} Karten an{' '}
                          {nameOf(myTaxReturn.receiverId)} zurückgeben
                        </span>
                      </button>
                    </>
                  ) : (
                    <span className="muted-xs">
                      Warte auf Steuer-Rückgabe von{' '}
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

            {/* 6. CENTER PLAY TABLE */}
            {!isFinished && state.phase === 'playing' && (
              <div className="surface-card dmd-table-arena stack-sm">
                <div className="section-row-head">
                  <span className="field-label" style={{ marginBottom: 0 }}>
                    Aktueller Stich auf dem Tisch
                  </span>
                  <span className="tag tag-live">
                    Am Zug: {nameOf(activeActorId)}
                  </span>
                </div>

                {state.tablePlay ? (
                  <div className="stack-xs" style={{ alignItems: 'center' }}>
                    <div className="dmd-table-cards">
                      {state.tablePlay.cards.map((c) => (
                        <PlayingCard key={c.id} card={c} size="sm" highlighted />
                      ))}
                    </div>
                    <span className="muted-xs">
                      <strong>
                        {state.tablePlay.count}×{' '}
                        {state.tablePlay.effectiveRank === 13
                          ? 'Narr'
                          : state.tablePlay.effectiveRank}
                      </strong>{' '}
                      von{' '}
                      <StyledPlayerName
                        playerId={state.tablePlay.playerId}
                        players={players}
                        name={nameOf(state.tablePlay.playerId)}
                        as="strong"
                      />{' '}
                      – zum Überstechen: {state.tablePlay.count}× unter{' '}
                      {state.tablePlay.effectiveRank === 13
                        ? 'Narr'
                        : state.tablePlay.effectiveRank}{' '}
                      oder mehr Karten ≤{' '}
                      {state.tablePlay.effectiveRank === 13
                        ? 'Narr'
                        : state.tablePlay.effectiveRank}
                    </span>
                  </div>
                ) : (
                  <div className="empty-box" style={{ padding: '14px 10px' }}>
                    Freier Anspielzug!{' '}
                    <strong>{nameOf(activeActorId)}</strong> darf eine beliebige Karten-Kombination eröffnen.
                  </div>
                )}

                {isMyTurn && (
                  <div className="stack-xs">
                    {quickCombos.length > 0 && (
                      <div className="stack-xs">
                        <span className="muted-xs">Schnellwahl (1 Tipp):</span>
                        <div className="chip-row">
                          {quickCombos.map((combo) => (
                            <button
                              key={combo.cardIds.join(',')}
                              type="button"
                              className="pill-btn"
                              onClick={() => setSelectedCardIds(combo.cardIds)}
                            >
                              {combo.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="inline-form">
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ flex: 1.4 }}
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
                        <Play size={16} />
                        <span>
                          {selectedCards.length > 0 && playValidation.valid
                            ? `${selectedCards.length}× ${
                                playValidation.effectiveRank === 13
                                  ? 'Narr'
                                  : playValidation.effectiveRank
                              } ausspielen`
                            : 'Ausspielen'}
                        </span>
                      </button>

                      {state.tablePlay && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ flex: 1 }}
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
                          <SkipForward size={16} />
                          <span>Passen</span>
                        </button>
                      )}
                    </div>

                    {selectedCards.length > 0 && !playValidation.valid && (
                      <span className="muted-xs" style={{ color: '#f59e0b' }}>
                        {playValidation.reason}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 7. PRIVATE HAND FAN */}
            {!isFinished &&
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
                  label={`Handkarten von ${nameOf(viewingPlayerId)}`}
                />
              )}

            {privacyVeil && viewingPlayerId && !isFinished && (
              <div className="surface-card empty-box">
                Sichtschutz aktiv – tippe oben rechts auf das Auge, um deine Karten wieder anzuzeigen.
              </div>
            )}

            {/* 8. ROUND SUMMARY & NEW HIERARCHY */}
            {!isFinished && state.phase === 'round_summary' && (
              <div className="surface-card dmd-summary-card stack-sm">
                <div className="section-row-head">
                  <h3 className="card-title">
                    Runde {state.roundNumber} beendet – Neue Ämter
                  </h3>
                  <span className="tag tag-gold">Gespeichert</span>
                </div>

                {evaluation.goalReached && (
                  <div className="inline-hint hint-success">
                    <Sparkles size={15} />
                    <span>
                      Ziel erreicht! Ihr könnt die Partie jetzt beenden oder einfach weiterspielen.
                    </span>
                  </div>
                )}

                <div className="stack-xs">
                  {state.finishOrder.map((pid, posIdx) => {
                    const roleMeta = getDalmutiRoleMeta(
                      getRoleForPosition(posIdx, state.finishOrder.length)
                    );
                    const pts = isPointsMode
                      ? Math.max(0, state.finishOrder.length - 1 - posIdx)
                      : 0;
                    return (
                      <div key={pid} className="dmd-summary-row">
                        <div className="player-ident" style={{ gap: 7 }}>
                          <span className="mono muted-xs">{posIdx + 1}.</span>
                          <PlayerAvatarDot
                            playerId={pid}
                            players={players}
                            name={nameOf(pid)}
                            color={colorOf(pid, match.playerIds.indexOf(pid))}
                            size={22}
                          />
                          <div>
                            <StyledPlayerName
                              playerId={pid}
                              players={players}
                              name={nameOf(pid)}
                              as="strong"
                            />
                            <span
                              className="muted-xs block"
                              style={{ color: roleMeta.color, fontWeight: 700 }}
                            >
                              {roleMeta.label}
                            </span>
                          </div>
                        </div>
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
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={saving}
                    onClick={() => {
                      const next = startNextDalmutiDigitalRound(state, nameOf);
                      void commitDigitalState(next);
                    }}
                  >
                    <Play size={16} />
                    <span>Runde {state.roundNumber + 1} austeilen</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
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
                    <Trophy size={15} />
                    <span>Beenden</span>
                  </button>
                </div>
              </div>
            )}

            {/* 9. Optional Line Chart & Overall Standings */}
            {showChart && isPointsMode && match.rounds.length > 0 && (
              <div className="surface-card stack-sm">
                <h3 className="card-title">Punkteverlauf</h3>
                <ScoreLineChart
                  match={match}
                  players={players}
                  targetScore={
                    config.endMode === 'target' ? config.targetScore : undefined
                  }
                />
              </div>
            )}

            <div className="surface-card stack-xs">
              <div className="section-row-head">
                <h3 className="card-title">Gesamtstand</h3>
                <span className="muted-xs">
                  {match.rounds.length}{' '}
                  {match.rounds.length === 1 ? 'Runde' : 'Runden'}
                </span>
              </div>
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
            </div>
          </div>
        );
      }}
    </CardTableShell>
  );
};
