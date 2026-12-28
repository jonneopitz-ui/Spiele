import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Bomb,
  Check,
  Cloud,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import { CozyOnlyAvatar, PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { createId } from '../../core/db';
import { WizardDigitalMatchView } from './WizardDigitalMatchView';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, RoundRecord } from '../../core/types';
import {
  WIZARD_SPECIAL_CARDS,
  WIZARD_TRUMP_SUITS,
  buildWizardRoundResult,
  calculateWizardPlayerPoints,
  evaluateWizardMatch,
  getBiddingOrder,
  getDealerIdForRound,
  getDefaultTrumpForRound,
  getEffectiveBid,
  getTricksForRound,
} from './scoring';
import type {
  WizardConfig,
  WizardRoundData,
  WizardTrumpSuit,
} from './types';

type RoundEntryPhase = 'idle' | 'bidding' | 'tricks';

export const WizardMatchView: React.FC<
  MatchViewProps<WizardConfig, WizardRoundData>
> = (props) => {
  if (props.match.config.playMode === 'digital') {
    return <WizardDigitalMatchView {...props} />;
  }
  return <WizardScoringMatchView {...props} />;
};

const WizardScoringMatchView: React.FC<
  MatchViewProps<WizardConfig, WizardRoundData>
> = ({
  match,
  players,
  onSaveMatch,
  onBack,
  onRematch,
  readOnly = false,
}) => {
  const config = match.config;
  const evalResult = useMemo(() => evaluateWizardMatch(match), [match]);
  const { totals, totalRounds, isComplete, winnerIds } = evalResult;

  const isAnniversary = config.edition === 'anniversary';
  const hasBombeCard = isAnniversary && config.specialCards.includes('bombe');
  const hasWolkeCard = isAnniversary && config.specialCards.includes('wolke');

  const [entryPhase, setEntryPhase] = useState<RoundEntryPhase>('idle');
  const [editingRoundIdx, setEditingRoundIdx] = useState<number | null>(null);
  const [trumpSuit, setTrumpSuit] = useState<WizardTrumpSuit>('blue');
  const [bids, setBids] = useState<Record<string, number>>({});
  const [bidEntered, setBidEntered] = useState<Record<string, boolean>>({});
  const [hiddenBidStepIdx, setHiddenBidStepIdx] = useState<number>(0);
  const [hiddenBidRevealed, setHiddenBidRevealed] = useState<boolean>(false);
  const [wolkeDeltas, setWolkeDeltas] = useState<Record<string, -1 | 0 | 1>>({});
  const [tricks, setTricks] = useState<Record<string, number>>({});
  const [bombePlayed, setBombePlayed] = useState(false);
  const [showSpecialRef, setShowSpecialRef] = useState(false);
  const [saving, setSaving] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const activeRoundNumber =
    editingRoundIdx !== null
      ? match.rounds[editingRoundIdx]?.roundNumber ?? match.rounds.length + 1
      : match.rounds.length + 1;

  const tricksInRound = getTricksForRound(
    activeRoundNumber,
    match.playerIds.length,
    config
  );
  const dealerId = getDealerIdForRound(
    match.playerIds,
    activeRoundNumber,
    config.initialDealerIndex ?? 0
  );
  const biddingOrder = useMemo(
    () => getBiddingOrder(match.playerIds, dealerId),
    [match.playerIds, dealerId]
  );

  // Keep match status synced if completed
  useEffect(() => {
    if (readOnly) return;
    if (isComplete && match.status !== 'finished') {
      void onSaveMatch({
        ...match,
        status: 'finished',
        finishedAt: Date.now(),
        updatedAt: Date.now(),
        winnerIds,
      });
    }
  }, [isComplete, match, winnerIds, readOnly, onSaveMatch]);

  const startNewRound = () => {
    if (readOnly || isComplete) return;
    const nextRoundNum = match.rounds.length + 1;
    const initBids: Record<string, number> = {};
    const initEntered: Record<string, boolean> = {};
    const initTricks: Record<string, number> = {};
    const initWolke: Record<string, -1 | 0 | 1> = {};
    for (const pid of match.playerIds) {
      initBids[pid] = 0;
      initEntered[pid] = false;
      initTricks[pid] = 0;
      initWolke[pid] = 0;
    }
    setEditingRoundIdx(null);
    setTrumpSuit(
      getDefaultTrumpForRound(nextRoundNum, match.playerIds.length, config)
    );
    setBids(initBids);
    setBidEntered(initEntered);
    setHiddenBidStepIdx(0);
    setHiddenBidRevealed(false);
    setWolkeDeltas(initWolke);
    setTricks(initTricks);
    setBombePlayed(false);
    setEntryPhase('bidding');
  };

  const startEditRound = (roundIdx: number) => {
    if (readOnly) return;
    const rec = match.rounds[roundIdx];
    if (!rec) return;
    const initBids: Record<string, number> = {};
    const initEntered: Record<string, boolean> = {};
    const initTricks: Record<string, number> = {};
    const initWolke: Record<string, -1 | 0 | 1> = {};
    for (const pid of match.playerIds) {
      const e = rec.data?.entries?.[pid];
      initBids[pid] = e?.bid ?? 0;
      initEntered[pid] = true;
      initTricks[pid] = e?.tricks ?? 0;
      initWolke[pid] = e?.wolkeDelta ?? 0;
    }
    setEditingRoundIdx(roundIdx);
    setTrumpSuit(rec.data?.trumpSuit ?? 'blue');
    setBids(initBids);
    setBidEntered(initEntered);
    setHiddenBidStepIdx(match.playerIds.length);
    setHiddenBidRevealed(true);
    setWolkeDeltas(initWolke);
    setTricks(initTricks);
    setBombePlayed(Boolean(rec.data?.bombePlayed));
    setEntryPhase('tricks');
  };

  const cancelEntry = () => {
    setEntryPhase('idle');
    setEditingRoundIdx(null);
  };

  // Bidding calculations
  const totalBidSum = biddingOrder.reduce(
    (acc, pid) => acc + (bidEntered[pid] ? bids[pid] ?? 0 : 0),
    0
  );
  const allBidsEntered = biddingOrder.every((pid) => bidEntered[pid]);

  // Forbid-equal-bids check ("Stichzahl darf nicht aufgehen"):
  // Applies to the LAST bidder in open bidding once all previous bidders have placed their bids!
  const lastBidderId = biddingOrder[biddingOrder.length - 1];
  const prevBiddersAllDone = biddingOrder
    .slice(0, -1)
    .every((pid) => bidEntered[pid]);
  const prevBidsSum = biddingOrder
    .slice(0, -1)
    .reduce((acc, pid) => acc + (bids[pid] ?? 0), 0);
  const forbiddenBidForLast: number | null =
    config.forbidEqualBids && !config.hiddenBids && prevBiddersAllDone
      ? tricksInRound - prevBidsSum >= 0 &&
        tricksInRound - prevBidsSum <= tricksInRound
        ? tricksInRound - prevBidsSum
        : null
      : null;

  const bidsEqualTricksViolation =
    config.forbidEqualBids &&
    !config.hiddenBids &&
    allBidsEntered &&
    totalBidSum === tricksInRound;

  const expectedTricksSum = bombePlayed
    ? Math.max(0, tricksInRound - 1)
    : tricksInRound;
  const currentTricksSum = match.playerIds.reduce(
    (acc, pid) => acc + (tricks[pid] ?? 0),
    0
  );
  const tricksRemainingToAssign = expectedTricksSum - currentTricksSum;

  const handleConfirmBidsToTricks = () => {
    if (!allBidsEntered || bidsEqualTricksViolation) return;
    // Prefill tricks with 0 (or keep existing when returning from tricks)
    setEntryPhase('tricks');
  };

  const handleSaveRound = async () => {
    if (saving || readOnly || tricksRemainingToAssign !== 0) return;
    setSaving(true);
    try {
      const { scores, data } = buildWizardRoundResult({
        playerIds: match.playerIds,
        roundNumber: activeRoundNumber,
        tricksInRound,
        dealerId,
        trumpSuit,
        bombePlayed,
        bids,
        wolkeDeltas,
        tricks,
      });

      let nextRounds: RoundRecord<WizardRoundData>[];
      if (editingRoundIdx !== null && match.rounds[editingRoundIdx]) {
        nextRounds = match.rounds.map((r, i) =>
          i === editingRoundIdx
            ? { ...r, scores, data, timestamp: Date.now() }
            : r
        );
      } else {
        const newRec: RoundRecord<WizardRoundData> = {
          id: createId(),
          roundNumber: activeRoundNumber,
          timestamp: Date.now(),
          scores,
          data,
        };
        nextRounds = [...match.rounds, newRec];
      }

      const draftMatch: Match<WizardConfig, WizardRoundData> = {
        ...match,
        rounds: nextRounds,
      };
      const nextEval = evaluateWizardMatch(draftMatch);

      await onSaveMatch({
        ...draftMatch,
        status: nextEval.isComplete ? 'finished' : 'active',
        updatedAt: Date.now(),
        ...(nextEval.isComplete
          ? { finishedAt: Date.now(), winnerIds: nextEval.winnerIds }
          : { winnerIds: [] }),
      });

      setEntryPhase('idle');
      setEditingRoundIdx(null);
    } finally {
      setSaving(false);
    }
  };

  const sortedStandings = useMemo(
    () =>
      [...match.playerIds].sort(
        (a, b) => (totals[b] ?? 0) - (totals[a] ?? 0)
      ),
    [match.playerIds, totals]
  );

  // Build quick number options 0..tricksInRound (when tricksInRound <= 12 show pill grid, else stepper + quick pills)
  const bidNumbers = useMemo(
    () => Array.from({ length: tricksInRound + 1 }, (_, i) => i),
    [tricksInRound]
  );

  return (
    <div className="page-stack">
      {/* 1. Top Bar */}
      <div className="top-bar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>

        <div className="top-bar-title">
          <strong>Wizard</strong>
          <span className="muted-xs">
            Runde {Math.min(match.rounds.length + (isComplete ? 0 : 1), totalRounds)} /{' '}
            {totalRounds} ·{' '}
            {isAnniversary
              ? `Jubiläum (${config.specialCards.length} Sonderkarten)`
              : 'Grundspiel'}
          </span>
        </div>

        {isAnniversary ? (
          <button
            type="button"
            className={`icon-btn ${showSpecialRef ? 'wiz-btn-lit' : ''}`}
            onClick={() => setShowSpecialRef((v) => !v)}
            aria-label="Sonderkarten-Kurzübersicht"
            title="Sonderkarten-Kurzübersicht"
          >
            <Sparkles size={18} />
          </button>
        ) : (
          <div style={{ width: 40 }} />
        )}
      </div>

      {/* Collapsible Anniversary Special Card Quick-Reference */}
      {showSpecialRef && isAnniversary && (
        <div className="surface-card stack-xs">
          <div className="section-row-head">
            <strong>Aktive Sonderkarten (Kurzregeln)</strong>
            <button
              type="button"
              className="text-btn"
              onClick={() => setShowSpecialRef(false)}
            >
              Schließen
            </button>
          </div>
          <div className="stack-xs">
            {WIZARD_SPECIAL_CARDS.filter((c) =>
              config.specialCards.includes(c.id)
            ).map((card) => (
              <div key={card.id} className="wiz-ref-row">
                <strong>{card.name}:</strong>{' '}
                <span className="muted-xs">{card.shortRule}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Victory Banner */}
      {isComplete && winnerIds.length > 0 && (
        <div className="surface-card banner-winner stack-md">
          <div className="player-ident">
            <Trophy size={26} className="gold-icon" />
            <div>
              <h2 style={{ margin: 0 }}>
                {winnerIds.length === 1
                  ? `${nameOf(winnerIds[0])} gewinnt!`
                  : 'Geteilter Sieg!'}
              </h2>
              <span className="muted-xs">
                Alle {totalRounds} Stichrunden abgeschlossen · Höchststand:{' '}
                <strong>{totals[winnerIds[0]] ?? 0} Punkte</strong>
              </span>
            </div>
          </div>

          <div className="inline-form">
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={() => onRematch(match)}
            >
              <RotateCcw size={16} />
              <span>Revanche</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={onBack}>
              Zurück
            </button>
          </div>
        </div>
      )}

      {/* 3. ACTIVE ROUND ENTRY PANEL (Step 1: Bidding -> Step 2: Tricks & Scoring) */}
      {entryPhase !== 'idle' ? (
        <div className="surface-card wiz-entry-card stack-md">
          <div className="section-row-head">
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>
                {editingRoundIdx !== null
                  ? `Runde ${activeRoundNumber} bearbeiten`
                  : `Runde ${activeRoundNumber} von ${totalRounds}`}
              </h3>
              <span className="muted-xs">
                {tricksInRound} {tricksInRound === 1 ? 'Stich' : 'Stiche'} · Geber:in:{' '}
                <strong>{nameOf(dealerId)}</strong>
              </span>
            </div>
            <button
              type="button"
              className="mini-icon-btn"
              onClick={cancelEntry}
              aria-label="Abbrechen"
            >
              <X size={16} />
            </button>
          </div>

          {/* Optional Trump Suit Picker */}
          <div className="stack-xs">
            <span className="field-label" style={{ marginBottom: 0 }}>
              Trumpffarbe
            </span>
            <div className="wiz-trump-row">
              {WIZARD_TRUMP_SUITS.map((suit) => {
                const active = trumpSuit === suit.id;
                return (
                  <button
                    key={suit.id}
                    type="button"
                    className={`wiz-trump-btn ${active ? 'active' : ''}`}
                    style={
                      active
                        ? {
                            borderColor: suit.color,
                            backgroundColor: `color-mix(in srgb, ${suit.color} 22%, transparent)`,
                          }
                        : undefined
                    }
                    onClick={() => setTrumpSuit(suit.id)}
                  >
                    <span
                      className="dot"
                      style={{ backgroundColor: suit.color }}
                    />
                    <span>{suit.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 1: BIDDING (Stichvorhersage) */}
          {entryPhase === 'bidding' && (
            <div className="stack-md">
              <div className="section-row-head">
                <strong style={{ fontSize: '0.9rem' }}>
                  1. Stichvorhersage ({config.hiddenBids ? 'verdeckt' : 'im Uhrzeigersinn'})
                </strong>
                {!config.hiddenBids && (
                  <span
                    className={`tag ${
                      bidsEqualTricksViolation ? 'tag-danger' : 'tag-live'
                    }`}
                  >
                    Summe: {totalBidSum} / {tricksInRound}
                  </span>
                )}
              </div>

              {config.hiddenBids && !hiddenBidRevealed ? (
                /* Hidden Bid Step-by-Step Handoff */
                (() => {
                  const curBidPid = biddingOrder[hiddenBidStepIdx];
                  if (!curBidPid) return null;
                  const curVal = bids[curBidPid] ?? 0;
                  return (
                    <div className="wiz-hidden-bid-box stack-md">
                      <div className="player-ident" style={{ justifyContent: 'center', gap: 8 }}>
                        <PlayerAvatarDot
                          playerId={curBidPid}
                          players={players}
                          name={nameOf(curBidPid)}
                          color={colorOf(curBidPid)}
                          size={28}
                        />
                        <StyledPlayerName
                          playerId={curBidPid}
                          players={players}
                          name={nameOf(curBidPid)}
                          as="strong"
                        />
                        <span className="muted-xs">
                          ({hiddenBidStepIdx + 1}/{biddingOrder.length})
                        </span>
                      </div>

                      <div className="wiz-num-grid">
                        {bidNumbers.map((num) => (
                          <button
                            key={num}
                            type="button"
                            className={`wiz-num-btn mono ${
                              bidEntered[curBidPid] && curVal === num ? 'selected' : ''
                            }`}
                            onClick={() => {
                              setBids((prev) => ({ ...prev, [curBidPid]: num }));
                              setBidEntered((prev) => ({
                                ...prev,
                                [curBidPid]: true,
                              }));
                            }}
                          >
                            {num}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary btn-full"
                        disabled={!bidEntered[curBidPid]}
                        onClick={() => {
                          if (hiddenBidStepIdx < biddingOrder.length - 1) {
                            setHiddenBidStepIdx(hiddenBidStepIdx + 1);
                          } else {
                            setHiddenBidRevealed(true);
                          }
                        }}
                      >
                        {hiddenBidStepIdx < biddingOrder.length - 1 ? (
                          <>
                            <EyeOff size={16} />
                            <span>
                              Verdecken &amp; weiter an{' '}
                              {nameOf(biddingOrder[hiddenBidStepIdx + 1])}
                            </span>
                          </>
                        ) : (
                          <>
                            <Eye size={16} />
                            <span>Alle Vorhersagen aufdecken</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })()
              ) : (
                /* Open Clockwise Bidding List */
                <div className="stack-sm">
                  {biddingOrder.map((pid, orderIdx) => {
                    const isLast = pid === lastBidderId;
                    const isDealer = pid === dealerId;
                    const curBid = bids[pid] ?? 0;
                    const entered = Boolean(bidEntered[pid]);

                    return (
                      <div key={pid} className="wiz-bid-row stack-xs">
                        <div className="section-row-head">
                          <div className="player-ident" style={{ gap: 7 }}>
                            <span className="muted-xs mono">{orderIdx + 1}.</span>
                            <PlayerAvatarDot
                              playerId={pid}
                              players={players}
                              name={nameOf(pid)}
                              color={colorOf(pid, match.playerIds.indexOf(pid))}
                              size={22}
                            />
                            <StyledPlayerName
                              playerId={pid}
                              players={players}
                              name={nameOf(pid)}
                              as="strong"
                            />
                            {isDealer && (
                              <span className="tag" style={{ fontSize: '0.68rem' }}>
                                Geber:in
                              </span>
                            )}
                          </div>
                          {entered && (
                            <strong className="mono" style={{ fontSize: '0.95rem' }}>
                              Tipp: {curBid}
                            </strong>
                          )}
                        </div>

                        {tricksInRound <= 10 ? (
                          <div className="wiz-num-grid">
                            {bidNumbers.map((num) => {
                              const forbidden =
                                isLast && forbiddenBidForLast === num;
                              const selected = entered && curBid === num;
                              return (
                                <button
                                  key={num}
                                  type="button"
                                  disabled={forbidden}
                                  className={`wiz-num-btn mono ${
                                    selected ? 'selected' : ''
                                  } ${forbidden ? 'forbidden' : ''}`}
                                  title={
                                    forbidden
                                      ? `Gesperrt (Stichzahl ${tricksInRound} darf nicht aufgehen)`
                                      : undefined
                                  }
                                  onClick={() => {
                                    setBids((prev) => ({ ...prev, [pid]: num }));
                                    setBidEntered((prev) => ({
                                      ...prev,
                                      [pid]: true,
                                    }));
                                  }}
                                >
                                  {forbidden ? <Ban size={13} /> : num}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          /* Stepper for big rounds (11..20 tricks) */
                          <div className="wiz-stepper-row">
                            <button
                              type="button"
                              className="mini-icon-btn"
                              disabled={!entered || curBid <= 0}
                              onClick={() => {
                                const next = Math.max(0, curBid - 1);
                                setBids((prev) => ({ ...prev, [pid]: next }));
                                setBidEntered((prev) => ({ ...prev, [pid]: true }));
                              }}
                            >
                              <Minus size={15} />
                            </button>
                            <button
                              type="button"
                              className={`wiz-num-btn mono ${
                                entered ? 'selected' : ''
                              }`}
                              style={{ minWidth: 54 }}
                              onClick={() =>
                                setBidEntered((prev) => ({ ...prev, [pid]: true }))
                              }
                            >
                              {entered ? curBid : '0 tippen'}
                            </button>
                            <button
                              type="button"
                              className="mini-icon-btn"
                              disabled={curBid >= tricksInRound}
                              onClick={() => {
                                const next = entered
                                  ? Math.min(tricksInRound, curBid + 1)
                                  : 1;
                                setBids((prev) => ({ ...prev, [pid]: next }));
                                setBidEntered((prev) => ({ ...prev, [pid]: true }));
                              }}
                            >
                              <Plus size={15} />
                            </button>
                            {isLast && forbiddenBidForLast !== null && (
                              <span className="muted-xs" style={{ color: '#ef4444' }}>
                                ≠ {forbiddenBidForLast}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {bidsEqualTricksViolation && (
                    <div className="inline-hint hint-warn">
                      <Ban size={15} />
                      <span>
                        <strong>Stichzahl darf nicht aufgehen!</strong> Aktuell sind genau{' '}
                        {tricksInRound} von {tricksInRound} Stichen angesagt – bitte letzte Vorhersage anpassen.
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-primary btn-full"
                    disabled={!allBidsEntered || bidsEqualTricksViolation}
                    onClick={handleConfirmBidsToTricks}
                  >
                    <Check size={17} />
                    <span>Stiche spielen → Auswertung</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: ACTUAL TRICKS & SCORE CONFIRMATION */}
          {entryPhase === 'tricks' && (
            <div className="stack-md">
              <div className="section-row-head">
                <strong style={{ fontSize: '0.9rem' }}>
                  2. Gemachte Stiche eintragen
                </strong>
                <span
                  className={`tag ${
                    tricksRemainingToAssign === 0 ? 'tag-live' : 'tag-gold'
                  }`}
                >
                  Verteilt: {currentTricksSum} / {expectedTricksSum}
                </span>
              </div>

              {/* Anniversary Bombe Toggle */}
              {hasBombeCard && (
                <button
                  type="button"
                  className={`toggle-row-btn ${bombePlayed ? 'selected' : ''}`}
                  onClick={() => setBombePlayed((b) => !b)}
                >
                  <Bomb size={17} />
                  <span>Bombe gespielt (1 Stich vernichtet → {Math.max(0, tricksInRound - 1)} Stiche)</span>
                  <span className="toggle-check">
                    {bombePlayed ? 'Aktiv' : 'Aus'}
                  </span>
                </button>
              )}

              <div className="stack-xs">
                {biddingOrder.map((pid) => {
                  const baseBid = bids[pid] ?? 0;
                  const wDelta = wolkeDeltas[pid] ?? 0;
                  const effBid = getEffectiveBid(baseBid, wDelta);
                  const curTricks = tricks[pid] ?? 0;
                  const preview = calculateWizardPlayerPoints(effBid, curTricks);

                  return (
                    <div key={pid} className="wiz-trick-row stack-xs">
                      <div className="section-row-head">
                        <div className="player-ident" style={{ gap: 7 }}>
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
                            <span className="muted-xs block">
                              Tipp: <strong className="mono">{effBid}</strong>
                              {wDelta !== 0
                                ? ` (Wolke ${wDelta > 0 ? '+1' : '−1'})`
                                : ''}
                            </span>
                          </div>
                        </div>

                        <div className="row-actions" style={{ gap: 8 }}>
                          <strong
                            className={`mono ${
                              preview.hit ? 'pos-text' : 'neg-text'
                            }`}
                          >
                            {preview.points > 0
                              ? `+${preview.points}`
                              : preview.points}
                          </strong>

                          <div className="wiz-stepper-row">
                            <button
                              type="button"
                              className="mini-icon-btn"
                              disabled={curTricks <= 0}
                              onClick={() =>
                                setTricks((prev) => ({
                                  ...prev,
                                  [pid]: Math.max(0, (prev[pid] ?? 0) - 1),
                                }))
                              }
                              aria-label={`${nameOf(pid)} Stich verringern`}
                            >
                              <Minus size={15} />
                            </button>
                            <span className="mono wiz-trick-val">{curTricks}</span>
                            <button
                              type="button"
                              className="mini-icon-btn"
                              disabled={curTricks >= expectedTricksSum}
                              onClick={() =>
                                setTricks((prev) => ({
                                  ...prev,
                                  [pid]: Math.min(
                                    expectedTricksSum,
                                    (prev[pid] ?? 0) + 1
                                  ),
                                }))
                              }
                              aria-label={`${nameOf(pid)} Stich erhöhen`}
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Quick 1-Tap "Genau getroffen" + Anniversary Wolke ±1 */}
                      <div className="row-actions" style={{ gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="cozy-avatar-cat-pill"
                          onClick={() =>
                            setTricks((prev) => ({
                              ...prev,
                              [pid]: Math.min(expectedTricksSum, effBid),
                            }))
                          }
                        >
                          Genau ({effBid})
                        </button>

                        {hasWolkeCard && (
                          <div className="row-actions" style={{ gap: 4 }}>
                            <Cloud size={13} className="muted-icon" />
                            {([-1, 0, 1] as const).map((d) => (
                              <button
                                key={d}
                                type="button"
                                disabled={d === -1 && baseBid === 0}
                                className={`cozy-avatar-cat-pill ${
                                  wDelta === d ? 'active' : ''
                                }`}
                                onClick={() =>
                                  setWolkeDeltas((prev) => ({
                                    ...prev,
                                    [pid]: d,
                                  }))
                                }
                              >
                                {d === 0 ? 'Wolke 0' : d > 0 ? 'Wolke +1' : 'Wolke −1'}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {tricksRemainingToAssign !== 0 && (
                <div className="inline-hint hint-warn">
                  <span>
                    {tricksRemainingToAssign > 0
                      ? `Noch ${tricksRemainingToAssign} ${
                          tricksRemainingToAssign === 1 ? 'Stich' : 'Stiche'
                        } zu vergeben.`
                      : `${Math.abs(tricksRemainingToAssign)} ${
                          Math.abs(tricksRemainingToAssign) === 1
                            ? 'Stich'
                            : 'Stiche'
                        } zu viel eingetragen!`}
                  </span>
                </div>
              )}

              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEntryPhase('bidding')}
                >
                  Tipps ändern
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={tricksRemainingToAssign !== 0 || saving}
                  onClick={() => void handleSaveRound()}
                >
                  <Check size={17} />
                  <span>Runde {activeRoundNumber} speichern</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Primary CTA to start next round */
        !isComplete &&
        !readOnly && (
          <div className="surface-card stack-sm">
            <div className="section-row-head">
              <div className="player-ident" style={{ gap: 7 }}>
                <Wand2 size={18} color="#8b5cf6" />
                <div>
                  <strong>
                    Nächste Runde: {match.rounds.length + 1} / {totalRounds}
                  </strong>
                  <span className="muted-xs block">
                    {getTricksForRound(
                      match.rounds.length + 1,
                      match.playerIds.length,
                      config
                    )}{' '}
                    {getTricksForRound(
                      match.rounds.length + 1,
                      match.playerIds.length,
                      config
                    ) === 1
                      ? 'Karte'
                      : 'Karten'}{' '}
                    · Geber:in:{' '}
                    <StyledPlayerName
                      playerId={getDealerIdForRound(
                        match.playerIds,
                        match.rounds.length + 1,
                        config.initialDealerIndex ?? 0
                      )}
                      players={players}
                      name={nameOf(
                        getDealerIdForRound(
                          match.playerIds,
                          match.rounds.length + 1,
                          config.initialDealerIndex ?? 0
                        )
                      )}
                    />
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-full btn-lg"
              onClick={startNewRound}
            >
              <Plus size={19} />
              <span>Runde {match.rounds.length + 1} eintragen</span>
            </button>
          </div>
        )
      )}

      {/* 4. Live Standings */}
      <div className="surface-card stack-sm">
        <h3 className="card-title">Zwischenstand</h3>
        <div className="scoreboard-list">
          {sortedStandings.map((pid, rankIdx) => {
            const score = totals[pid] ?? 0;
            const isLeader =
              match.rounds.length > 0 &&
              score === (totals[sortedStandings[0]] ?? 0);
            return (
              <div
                key={pid}
                className={`score-row ${isLeader ? 'leader-row' : ''}`}
              >
                <div className="player-ident" style={{ gap: 8 }}>
                  <span className="muted-xs mono">{rankIdx + 1}.</span>
                  <PlayerAvatarDot
                    playerId={pid}
                    players={players}
                    name={nameOf(pid)}
                    color={colorOf(pid, match.playerIds.indexOf(pid))}
                    size={28}
                  />
                  <StyledPlayerName
                    playerId={pid}
                    players={players}
                    name={nameOf(pid)}
                    as="strong"
                  />
                  {isLeader && <Crown size={14} className="gold-icon" />}
                </div>
                <strong
                  className={`mono score-big ${score < 0 ? 'neg-text' : ''}`}
                >
                  {score}
                </strong>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Classic Wizard Scorepad Table */}
      {match.rounds.length > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Wahrheitsblock ({match.rounds.length}/{totalRounds})</h3>
            <span className="muted-xs">Tipp / Stiche · Punkte</span>
          </div>

          <div className="table-scroll">
            <table className="rounds-table">
              <thead>
                <tr>
                  <th>Rd.</th>
                  {match.playerIds.map((pid, idx) => {
                    const pName = nameOf(pid);
                    return (
                      <th key={pid}>
                        <span className="cozy-th-player">
                          <CozyOnlyAvatar
                            playerId={pid}
                            players={players}
                            name={pName}
                            color={colorOf(pid, idx)}
                            size={18}
                          />
                          <StyledPlayerName
                            playerId={pid}
                            players={players}
                            name={pName}
                          />
                        </span>
                      </th>
                    );
                  })}
                  {!readOnly && <th aria-label="Bearbeiten" />}
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const running: Record<string, number> = {};
                  for (const pid of match.playerIds) {
                    running[pid] = match.initialScores?.[pid] ?? 0;
                  }
                  const computedRows = match.rounds.map((r, rIdx) => {
                    const snap: Record<string, number> = {};
                    for (const pid of match.playerIds) {
                      running[pid] = (running[pid] ?? 0) + (r.scores[pid] ?? 0);
                      snap[pid] = running[pid];
                    }
                    return { r, rIdx, snap };
                  });

                  return computedRows.reverse().map(({ r, rIdx, snap }) => {
                    const trumpInfo = WIZARD_TRUMP_SUITS.find(
                      (s) => s.id === r.data?.trumpSuit
                    );
                    return (
                      <tr key={r.id}>
                        <td className="mono muted-xs">
                          <span className="player-ident" style={{ gap: 4 }}>
                            {trumpInfo && (
                              <span
                                className="dot"
                                style={{
                                  width: 7,
                                  height: 7,
                                  backgroundColor: trumpInfo.color,
                                }}
                                title={`Trumpf: ${trumpInfo.label}`}
                              />
                            )}
                            R{r.roundNumber}
                          </span>
                        </td>
                        {match.playerIds.map((pid) => {
                          const e = r.data?.entries?.[pid];
                          const effBid = e
                            ? getEffectiveBid(e.bid, e.wolkeDelta ?? 0)
                            : 0;
                          return (
                            <td key={pid} className="mono">
                              {e ? (
                                <div className="wiz-cell">
                                  <span
                                    className={`wiz-cell-delta ${
                                      e.hit ? 'pos-text' : 'neg-text'
                                    }`}
                                  >
                                    {snap[pid]}
                                  </span>
                                  <span className="muted-xs">
                                    {effBid}/{e.tricks}
                                  </span>
                                </div>
                              ) : (
                                '–'
                              )}
                            </td>
                          );
                        })}
                        {!readOnly && (
                          <td>
                            <button
                              type="button"
                              className="mini-icon-btn"
                              onClick={() => startEditRound(rIdx)}
                              aria-label={`Runde ${r.roundNumber} bearbeiten`}
                            >
                              <Edit3 size={13} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
