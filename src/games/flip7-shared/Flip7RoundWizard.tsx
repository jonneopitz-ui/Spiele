import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  Gift,
  Keyboard,
  LayoutGrid,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { CozyOnlyAvatar, PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, Player } from '../../core/types';
import {
  CLASSIC_MODIFIERS,
  CLASSIC_NUMBERS,
  VENGEANCE_MODIFIERS,
  VENGEANCE_NUMBERS,
  calculateFullRound,
  calculatePlayerOwnScore,
  createEmptyPlayerInput,
  isFlipmas,
  isPlayerFlip7,
  isVengeanceHard,
} from './scoring';
import type {
  Flip7Config,
  Flip7PlayerRoundInput,
  Flip7RoundData,
} from './types';

interface Flip7RoundWizardProps {
  match: Match<Flip7Config, Flip7RoundData>;
  players: Player[];
  roundNumber: number;
  existingTotalsBeforeRound: Record<string, number>;
  initialInputs?: Record<string, Flip7PlayerRoundInput>;
  isEditing?: boolean;
  onCancel: () => void;
  onCommit: (scores: Record<string, number>, data: Flip7RoundData) => Promise<void>;
}

export const Flip7RoundWizard: React.FC<Flip7RoundWizardProps> = ({
  match,
  players,
  roundNumber,
  existingTotalsBeforeRound,
  initialInputs,
  isEditing = false,
  onCancel,
  onCommit,
}) => {
  const config = match.config;
  const isVengeance = config.edition === 'vengeance';
  const isHard = isVengeanceHard(config);
  const isChristmas = isFlipmas(config);

  const [inputs, setInputs] = useState<Record<string, Flip7PlayerRoundInput>>(() => {
    const map: Record<string, Flip7PlayerRoundInput> = {};
    for (const pid of match.playerIds) {
      if (initialInputs?.[pid]) {
        map[pid] = {
          ...initialInputs[pid],
          numberCards: [...initialInputs[pid].numberCards],
          modifierCards: [...initialInputs[pid].modifierCards],
        };
      } else {
        map[pid] = createEmptyPlayerInput(pid);
      }
    }
    return map;
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [step, setStep] = useState<'entry' | 'review'>('entry');
  const [saving, setSaving] = useState(false);

  const currentPlayerId = match.playerIds[activeIndex];
  const currentInput = inputs[currentPlayerId] ?? createEmptyPlayerInput(currentPlayerId);
  const currentName = getPlayerName(currentPlayerId, players, match);
  const currentColor = getPlayerColor(currentPlayerId, players, activeIndex);
  const otherPlayerIds = match.playerIds.filter((pid) => pid !== currentPlayerId);

  const updateCurrent = (updater: (prev: Flip7PlayerRoundInput) => Flip7PlayerRoundInput) => {
    setInputs((prev) => ({
      ...prev,
      [currentPlayerId]: updater(prev[currentPlayerId] ?? createEmptyPlayerInput(currentPlayerId)),
    }));
  };

  const ownPreview = useMemo(
    () => calculatePlayerOwnScore(currentInput, config),
    [currentInput, config]
  );

  const fullRoundPreview = useMemo(
    () => calculateFullRound(match.playerIds, inputs, config),
    [match.playerIds, inputs, config]
  );

  const currentFlip7 = isPlayerFlip7(currentInput);
  const needsAttackTarget =
    isHard &&
    currentFlip7 &&
    currentInput.flip7Choice === 'attack' &&
    (!currentInput.flip7TargetPlayerId || currentInput.flip7TargetPlayerId === currentPlayerId);

  const numberList = isVengeance ? VENGEANCE_NUMBERS : CLASSIC_NUMBERS;
  const modifierList = isVengeance ? VENGEANCE_MODIFIERS : CLASSIC_MODIFIERS;

  const countOfCard = (num: number) =>
    currentInput.numberCards.filter((c) => c === num).length;

  const toggleNumberCard = (num: number) => {
    if (currentInput.isBust) return;
    updateCurrent((prev) => {
      const count = prev.numberCards.filter((c) => c === num).length;
      const totalSelected = prev.numberCards.length;

      // Special rule in Vengeance: Lucky 13 allows two 13s!
      if (isVengeance && num === 13) {
        if (count === 0) {
          if (totalSelected >= 7) return prev;
          return { ...prev, numberCards: [...prev.numberCards, 13].sort((a, b) => a - b) };
        }
        if (count === 1) {
          if (totalSelected < 7) {
            return { ...prev, numberCards: [...prev.numberCards, 13].sort((a, b) => a - b) };
          }
          // Already at 7 cards -> remove the single 13
          return { ...prev, numberCards: prev.numberCards.filter((c) => c !== 13) };
        }
        // count === 2 -> remove both 13s
        return { ...prev, numberCards: prev.numberCards.filter((c) => c !== 13) };
      }

      if (count > 0) {
        return { ...prev, numberCards: prev.numberCards.filter((c) => c !== num) };
      }
      if (totalSelected >= 7) return prev;
      return { ...prev, numberCards: [...prev.numberCards, num].sort((a, b) => a - b) };
    });
  };

  /** Flipmas Geschenkpapier: add one wrapped duplicate of an already-held number card (1..12) */
  const addFlipmasWrappedCopy = (num: number) => {
    if (!isChristmas || currentInput.isBust || num <= 0) return;
    updateCurrent((prev) => {
      if (prev.numberCards.length >= 7) return prev;
      const existingCount = prev.numberCards.filter((c) => c === num).length;
      // Max 4 copies (1 original + up to 3 Geschenkpapier cards in the deck) and never more than exist in deck
      if (existingCount === 0 || existingCount >= Math.min(4, num)) return prev;
      return {
        ...prev,
        numberCards: [...prev.numberCards, num].sort((a, b) => a - b),
      };
    });
  };

  const removeOneNumberCopy = (num: number) => {
    if (currentInput.isBust) return;
    updateCurrent((prev) => {
      const idx = prev.numberCards.indexOf(num);
      if (idx < 0) return prev;
      const next = [...prev.numberCards];
      next.splice(idx, 1);
      return { ...prev, numberCards: next };
    });
  };

  const toggleModifierCard = (val: number) => {
    // In Classic & Vengeance Normal, modifiers are locked when busted
    if (currentInput.isBust && !isHard) return;
    updateCurrent((prev) => {
      const exists = prev.modifierCards.includes(val);
      const nextMods = exists
        ? prev.modifierCards.filter((m) => m !== val)
        : [...prev.modifierCards, val].sort((a, b) => Math.abs(a) - Math.abs(b));
      return { ...prev, modifierCards: nextMods };
    });
  };

  const toggleBust = () => {
    updateCurrent((prev) => {
      const nextBust = !prev.isBust;
      if (nextBust) {
        return {
          ...prev,
          isBust: true,
          numberCards: [],
          hasMultiplier: false,
          // Keep negative penalty cards in Vengeance Hard!
          modifierCards: isHard ? prev.modifierCards : [],
          hasGiftCard: false,
          directIsFlip7: false,
          directBasePoints: isHard ? Math.min(0, prev.directBasePoints) : 0,
        };
      }
      return { ...prev, isBust: false };
    });
  };

  const handleNext = () => {
    if (needsAttackTarget) return;
    if (activeIndex < match.playerIds.length - 1) {
      setActiveIndex(activeIndex + 1);
    } else {
      setStep('review');
    }
  };

  const handlePrev = () => {
    if (step === 'review') {
      setStep('entry');
      setActiveIndex(match.playerIds.length - 1);
      return;
    }
    if (activeIndex > 0) {
      setActiveIndex(activeIndex - 1);
    } else {
      onCancel();
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onCommit(fullRoundPreview.scores, fullRoundPreview.data);
    } finally {
      setSaving(false);
    }
  };

  // ---------------- REVIEW STEP ----------------
  if (step === 'review') {
    return (
      <div className="wizard-shell">
        <div className="wizard-header">
          <button type="button" className="icon-btn" onClick={handlePrev} aria-label="Zurück">
            <ArrowLeft size={20} />
          </button>
          <div className="wizard-title">
            <strong>Runde {roundNumber} prüfen</strong>
            <span className="muted-xs">
              {isEditing ? 'Korrektur speichern' : 'Tippe eine Person zum Ändern'}
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Abbrechen">
            <X size={20} />
          </button>
        </div>

        <div className="wizard-body stack-sm">
          {match.playerIds.map((pid, idx) => {
            const name = getPlayerName(pid, players, match);
            const color = getPlayerColor(pid, players, idx);
            const res = fullRoundPreview.data.results[pid];
            const prevTotal = existingTotalsBeforeRound[pid] ?? 0;
            const nextTotal = prevTotal + res.finalPoints;
            const incomingFrom = fullRoundPreview.data.attacks
              .filter((a) => a.toPlayerId === pid)
              .map((a) => getPlayerName(a.fromPlayerId, players, match));

            return (
              <button
                key={pid}
                type="button"
                className="review-player-card"
                onClick={() => {
                  setActiveIndex(idx);
                  setStep('entry');
                }}
              >
                <div className="review-card-top">
                  <div className="player-ident">
                    <PlayerAvatarDot
                      playerId={pid}
                      players={players}
                      name={name}
                      color={color}
                      size={26}
                    />
                    <strong>{name}</strong>
                    {res.isFlip7 && <span className="tag tag-gold">Flip 7</span>}
                    {res.isBust && <span className="tag tag-danger">Verzockt</span>}
                  </div>
                  <div className="review-score-col">
                    <span
                      className={`delta-badge ${
                        res.finalPoints > 0
                          ? 'pos'
                          : res.finalPoints < 0
                          ? 'neg'
                          : 'zero'
                      }`}
                    >
                      {res.finalPoints > 0 ? `+${res.finalPoints}` : res.finalPoints}
                    </span>
                    <span className="muted-xs mono">
                      Gesamt: <strong>{nextTotal}</strong>
                    </span>
                  </div>
                </div>
                <div className="review-formula">
                  <span>{res.formulaText}</span>
                  <Edit3 size={14} className="muted-icon" />
                </div>
                {incomingFrom.length > 0 && (
                  <div className="attack-pill">
                    <Swords size={13} />
                    <span>
                      {res.incomingAttacks} durch Flip-7-Angriff von {incomingFrom.join(', ')}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="wizard-footer">
          <button
            type="button"
            className="btn btn-primary btn-full btn-lg"
            disabled={saving}
            onClick={handleSave}
          >
            <Check size={20} />
            <span>{saving ? 'Speichert…' : isEditing ? 'Änderungen speichern' : 'Runde speichern'}</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------- ENTRY STEP ----------------
  const nextPlayerName =
    activeIndex < match.playerIds.length - 1
      ? getPlayerName(match.playerIds[activeIndex + 1], players, match)
      : null;

  const hasZeroCard = currentInput.numberCards.includes(0);

  return (
    <div className="wizard-shell">
      <div className="wizard-header">
        <button type="button" className="icon-btn" onClick={handlePrev} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>
        <div className="wizard-title">
          <strong>
            Runde {roundNumber} · {activeIndex + 1}/{match.playerIds.length}
          </strong>
          <span className="muted-xs">
            {isVengeance ? (isHard ? 'Echt fies · Schwer' : 'Echt fies · Normal') : 'Flip 7 Basis'}
          </span>
        </div>
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Abbrechen">
          <X size={20} />
        </button>
      </div>

      {/* Quick jump pills for all players */}
      <div className="player-progress-strip">
        {match.playerIds.map((pid, idx) => {
          const pName = getPlayerName(pid, players, match);
          const pColor = getPlayerColor(pid, players, idx);
          const previewRes = fullRoundPreview.data.results[pid];
          return (
            <button
              key={pid}
              type="button"
              className={`progress-pill ${idx === activeIndex ? 'current' : ''}`}
              onClick={() => setActiveIndex(idx)}
            >
              <PlayerAvatarDot
                playerId={pid}
                players={players}
                name={pName}
                color={pColor}
                size={20}
              />
              <span className="pill-name">{pName}</span>
              <span className="pill-pts mono">{previewRes.ownPoints}</span>
            </button>
          );
        })}
      </div>

      <div className="wizard-body stack-md">
        {/* Current Player Header + Entry Mode Toggle */}
        <div className="entry-player-banner">
          <div className="player-ident">
            <PlayerAvatarDot
              playerId={currentPlayerId}
              players={players}
              name={currentName}
              color={currentColor}
              size={42}
              minimalVariant="avatar-dot"
            />
            <div>
              <h2 className="player-heading">{currentName}</h2>
              <span className="muted-xs">
                Aktuell: {existingTotalsBeforeRound[currentPlayerId] ?? 0} Pkt.
              </span>
            </div>
          </div>

          <div className="segmented-control compact">
            <button
              type="button"
              className={currentInput.entryMode === 'cards' ? 'active' : ''}
              onClick={() => updateCurrent((p) => ({ ...p, entryMode: 'cards' }))}
            >
              <LayoutGrid size={14} />
              <span>Karten</span>
            </button>
            <button
              type="button"
              className={currentInput.entryMode === 'direct' ? 'active' : ''}
              onClick={() => updateCurrent((p) => ({ ...p, entryMode: 'direct' }))}
            >
              <Keyboard size={14} />
              <span>Direkt</span>
            </button>
          </div>
        </div>

        {/* Bust toggle */}
        <button
          type="button"
          className={`bust-toggle-btn ${currentInput.isBust ? 'active' : ''}`}
          onClick={toggleBust}
        >
          <AlertTriangle size={18} />
          <span>
            {currentInput.isBust
              ? isHard
                ? 'Verzockt (Strafkarten zählen weiter!)'
                : 'Verzockt (0 Punkte)'
              : 'Verzockt (Bust)'}
          </span>
        </button>

        {/* CARD TAPPER MODE */}
        {currentInput.entryMode === 'cards' ? (
          <>
            <div className={`card-section ${currentInput.isBust ? 'section-disabled' : ''}`}>
              <div className="section-row-head">
                <span className="field-label">Zahlenkarten</span>
                <span
                  className={`count-badge ${currentFlip7 ? 'flip7-lit' : ''}`}
                >
                  {currentFlip7 && <Sparkles size={13} />}
                  {currentInput.numberCards.length} / 7
                  {currentFlip7 ? ' · FLIP 7!' : ''}
                </span>
              </div>

              <div className="number-card-grid">
                {numberList.map((num) => {
                  const count = countOfCard(num);
                  const isLucky13 = isVengeance && num === 13;
                  const disabled =
                    currentInput.isBust ||
                    (count === 0 && currentInput.numberCards.length >= 7);

                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={disabled}
                      className={`num-card-btn ${count > 0 ? 'selected' : ''} ${
                        count >= 2 ? 'lucky-double' : ''
                      } ${isVengeance && num === 0 && count > 0 ? 'zero-warn' : ''}`}
                      onClick={() => toggleNumberCard(num)}
                    >
                      <span className="num-card-val">{num}</span>
                      {isLucky13 && (
                        <span className="num-card-sub">
                          {count === 2 ? '2× Lucky!' : count === 1 ? '1× (+1)' : 'Lucky'}
                        </span>
                      )}
                      {isChristmas && count >= 2 && (
                        <span className="num-card-sub">🎁 {count}×</span>
                      )}
                      {isChristmas && num === 0 && count === 0 && (
                        <span className="num-card-sub">Tausch</span>
                      )}
                      {isVengeance && num === 0 && (
                        <span className="num-card-sub">Null</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 12 Days of Flipmas: Geschenkpapier quick-duplicate pills for held numbers */}
              {isChristmas &&
                !currentInput.isBust &&
                currentInput.numberCards.some((n) => n >= 2) && (
                  <div className="stack-xs" style={{ marginTop: 8 }}>
                    <span className="muted-xs">
                      <Gift size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                      Geschenkpapier – verpackte Zahl doppelt zählen:
                    </span>
                    <div className="chip-row">
                      {Array.from(
                        new Set(currentInput.numberCards.filter((n) => n >= 2))
                      ).map((num) => {
                        const cnt = countOfCard(num);
                        const canAddMore =
                          currentInput.numberCards.length < 7 &&
                          cnt < Math.min(4, num);
                        return (
                          <span key={num} className="row-actions" style={{ gap: 4 }}>
                            <button
                              type="button"
                              className="pill-btn"
                              disabled={!canAddMore}
                              onClick={() => addFlipmasWrappedCopy(num)}
                            >
                              +🎁 {num} ({cnt}×)
                            </button>
                            {cnt > 1 && (
                              <button
                                type="button"
                                className="mini-icon-btn"
                                onClick={() => removeOneNumberCopy(num)}
                                aria-label={`Eine ${num} entfernen`}
                              >
                                <X size={12} />
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

              {isVengeance && hasZeroCard && !currentInput.isBust && (
                <div className={`inline-hint ${currentFlip7 ? 'hint-success' : 'hint-warn'}`}>
                  {currentFlip7
                    ? '0-Karte mit Flip 7: Alle übrigen Zahlenkarten zählen normal mit!'
                    : isHard
                    ? '0-Karte ohne Flip 7: Zahlenwert = 0, Strafkarten zählen trotzdem.'
                    : '0-Karte ohne Flip 7: Rundenwert wird 0.'}
                </div>
              )}
            </div>

            {/* Modifiers */}
            <div
              className={`card-section ${
                currentInput.isBust && !isHard ? 'section-disabled' : ''
              }`}
            >
              <div className="section-row-head">
                <span className="field-label">
                  {isVengeance ? 'Modifikatoren & Strafkarten' : 'Modifikatoren & Bonus'}
                </span>
                {isVengeance && isHard && currentInput.isBust && (
                  <span className="tag tag-danger">Zählen bei Bust</span>
                )}
              </div>

              <div className="modifier-grid">
                <button
                  type="button"
                  disabled={currentInput.isBust}
                  className={`mod-card-btn mult-btn ${
                    currentInput.hasMultiplier ? 'selected' : ''
                  }`}
                  onClick={() =>
                    updateCurrent((p) => ({ ...p, hasMultiplier: !p.hasMultiplier }))
                  }
                >
                  <strong>{isVengeance ? '÷2' : '×2'}</strong>
                  <span className="mod-sub">{isVengeance ? 'abger.' : 'Zahlen'}</span>
                </button>

                {modifierList.map((val) => {
                  const active = currentInput.modifierCards.includes(val);
                  return (
                    <button
                      key={val}
                      type="button"
                      disabled={currentInput.isBust && !isHard}
                      className={`mod-card-btn ${isVengeance ? 'neg-mod' : 'pos-mod'} ${
                        active ? 'selected' : ''
                      }`}
                      onClick={() => toggleModifierCard(val)}
                    >
                      <strong>{val > 0 ? `+${val}` : val}</strong>
                    </button>
                  );
                })}
              </div>

              {/* 12 Days of Flipmas: Geschenkkarte (+10 extra, NOT doubled by x2!) */}
              {isChristmas && !currentInput.isBust && (
                <button
                  type="button"
                  className={`toggle-row-btn ${
                    currentInput.hasGiftCard ? 'selected' : ''
                  }`}
                  style={{ marginTop: 8 }}
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      hasGiftCard: !p.hasGiftCard,
                    }))
                  }
                >
                  <Gift size={17} />
                  <span>Geschenkkarte (+10 extra · nicht ×2)</span>
                  <span className="toggle-check">
                    {currentInput.hasGiftCard ? '+10' : 'Aus'}
                  </span>
                </button>
              )}
            </div>
          </>
        ) : (
          /* DIRECT ENTRY MODE */
          <div className="card-section stack-sm">
            <label className="field-label" htmlFor="direct-points-input">
              {currentInput.isBust && isHard
                ? 'Strafpunkte trotz Verzocken (negativ)'
                : currentInput.directIsFlip7
                ? 'Basis-Punkte (ohne Flip-7-Bonus)'
                : 'Punkte dieser Runde'}
            </label>

            <div className="direct-input-row">
              {isHard && (
                <button
                  type="button"
                  className="btn btn-secondary sign-btn"
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      directBasePoints: p.directBasePoints === 0 ? -2 : -p.directBasePoints,
                    }))
                  }
                  title="Vorzeichen wechseln"
                >
                  +/−
                </button>
              )}
              <input
                id="direct-points-input"
                type="number"
                inputMode="numeric"
                enterKeyHint={nextPlayerName ? 'next' : 'done'}
                disabled={currentInput.isBust && !isHard}
                className="input-field direct-num-field"
                value={currentInput.directBasePoints}
                onFocus={(e) => e.currentTarget.select()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !needsAttackTarget) {
                    e.preventDefault();
                    handleNext();
                  }
                }}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '' || raw === '-') {
                    updateCurrent((p) => ({ ...p, directBasePoints: 0 }));
                    return;
                  }
                  const parsed = parseInt(raw, 10);
                  if (Number.isFinite(parsed)) {
                    updateCurrent((p) => ({
                      ...p,
                      directBasePoints: isHard ? parsed : Math.max(0, parsed),
                    }));
                  }
                }}
              />
            </div>

            {/* Hochgerutschter Weiter-Button direkt unter der Direkteingabe (ideal bei mobiler Tastatur!) */}
            {!needsAttackTarget && (
              <div className="stack-xs" style={{ marginTop: 2 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-full btn-lg"
                  onClick={handleNext}
                >
                  <span>
                    {nextPlayerName
                      ? `Weiter → ${nextPlayerName}`
                      : 'Runde werten'}
                  </span>
                  <ArrowRight size={20} />
                </button>
                <div className="live-calc-bar" style={{ paddingTop: 2 }}>
                  <span className="live-formula">{ownPreview.formulaText}</span>
                  <strong
                    className={`live-score ${
                      ownPreview.ownPoints < 0 ? 'neg-text' : 'pos-text'
                    }`}
                  >
                    {ownPreview.ownPoints > 0
                      ? `+${ownPreview.ownPoints}`
                      : ownPreview.ownPoints}{' '}
                    Pkt.
                  </strong>
                </div>
              </div>
            )}

            {!currentInput.isBust && (
              <button
                type="button"
                className={`toggle-row-btn ${currentInput.directIsFlip7 ? 'selected' : ''}`}
                onClick={() =>
                  updateCurrent((p) => ({ ...p, directIsFlip7: !p.directIsFlip7 }))
                }
              >
                <Sparkles size={18} />
                <span>
                  Flip 7 geschafft ({isHard ? '+15 oder −15' : '+15 Bonus'})
                </span>
                <span className="toggle-check">
                  {currentInput.directIsFlip7 ? 'Aktiv' : 'Aus'}
                </span>
              </button>
            )}
          </div>
        )}

        {/* FLIP 7 HARD MODE CHOICE (+15 self vs -15 attack) */}
        {isHard && currentFlip7 && !currentInput.isBust && (
          <div className="flip7-choice-box stack-sm">
            <div className="section-row-head">
              <strong className="flip7-choice-title">
                <Sparkles size={16} /> Flip 7 Effekt wählen (Schwerer Modus)
              </strong>
            </div>

            <div className="mode-cards-grid">
              <button
                type="button"
                className={`mode-choice-card ${
                  currentInput.flip7Choice === 'self' ? 'selected' : ''
                }`}
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    flip7Choice: 'self',
                    flip7TargetPlayerId: undefined,
                  }))
                }
              >
                <strong>+15 für mich</strong>
                <span className="muted-xs">Eigene Punkte erhöhen</span>
              </button>

              <button
                type="button"
                className={`mode-choice-card danger-choice ${
                  currentInput.flip7Choice === 'attack' ? 'selected' : ''
                }`}
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    flip7Choice: 'attack',
                    flip7TargetPlayerId:
                      p.flip7TargetPlayerId ??
                      (otherPlayerIds.length === 1 ? otherPlayerIds[0] : undefined),
                  }))
                }
              >
                <strong>−15 für andere</strong>
                <span className="muted-xs">Einer anderen Person 15 abziehen</span>
              </button>
            </div>

            {currentInput.flip7Choice === 'attack' && (
              <div className="stack-xs">
                <span className="field-label">Ziel für −15 auswählen:</span>
                <div className="chip-row">
                  {otherPlayerIds.map((targetId) => {
                    const tName = getPlayerName(targetId, players, match);
                    const selected = currentInput.flip7TargetPlayerId === targetId;
                    return (
                      <button
                        key={targetId}
                        type="button"
                        className={`pill-btn danger-pill ${selected ? 'active' : ''}`}
                        onClick={() =>
                          updateCurrent((p) => ({
                            ...p,
                            flip7TargetPlayerId: targetId,
                          }))
                        }
                      >
                        <CozyOnlyAvatar
                          playerId={targetId}
                          players={players}
                          name={tName}
                          color={getPlayerColor(targetId, players, match.playerIds.indexOf(targetId))}
                          size={18}
                        />
                        <Swords size={14} />
                        <span>{tName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Formula + Next Button Footer (in Direct mode already elevated directly under input!) */}
      {(currentInput.entryMode !== 'direct' || needsAttackTarget) && (
      <div className="wizard-footer">
        <div className="live-calc-bar">
          <span className="live-formula">{ownPreview.formulaText}</span>
          <strong
            className={`live-score ${
              ownPreview.ownPoints < 0 ? 'neg-text' : 'pos-text'
            }`}
          >
            {ownPreview.ownPoints > 0 ? `+${ownPreview.ownPoints}` : ownPreview.ownPoints} Pkt.
          </strong>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-full btn-lg"
          disabled={needsAttackTarget}
          onClick={handleNext}
        >
          <span>
            {needsAttackTarget
              ? 'Bitte Ziel für −15 wählen'
              : nextPlayerName
              ? `Weiter → ${nextPlayerName}`
              : 'Runde werten'}
          </span>
          {!needsAttackTarget && <ArrowRight size={20} />}
        </button>
      </div>
      )}
    </div>
  );
};
