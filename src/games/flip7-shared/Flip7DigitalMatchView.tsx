import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Gift,
  Hand,
  Layers,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { ScoreLineChart } from '../../components/ScoreLineChart';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import {
  CardTableShell,
  PlayingCard,
  loadSavedTableSeat,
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
  const [showChart, setShowChart] = useState(false);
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
    ? 'Flip 7 echt fies'
    : flipmas
    ? '12 Days of Flipmas'
    : 'Flip 7';

  // Auto-initialize Round 1 when opening a fresh digital match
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

  // Auto-commit round score once digitalState transitions to round_summary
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

  const canActFor = (actorId: string, currentSeat: TableSeatIdentity): boolean => {
    if (saving) return false;
    if (currentSeat.kind === 'pass_phone') return true;
    if (currentSeat.kind === 'player') return currentSeat.playerId === actorId;
    return false;
  };

  return (
    <CardTableShell
      title={`${editionTitle} · Digital`}
      subtitle={
        state
          ? `Runde ${state.roundNumber} · Ziel ${config.targetScore}`
          : `Ziel ${config.targetScore}`
      }
      match={match}
      players={players}
      seat={seat}
      onSelectSeat={setSeat}
      onBack={onBack}
      headerActions={
        match.rounds.length > 0 ? (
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
      {({ seat: activeSeat }) => {
        if (!state) {
          return (
            <div className="surface-card empty-box">
              Kartenstapel wird gemischt &amp; ausgeteilt…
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

        return (
          <div className="stack-md">
            {/* 1. Victory Banner */}
            {isFinished && evaluation.winnerIds.length > 0 && (
              <div className="surface-card banner-winner stack-md">
                <div className="player-ident">
                  <Trophy size={26} className="gold-icon" />
                  <div>
                    <h2 style={{ margin: 0 }}>
                      {nameOf(evaluation.winnerIds[0])} gewinnt!
                    </h2>
                    <span className="muted-xs">
                      Mit <strong>{evaluation.maxScore} Punkten</strong> in{' '}
                      {match.rounds.length}{' '}
                      {match.rounds.length === 1 ? 'Runde' : 'Runden'}!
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

            {/* Overtime Tie Notice */}
            {!isFinished && evaluation.isOvertime && (
              <div className="inline-hint hint-warn">
                <Sparkles size={15} />
                <span>
                  <strong>Stechen!</strong> Gleichstand über {config.targetScore}{' '}
                  Punkten – noch eine Entscheidungsrunde!
                </span>
              </div>
            )}

            {/* 2. Interactive Digital Card Deck & 3D Draw-Flip Stage */}
            <div className="surface-card f7d-deck-stage stack-sm">
              <div className="section-row-head">
                <span className="player-ident" style={{ gap: 6, fontSize: '0.84rem' }}>
                  <Layers size={15} />
                  <strong>Kartenstapel</strong>
                  <span className="muted-xs">
                    · Ablage: {state.discardPile.length}
                  </span>
                </span>
                <span className="tag tag-live">
                  Runde {state.roundNumber} · {activeIds.length}/{match.playerIds.length} aktiv
                </span>
              </div>

              <div className="f7d-deck-arena">
                {/* Left: Stacked Digital Draw Pile (tap directly to draw on your turn!) */}
                <div className="f7d-deck-col">
                  <button
                    type="button"
                    className={`f7d-deck-stack-btn ${
                      turnCanControl ? 'is-can-draw' : ''
                    } ${deckPulling ? 'is-pulling' : ''}`}
                    disabled={!turnCanControl || saving}
                    onClick={() => {
                      if (!turnCanControl || saving) return;
                      setDeckPulling(true);
                      if (deckPullTimerRef.current !== null) {
                        window.clearTimeout(deckPullTimerRef.current);
                      }
                      deckPullTimerRef.current = window.setTimeout(() => {
                        setDeckPulling(false);
                      }, 220);
                      const next = applyDigitalHit(
                        state,
                        match.playerIds,
                        config,
                        nameOf
                      );
                      void commitDigitalState(next);
                    }}
                    aria-label={
                      turnCanControl
                        ? 'Karte vom Stapel ziehen'
                        : `Nachziehstapel (${state.drawPile.length} Karten)`
                    }
                    title={
                      turnCanControl
                        ? 'Tippen zum Ziehen (Noch eine!)'
                        : `${state.drawPile.length} Karten im Stapel`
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
                  <span className="muted-xs" style={{ fontWeight: 700 }}>
                    {turnCanControl ? 'Tippen: Ziehen' : 'Nachziehstapel'}
                  </span>
                </div>

                {/* Right: 3D Flip Reveal Slot for the Latest Drawn Card */}
                <div className="f7d-reveal-col">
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
                        <div className="f7d-flip-face f7d-flip-back" aria-hidden="true">
                          <PlayingCard card={deckBackCard} faceDown size="sm" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="f7d-reveal-placeholder">
                      <Sparkles size={18} className="muted-icon" />
                      <span className="muted-xs">Bereit</span>
                    </div>
                  )}

                  <div className="f7d-reveal-meta">
                    <span className="muted-xs">
                      {state.lastDrawnByPlayerId ? (
                        <>
                          Gezogen von{' '}
                          <StyledPlayerName
                            playerId={state.lastDrawnByPlayerId}
                            players={players}
                            name={nameOf(state.lastDrawnByPlayerId)}
                            as="strong"
                          />
                        </>
                      ) : (
                        'Letzte Karte'
                      )}
                    </span>
                    {state.eventLog[0] && (
                      <div className="f7d-ticker-line">{state.eventLog[0]}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. INTERACTIVE PENDING ACTION MODAL CARD (Freeze, Flip 3, Geschenkpapier, Null-Tausch, Verschenke 3, etc.) */}
            {!isFinished && pendingAction && (
              <div className="surface-card f7d-action-card stack-sm">
                <div className="section-row-head">
                  <div className="player-ident" style={{ gap: 7 }}>
                    <Zap size={17} className="gold-icon" />
                    <strong>
                      {pendingAction.kind === 'freeze' && 'Freeze – Ziel einfrieren'}
                      {pendingAction.kind === 'flip3_pick_target' &&
                        'Flip 3 – Ziel zieht 3 Karten'}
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
                  <div className="muted-xs">
                    Warte auf Entscheidung von{' '}
                    <strong>{nameOf(pendingAction.actorId)}</strong>…
                  </div>
                ) : (
                  <>
                    {/* Target-player picker actions */}
                    {(pendingAction.kind === 'freeze' ||
                      pendingAction.kind === 'flip3_pick_target' ||
                      pendingAction.kind === 'geschenkkarte_pick_target' ||
                      pendingAction.kind === 'verschenke3_pick_target' ||
                      pendingAction.kind === 'second_chance_gift') && (
                      <div className="stack-xs">
                        <span className="muted-xs">
                          {pendingAction.kind === 'verschenke3_pick_target'
                            ? 'Bestimme erst, wer die nächste Karte geschenkt bekommt:'
                            : pendingAction.kind === 'geschenkkarte_pick_target'
                            ? 'Gewählte Person steigt sofort aus und erhält +10 Extrapunkte:'
                            : pendingAction.kind === 'freeze'
                            ? 'Gewählte Person steigt sofort mit ihren aktuellen Karten aus:'
                            : pendingAction.kind === 'flip3_pick_target'
                            ? 'Gewählte Person muss sofort 3 Karten ziehen:'
                            : 'Wem möchtest du deine überschüssige 2. Chance schenken?'}
                        </span>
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
                                  size={18}
                                />
                                <StyledPlayerName
                                  playerId={pid}
                                  players={players}
                                  name={nameOf(pid)}
                                />
                                {pid === pendingAction.actorId && (
                                  <span className="muted-xs">(Ich)</span>
                                )}
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Flipmas: Geschenkpapier pick which unwrapped number card to wrap */}
                    {pendingAction.kind === 'geschenkpapier_pick_card' && (
                      <div className="stack-xs">
                        <span className="muted-xs">
                          Tippe die Zahlenkarte an, die du verpacken möchtest (erlaubt ein Duplikat ohne Verzocken):
                        </span>
                        <div className="f7d-card-row">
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
                      </div>
                    )}

                    {/* Flipmas: Null Swap with another active player's unwrapped number card */}
                    {pendingAction.kind === 'null_swap' && (
                      <div className="stack-sm">
                        <span className="muted-xs">
                          Du darfst deine <strong>0</strong> gegen eine beliebige unverpackte Zahlenkarte einer aktiven Person tauschen (oder die 0 behalten):
                        </span>
                        {activeIds
                          .filter((pid) => pid !== pendingAction.actorId)
                          .map((pid) => {
                            const swappable = (
                              state.seats[pid]?.numberCards ?? []
                            ).filter((c) => !c.wrapped);
                            if (swappable.length === 0) return null;
                            const mySeat = state.seats[pendingAction.actorId];
                            return (
                              <div key={pid} className="stack-xs">
                                <StyledPlayerName
                                  playerId={pid}
                                  players={players}
                                  name={nameOf(pid)}
                                  as="strong"
                                />
                                <div className="f7d-card-row">
                                  {swappable.map((c) => {
                                    const alreadyHaveUnwrapped =
                                      mySeat?.numberCards.some(
                                        (mc) =>
                                          mc.value === c.value && !mc.wrapped
                                      );
                                    return (
                                      <PlayingCard
                                        key={c.id}
                                        card={c}
                                        size="xs"
                                        playable={!alreadyHaveUnwrapped}
                                        disabled={Boolean(alreadyHaveUnwrapped)}
                                        onClick={() => {
                                          if (alreadyHaveUnwrapped) return;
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
                          Null behalten (nicht tauschen)
                        </button>
                      </div>
                    )}

                    {/* Vengeance Hard: Flip 7 +15 self vs -15 attack */}
                    {pendingAction.kind === 'vengeance_flip7_choice' && (
                      <div className="stack-sm">
                        <button
                          type="button"
                          className="btn btn-primary btn-full"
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
                          <Sparkles size={16} />
                          <span>+15 Punkte für mich</span>
                        </button>
                        <span className="muted-xs">
                          Oder wähle jemanden für <strong>−15 Angriff</strong>:
                        </span>
                        <div className="chip-row">
                          {match.playerIds
                            .filter((pid) => pid !== pendingAction.actorId)
                            .map((pid, idx) => (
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
                                <Swords size={14} />
                                <PlayerAvatarDot
                                  playerId={pid}
                                  players={players}
                                  name={nameOf(pid)}
                                  color={colorOf(pid, idx)}
                                  size={16}
                                />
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

            {/* 4. ACTIVE TURN CONTROL BAR (Hit / Stay) */}
            {!isFinished && state.phase === 'playing' && !pendingAction && (
              <div className="surface-card f7d-turn-bar stack-sm">
                <div className="section-row-head">
                  <div className="player-ident" style={{ gap: 8 }}>
                    <PlayerAvatarDot
                      playerId={activeTurnPlayerId}
                      players={players}
                      name={nameOf(activeTurnPlayerId)}
                      color={colorOf(
                        activeTurnPlayerId,
                        match.playerIds.indexOf(activeTurnPlayerId)
                      )}
                      size={28}
                    />
                    <div>
                      <StyledPlayerName
                        playerId={activeTurnPlayerId}
                        players={players}
                        name={nameOf(activeTurnPlayerId)}
                        as="strong"
                      />
                      <span className="muted-xs block">
                        ist am Zug – Noch eine oder Stopp?
                      </span>
                    </div>
                  </div>
                  <strong className="mono" style={{ fontSize: '0.95rem' }}>
                    {roundPreview?.data.results[activeTurnPlayerId]?.ownPoints ?? 0}{' '}
                    Pkt.
                  </strong>
                </div>

                {turnCanControl ? (
                  <div className="inline-form">
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      style={{ flex: 1.3 }}
                      disabled={saving}
                      onClick={() => {
                        setDeckPulling(true);
                        if (deckPullTimerRef.current !== null) {
                          window.clearTimeout(deckPullTimerRef.current);
                        }
                        deckPullTimerRef.current = window.setTimeout(() => {
                          setDeckPulling(false);
                        }, 220);
                        const next = applyDigitalHit(
                          state,
                          match.playerIds,
                          config,
                          nameOf
                        );
                        void commitDigitalState(next);
                      }}
                    >
                      <Play size={18} />
                      <span>Noch eine!</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-lg"
                      style={{ flex: 1 }}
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
                      <Hand size={18} />
                      <span>Stopp</span>
                    </button>
                  </div>
                ) : (
                  <div className="muted-xs">
                    Warte auf den Zug von{' '}
                    <strong>{nameOf(activeTurnPlayerId)}</strong>…
                  </div>
                )}
              </div>
            )}

            {/* 5. ROUND SUMMARY & NEXT ROUND BUTTON */}
            {!isFinished && state.phase === 'round_summary' && roundPreview && (
              <div className="surface-card f7d-summary-card stack-sm">
                <div className="section-row-head">
                  <h3 className="card-title">
                    Runde {state.roundNumber} ausgewertet
                  </h3>
                  <span className="tag tag-gold">Gespeichert</span>
                </div>

                <div className="stack-xs">
                  {match.playerIds.map((pid, idx) => {
                    const res = roundPreview.data.results[pid];
                    return (
                      <div key={pid} className="f7d-summary-row">
                        <div className="player-ident" style={{ gap: 7 }}>
                          <PlayerAvatarDot
                            playerId={pid}
                            players={players}
                            name={nameOf(pid)}
                            color={colorOf(pid, idx)}
                            size={20}
                          />
                          <div>
                            <StyledPlayerName
                              playerId={pid}
                              players={players}
                              name={nameOf(pid)}
                              as="strong"
                            />
                            <span className="muted-xs block">
                              {res?.formulaText}
                            </span>
                          </div>
                        </div>
                        <strong
                          className={`mono ${
                            (res?.finalPoints ?? 0) > 0
                              ? 'pos-text'
                              : (res?.finalPoints ?? 0) < 0
                              ? 'neg-text'
                              : ''
                          }`}
                        >
                          {(res?.finalPoints ?? 0) > 0
                            ? `+${res?.finalPoints}`
                            : res?.finalPoints ?? 0}
                        </strong>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-full btn-lg"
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
                  <Play size={18} />
                  <span>Runde {state.roundNumber + 1} austeilen</span>
                </button>
              </div>
            )}

            {/* 6. OPEN TABLE: EVERY PLAYER'S CARDS & LIVE STATUS */}
            <div className="stack-sm">
              {match.playerIds.map((pid, idx) => {
                const pSeat = state.seats[pid];
                if (!pSeat) return null;
                const isTurn =
                  state.phase === 'playing' &&
                  !pendingAction &&
                  activeTurnPlayerId === pid;
                const livePts = roundPreview?.data.results[pid]?.ownPoints ?? 0;
                const totalPts = evaluation.totals[pid] ?? 0;
                const isDealer = idx === state.dealerIdx;

                return (
                  <div
                    key={pid}
                    className={`surface-card f7d-seat-card stack-xs ${
                      isTurn ? 'is-turn' : ''
                    } ${pSeat.status === 'busted' ? 'is-busted' : ''} ${
                      pSeat.status === 'stayed' ? 'is-stayed' : ''
                    } ${pSeat.status === 'flip7' ? 'is-flip7' : ''}`}
                  >
                    <div className="section-row-head">
                      <div className="player-ident" style={{ gap: 7 }}>
                        <PlayerAvatarDot
                          playerId={pid}
                          players={players}
                          name={nameOf(pid)}
                          color={colorOf(pid, idx)}
                          size={24}
                        />
                        <StyledPlayerName
                          playerId={pid}
                          players={players}
                          name={nameOf(pid)}
                          as="strong"
                        />
                        {isDealer && (
                          <span className="tag" style={{ fontSize: '0.66rem' }}>
                            Geber:in
                          </span>
                        )}
                      </div>

                      <div className="row-actions" style={{ gap: 6 }}>
                        <span
                          className={`tag ${
                            pSeat.status === 'flip7'
                              ? 'tag-gold'
                              : pSeat.status === 'busted'
                              ? 'tag-danger'
                              : pSeat.status === 'stayed'
                              ? ''
                              : 'tag-live'
                          }`}
                        >
                          {pSeat.status === 'flip7'
                            ? '✨ FLIP 7'
                            : pSeat.status === 'busted'
                            ? 'Verzockt'
                            : pSeat.status === 'stayed'
                            ? 'Stopp'
                            : `${pSeat.numberCards.length}/7`}
                        </span>
                        <span className="mono muted-xs">
                          Rd: <strong>{livePts}</strong> · Σ{' '}
                          <strong>{totalPts}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Special Status Badges (2. Chance, Geschenkkarte, Pending Wrap) */}
                    {(pSeat.hasSecondChance ||
                      pSeat.hasGiftCard ||
                      pSeat.pendingGiftWraps > 0) && (
                      <div className="chip-row">
                        {pSeat.hasSecondChance && (
                          <span className="tag tag-live">
                            <Shield size={11} /> 2. Chance aktiv
                          </span>
                        )}
                        {pSeat.hasGiftCard && (
                          <span className="tag tag-gold">
                            <Gift size={11} /> Geschenkkarte (+10)
                          </span>
                        )}
                        {pSeat.pendingGiftWraps > 0 && (
                          <span className="tag">
                            <Gift size={11} /> Geschenkpapier bereit ({pSeat.pendingGiftWraps}×)
                          </span>
                        )}
                      </div>
                    )}

                    {/* Player's Card Row (rendered with the bespoke PlayingCard engine!) */}
                    {pSeat.numberCards.length === 0 &&
                    pSeat.modifierCards.length === 0 ? (
                      <span className="muted-xs">Noch keine Karten ausliegen.</span>
                    ) : (
                      <div className="f7d-card-row">
                        {pSeat.numberCards.map((c) => {
                          const isNewest =
                            state.lastDrawnCard?.id === c.id &&
                            state.lastDrawnByPlayerId === pid;
                          return (
                            <PlayingCard
                              key={c.id}
                              card={c}
                              size="xs"
                              faceDown={pSeat.status === 'busted'}
                              highlighted={isNewest}
                              className={isNewest ? 'f7d-card-land' : ''}
                            />
                          );
                        })}
                        {pSeat.modifierCards.map((c) => {
                          const isNewest =
                            state.lastDrawnCard?.id === c.id &&
                            state.lastDrawnByPlayerId === pid;
                          return (
                            <PlayingCard
                              key={c.id}
                              card={c}
                              size="xs"
                              faceDown={
                                pSeat.status === 'busted' &&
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
                );
              })}
            </div>

            {/* 7. Collapsible Score Line Chart */}
            {showChart && match.rounds.length > 0 && (
              <div className="surface-card stack-sm">
                <h3 className="card-title">Punkteverlauf</h3>
                <ScoreLineChart
                  match={match}
                  players={players}
                  targetScore={config.targetScore}
                />
              </div>
            )}

            {/* 8. Compact Overall Standings */}
            <div className="surface-card stack-xs">
              <div className="section-row-head">
                <h3 className="card-title">Gesamtstand</h3>
                <span className="muted-xs">Ziel: {config.targetScore} Pkt.</span>
              </div>
              <div className="scoreboard-list">
                {sortedStandings.map((pid, rIdx) => {
                  const sc = evaluation.totals[pid] ?? 0;
                  const isLead =
                    rIdx === 0 && match.rounds.length > 0 && sc > 0;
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
                      <strong className="mono score-big">{sc}</strong>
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
