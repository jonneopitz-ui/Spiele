import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Check,
  Keyboard,
  Minus,
  Plus,
  Shuffle,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  X,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, Player } from '../../core/types';
import {
  DIRECT_VALUE_PRESETS,
  SKAT_GAME_TYPES,
  buildClassicSoloRound,
  buildRamschRound,
  calculateSkatFromCalculator,
  getSkatGameTypeMeta,
  normalizeCalculatorInput,
} from './scoring';
import type {
  SkatCalculatorInput,
  SkatConfig,
  SkatEntryMode,
  SkatGameType,
  SkatRoundData,
  SkatSeatAssignment,
} from './types';

interface SkatRoundEntryProps {
  match: Match<SkatConfig, SkatRoundData>;
  players: Player[];
  roundNumber: number;
  seats: SkatSeatAssignment;
  initialData?: SkatRoundData;
  isEditing?: boolean;
  onCancel: () => void;
  onCommit: (scores: Record<string, number>, data: SkatRoundData) => Promise<void>;
}

const DEFAULT_CALC: SkatCalculatorInput = {
  gameType: 'kreuz',
  jacksMode: 'mit',
  jacksCount: 1,
  hand: false,
  schneider: false,
  schneiderAnnounced: false,
  schwarz: false,
  schwarzAnnounced: false,
  ouvert: false,
};

export const SkatRoundEntry: React.FC<SkatRoundEntryProps> = ({
  match,
  players,
  roundNumber,
  seats,
  initialData,
  isEditing = false,
  onCancel,
  onCommit,
}) => {
  const activeTrio = useMemo(
    () => [seats.vorhandId, seats.mittelhandId, seats.hinterhandId],
    [seats]
  );

  const [kind, setKind] = useState<'solo' | 'ramsch'>(
    initialData?.kind ?? 'solo'
  );
  // Direct entry is FIRST and DEFAULT!
  const [entryMode, setEntryMode] = useState<SkatEntryMode>(
    initialData?.entryMode ?? 'direct'
  );

  // Solo state
  const [soloPlayerId, setSoloPlayerId] = useState<string>(
    initialData?.soloPlayerId ?? seats.vorhandId
  );
  const [showAllPlayersForSolo, setShowAllPlayersForSolo] = useState<boolean>(
    () =>
      Boolean(
        initialData?.soloPlayerId &&
          !activeTrio.includes(initialData.soloPlayerId)
      )
  );
  const [won, setWon] = useState<boolean>(initialData?.won ?? true);
  const [directBaseValue, setDirectBaseValue] = useState<number>(
    initialData?.baseValue ?? 24
  );
  const [directGameType, setDirectGameType] = useState<SkatGameType | undefined>(
    initialData?.gameType
  );

  // Calculator state
  const [calc, setCalc] = useState<SkatCalculatorInput>(() =>
    initialData?.calculator
      ? normalizeCalculatorInput(initialData.calculator)
      : DEFAULT_CALC
  );

  // Ramsch state
  const [ramschMode, setRamschMode] = useState<'loser' | 'durchmarsch' | 'passed'>(
    initialData?.ramschMode ?? 'loser'
  );
  const [ramschTargetIds, setRamschTargetIds] = useState<string[]>(() =>
    initialData?.ramschTargetIds?.length
      ? [...initialData.ramschTargetIds]
      : [seats.vorhandId]
  );
  const [ramschEyes, setRamschEyes] = useState<number>(
    initialData?.ramschEyes ?? 45
  );
  const [ramschJungfrau, setRamschJungfrau] = useState<boolean>(
    initialData?.ramschJungfrau ?? false
  );

  const [saving, setSaving] = useState(false);

  const calcResult = useMemo(
    () => calculateSkatFromCalculator(calc),
    [calc]
  );

  const effectiveBaseValue =
    entryMode === 'direct' ? Math.max(0, Math.abs(Math.trunc(directBaseValue || 0))) : calcResult.baseValue;

  const effectiveGameType: SkatGameType | undefined =
    entryMode === 'direct' ? directGameType : calc.gameType;

  const soloNetPreview = won ? effectiveBaseValue : -2 * effectiveBaseValue;

  const updateCalc = (patch: Partial<SkatCalculatorInput>) => {
    setCalc((prev) => normalizeCalculatorInput({ ...prev, ...patch }));
  };

  const toggleRamschTarget = (pid: string) => {
    if (ramschMode === 'durchmarsch') {
      setRamschTargetIds([pid]);
      return;
    }
    setRamschTargetIds((prev) => {
      if (prev.includes(pid)) {
        return prev.length > 1 ? prev.filter((id) => id !== pid) : prev;
      }
      return [...prev, pid];
    });
  };

  const canSave = useMemo(() => {
    if (kind === 'solo') {
      return Boolean(soloPlayerId) && effectiveBaseValue > 0;
    }
    if (ramschMode === 'passed') return true;
    if (ramschMode === 'durchmarsch') return ramschTargetIds.length === 1;
    return ramschTargetIds.length >= 1 && ramschEyes > 0;
  }, [kind, soloPlayerId, effectiveBaseValue, ramschMode, ramschTargetIds, ramschEyes]);

  const handleSave = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      if (kind === 'solo') {
        const typeLabel = effectiveGameType
          ? getSkatGameTypeMeta(effectiveGameType).shortLabel
          : 'Solo';
        const summary =
          entryMode === 'calculator'
            ? `${typeLabel} · ${calcResult.formula} → ${
                soloNetPreview > 0 ? `+${soloNetPreview}` : soloNetPreview
              }`
            : `${typeLabel} (${effectiveBaseValue}) · ${
                won ? `Gewonnen (+${soloNetPreview})` : `Verloren (${soloNetPreview})`
              }`;

        const built = buildClassicSoloRound({
          allPlayerIds: match.playerIds,
          seats,
          entryMode,
          soloPlayerId,
          gameType: effectiveGameType,
          won,
          baseValue: effectiveBaseValue,
          calculator: entryMode === 'calculator' ? calc : undefined,
          summaryText: summary,
        });
        await onCommit(built.scores, built.data);
      } else {
        let summary = 'Eingepasst (0 Pkt.)';
        if (ramschMode === 'loser') {
          const mult = ramschJungfrau ? 2 : 1;
          const totalMinus = -ramschEyes * mult;
          summary = `Ramsch: ${ramschEyes} Augen${
            ramschJungfrau ? ' × 2 (Jungfrau)' : ''
          } → ${totalMinus}`;
        } else if (ramschMode === 'durchmarsch') {
          summary = 'Ramsch: Durchmarsch (+120)';
        }

        const built = buildRamschRound({
          allPlayerIds: match.playerIds,
          seats,
          entryMode,
          ramschMode,
          targetIds: ramschMode === 'passed' ? [] : ramschTargetIds,
          eyes: ramschEyes,
          jungfrau: ramschJungfrau,
          summaryText: summary,
        });
        await onCommit(built.scores, built.data);
      }
    } finally {
      setSaving(false);
    }
  };

  const soloCandidates = showAllPlayersForSolo ? match.playerIds : activeTrio;

  return (
    <div className="wizard-shell">
      <div className="wizard-header">
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>
        <div className="wizard-title">
          <strong>
            Spiel {roundNumber} {isEditing ? 'bearbeiten' : 'eintragen'}
          </strong>
          <span className="muted-xs">
            Geber:in: {getPlayerName(seats.dealerId, players, match)}
          </span>
        </div>
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Abbrechen">
          <X size={20} />
        </button>
      </div>

      <div className="wizard-body stack-md">
        {/* Solo vs. Ramsch Switch */}
        <div className="segmented-control">
          <button
            type="button"
            className={kind === 'solo' ? 'active' : ''}
            onClick={() => setKind('solo')}
          >
            <Trophy size={16} />
            <span>Alleinspiel</span>
          </button>
          <button
            type="button"
            className={kind === 'ramsch' ? 'active' : ''}
            onClick={() => setKind('ramsch')}
          >
            <Shuffle size={16} />
            <span>Ramsch (Eingepasst)</span>
          </button>
        </div>

        {kind === 'solo' ? (
          <>
            {/* Declarer (Alleinspieler:in) Selection */}
            <div className="card-section stack-sm">
              <div className="section-row-head">
                <span className="field-label" style={{ marginBottom: 0 }}>
                  Alleinspieler:in
                </span>
                {match.playerIds.length > 3 && (
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => setShowAllPlayersForSolo((s) => !s)}
                  >
                    {showAllPlayersForSolo ? 'Nur aktiver Tisch' : 'Alle zeigen'}
                  </button>
                )}
              </div>

              <div className="skat-player-grid">
                {soloCandidates.map((pid) => {
                  const name = getPlayerName(pid, players, match);
                  const color = getPlayerColor(
                    pid,
                    players,
                    match.playerIds.indexOf(pid)
                  );
                  const posLabel =
                    pid === seats.vorhandId
                      ? 'Vorhand'
                      : pid === seats.mittelhandId
                      ? 'Mittelhand'
                      : pid === seats.hinterhandId
                      ? 'Hinterhand'
                      : 'Aussetzend';

                  return (
                    <button
                      key={pid}
                      type="button"
                      className={`skat-player-btn ${
                        soloPlayerId === pid ? 'selected' : ''
                      }`}
                      onClick={() => setSoloPlayerId(pid)}
                    >
                      <div className="player-ident">
                        <PlayerAvatarDot
                          playerId={pid}
                          players={players}
                          name={name}
                          color={color}
                          size={26}
                        />
                        <strong>{name}</strong>
                      </div>
                      <span className="muted-xs">{posLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Won vs. Lost */}
              <div className="mode-cards-grid" style={{ marginTop: 4 }}>
                <button
                  type="button"
                  className={`mode-choice-card ${won ? 'selected' : ''}`}
                  onClick={() => setWon(true)}
                >
                  <div className="mode-choice-head">
                    <ThumbsUp size={17} />
                    <strong>Gewonnen (+)</strong>
                  </div>
                  <span className="muted-xs">+1× Spielwert</span>
                </button>

                <button
                  type="button"
                  className={`mode-choice-card danger-choice ${!won ? 'selected' : ''}`}
                  onClick={() => setWon(false)}
                >
                  <div className="mode-choice-head">
                    <ThumbsDown size={17} />
                    <strong>Verloren (−2×)</strong>
                  </div>
                  <span className="muted-xs">Doppelt abgezogen</span>
                </button>
              </div>
            </div>

            {/* Entry Mode Switcher: DIRECT FIRST, CALCULATOR SECOND */}
            <div className="segmented-control">
              <button
                type="button"
                className={entryMode === 'direct' ? 'active' : ''}
                onClick={() => setEntryMode('direct')}
              >
                <Keyboard size={16} />
                <span>Direkteingabe</span>
              </button>
              <button
                type="button"
                className={entryMode === 'calculator' ? 'active' : ''}
                onClick={() => setEntryMode('calculator')}
              >
                <Calculator size={16} />
                <span>Skat-Rechner</span>
              </button>
            </div>

            {entryMode === 'direct' ? (
              <div className="card-section stack-sm">
                <label className="field-label" htmlFor="skat-direct-val">
                  Einfacher Spielwert (wird bei „Verloren“ automatisch ×2 abgezogen)
                </label>

                <input
                  id="skat-direct-val"
                  type="number"
                  inputMode="numeric"
                  className="input-field direct-num-field"
                  value={directBaseValue || ''}
                  placeholder="z. B. 24"
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '' || raw === '-') {
                      setDirectBaseValue(0);
                      return;
                    }
                    const parsed = parseInt(raw, 10);
                    if (Number.isFinite(parsed)) {
                      if (parsed < 0) {
                        // User typed a negative number directly: switch to lost and treat half or exact?
                        // Keep clean: store positive base and switch to lost
                        setWon(false);
                        setDirectBaseValue(Math.abs(parsed));
                      } else {
                        setDirectBaseValue(parsed);
                      }
                    }
                  }}
                />

                {/* Common Skat Game Value Presets */}
                <div className="skat-preset-grid">
                  {DIRECT_VALUE_PRESETS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      className={`preset-val-btn mono ${
                        directBaseValue === val ? 'active' : ''
                      }`}
                      onClick={() => {
                        setDirectBaseValue(val);
                        if ([23, 35, 46, 59].includes(val)) {
                          setDirectGameType('null');
                        }
                      }}
                    >
                      {val}
                    </button>
                  ))}
                </div>

                {/* Optional Game Type Tag for Statistics */}
                <div className="stack-xs" style={{ marginTop: 4 }}>
                  <span className="muted-xs">Spielart (optional für Statistik):</span>
                  <div className="chip-row">
                    {SKAT_GAME_TYPES.map((gt) => {
                      const active = directGameType === gt.id;
                      return (
                        <button
                          key={gt.id}
                          type="button"
                          className={`pill-btn ${active ? 'active' : ''}`}
                          style={
                            active
                              ? { backgroundColor: gt.color, borderColor: gt.color }
                              : undefined
                          }
                          onClick={() =>
                            setDirectGameType(active ? undefined : gt.id)
                          }
                        >
                          {gt.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* SKAT CALCULATOR TAB */
              <div className="card-section stack-md">
                <div className="stack-xs">
                  <span className="field-label" style={{ marginBottom: 0 }}>
                    Spielart
                  </span>
                  <div className="skat-type-grid">
                    {SKAT_GAME_TYPES.map((gt) => {
                      const active = calc.gameType === gt.id;
                      return (
                        <button
                          key={gt.id}
                          type="button"
                          className={`skat-type-btn ${active ? 'selected' : ''}`}
                          style={
                            active
                              ? {
                                  borderColor: gt.color,
                                  backgroundColor: `${gt.color}22`,
                                }
                              : undefined
                          }
                          onClick={() => updateCalc({ gameType: gt.id })}
                        >
                          <strong>{gt.shortLabel}</strong>
                          <span className="muted-xs">
                            {gt.id === 'null' ? '23–59' : `×${gt.baseMultiplier}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {calc.gameType !== 'null' ? (
                  <>
                    {/* Jacks (Spitzen) */}
                    <div className="stack-xs">
                      <span className="field-label" style={{ marginBottom: 0 }}>
                        Spitzen (Buben / Trumpf)
                      </span>
                      <div className="inline-form">
                        <div className="segmented-control" style={{ flex: 1 }}>
                          <button
                            type="button"
                            className={calc.jacksMode === 'mit' ? 'active' : ''}
                            onClick={() => updateCalc({ jacksMode: 'mit' })}
                          >
                            Mit
                          </button>
                          <button
                            type="button"
                            className={calc.jacksMode === 'ohne' ? 'active' : ''}
                            onClick={() => updateCalc({ jacksMode: 'ohne' })}
                          >
                            Ohne
                          </button>
                        </div>

                        <div className="stepper-box">
                          <button
                            type="button"
                            className="mini-icon-btn"
                            disabled={calc.jacksCount <= 1}
                            onClick={() =>
                              updateCalc({ jacksCount: calc.jacksCount - 1 })
                            }
                            aria-label="Weniger Spitzen"
                          >
                            <Minus size={15} />
                          </button>
                          <strong className="mono stepper-val">
                            {calc.jacksCount}
                          </strong>
                          <button
                            type="button"
                            className="mini-icon-btn"
                            disabled={calc.jacksCount >= 11}
                            onClick={() =>
                              updateCalc({ jacksCount: calc.jacksCount + 1 })
                            }
                            aria-label="Mehr Spitzen"
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Multipliers (Hand, Schneider, Schwarz, Ouvert) */}
                    <div className="stack-xs">
                      <span className="field-label" style={{ marginBottom: 0 }}>
                        Gewinnstufen
                      </span>
                      <div className="skat-flags-grid">
                        <button
                          type="button"
                          className={`flag-chip-btn ${calc.hand ? 'active' : ''}`}
                          onClick={() => updateCalc({ hand: !calc.hand })}
                        >
                          Hand
                        </button>
                        <button
                          type="button"
                          className={`flag-chip-btn ${calc.schneider ? 'active' : ''}`}
                          onClick={() =>
                            updateCalc({
                              schneider: !calc.schneider,
                              schneiderAnnounced: !calc.schneider
                                ? calc.schneiderAnnounced
                                : false,
                              schwarz: !calc.schneider ? calc.schwarz : false,
                              schwarzAnnounced: !calc.schneider
                                ? calc.schwarzAnnounced
                                : false,
                            })
                          }
                        >
                          Schneider
                        </button>
                        <button
                          type="button"
                          className={`flag-chip-btn ${
                            calc.schneiderAnnounced ? 'active' : ''
                          }`}
                          onClick={() =>
                            updateCalc({
                              schneiderAnnounced: !calc.schneiderAnnounced,
                            })
                          }
                        >
                          Schneid. ang.
                        </button>
                        <button
                          type="button"
                          className={`flag-chip-btn ${calc.schwarz ? 'active' : ''}`}
                          onClick={() =>
                            updateCalc({
                              schwarz: !calc.schwarz,
                              schwarzAnnounced: !calc.schwarz
                                ? calc.schwarzAnnounced
                                : false,
                            })
                          }
                        >
                          Schwarz
                        </button>
                        <button
                          type="button"
                          className={`flag-chip-btn ${
                            calc.schwarzAnnounced ? 'active' : ''
                          }`}
                          onClick={() =>
                            updateCalc({
                              schwarzAnnounced: !calc.schwarzAnnounced,
                            })
                          }
                        >
                          Schwarz ang.
                        </button>
                        <button
                          type="button"
                          className={`flag-chip-btn ${calc.ouvert ? 'active' : ''}`}
                          onClick={() => updateCalc({ ouvert: !calc.ouvert })}
                        >
                          Ouvert
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Null variants */
                  <div className="stack-xs">
                    <span className="field-label" style={{ marginBottom: 0 }}>
                      Null-Variante
                    </span>
                    <div className="mode-cards-grid">
                      <button
                        type="button"
                        className={`flag-chip-btn ${
                          !calc.hand && !calc.ouvert ? 'active' : ''
                        }`}
                        onClick={() => updateCalc({ hand: false, ouvert: false })}
                      >
                        Null (23)
                      </button>
                      <button
                        type="button"
                        className={`flag-chip-btn ${
                          calc.hand && !calc.ouvert ? 'active' : ''
                        }`}
                        onClick={() => updateCalc({ hand: true, ouvert: false })}
                      >
                        Null Hand (35)
                      </button>
                      <button
                        type="button"
                        className={`flag-chip-btn ${
                          !calc.hand && calc.ouvert ? 'active' : ''
                        }`}
                        onClick={() => updateCalc({ hand: false, ouvert: true })}
                      >
                        Null Ouvert (46)
                      </button>
                      <button
                        type="button"
                        className={`flag-chip-btn ${
                          calc.hand && calc.ouvert ? 'active' : ''
                        }`}
                        onClick={() => updateCalc({ hand: true, ouvert: true })}
                      >
                        Null Ouvert Hand (59)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* RAMSCH (EINGEPASST) */
          <div className="card-section stack-md">
            <div className="stack-xs">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Ramsch-Ergebnis
              </span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={ramschMode === 'loser' ? 'active' : ''}
                  onClick={() => setRamschMode('loser')}
                >
                  Verlierer:in (−)
                </button>
                <button
                  type="button"
                  className={ramschMode === 'durchmarsch' ? 'active' : ''}
                  onClick={() => {
                    setRamschMode('durchmarsch');
                    if (ramschTargetIds.length > 1) {
                      setRamschTargetIds([ramschTargetIds[0]]);
                    }
                  }}
                >
                  Durchmarsch (+120)
                </button>
                <button
                  type="button"
                  className={ramschMode === 'passed' ? 'active' : ''}
                  onClick={() => setRamschMode('passed')}
                >
                  0 Pkt.
                </button>
              </div>
            </div>

            {ramschMode !== 'passed' && (
              <div className="stack-xs">
                <span className="field-label" style={{ marginBottom: 0 }}>
                  {ramschMode === 'loser'
                    ? 'Wer hat die meisten Augen? (Mehrfachwahl bei Gleichstand)'
                    : 'Wer hat den Durchmarsch geschafft?'}
                </span>
                <div className="skat-player-grid">
                  {activeTrio.map((pid) => {
                    const name = getPlayerName(pid, players, match);
                    const color = getPlayerColor(
                      pid,
                      players,
                      match.playerIds.indexOf(pid)
                    );
                    const selected = ramschTargetIds.includes(pid);
                    return (
                      <button
                        key={pid}
                        type="button"
                        className={`skat-player-btn ${selected ? 'selected' : ''}`}
                        onClick={() => toggleRamschTarget(pid)}
                      >
                        <div className="player-ident">
                          <PlayerAvatarDot
                            playerId={pid}
                            players={players}
                            name={name}
                            color={color}
                            size={26}
                          />
                          <strong>{name}</strong>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {ramschMode === 'loser' && (
              <>
                <div className="stack-xs">
                  <label className="field-label" htmlFor="ramsch-eyes-input">
                    Augen der verlierenden Partei (werden als Minuspunkte verbucht)
                  </label>
                  <input
                    id="ramsch-eyes-input"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={120}
                    className="input-field direct-num-field"
                    value={ramschEyes || ''}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setRamschEyes(
                        Number.isFinite(val) ? Math.max(0, Math.min(120, Math.abs(val))) : 0
                      );
                    }}
                  />
                </div>

                <button
                  type="button"
                  className={`toggle-row-btn ${ramschJungfrau ? 'selected' : ''}`}
                  onClick={() => setRamschJungfrau((j) => !j)}
                >
                  <span>Jungfrau im Spiel (Minuspunkte verdoppeln ×2)</span>
                  <span className="toggle-check">
                    {ramschJungfrau ? 'Aktiv (×2)' : 'Aus'}
                  </span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Live Preview & Save Footer */}
      <div className="wizard-footer">
        <div className="live-calc-bar">
          {kind === 'solo' ? (
            <>
              <span className="live-formula">
                {getPlayerName(soloPlayerId, players, match)} ·{' '}
                {entryMode === 'calculator'
                  ? calcResult.formula
                  : `${won ? 'Gewonnen' : 'Verloren'} (${effectiveBaseValue})`}
              </span>
              <strong
                className={`live-score mono ${
                  soloNetPreview < 0 ? 'neg-text' : 'pos-text'
                }`}
              >
                {soloNetPreview > 0 ? `+${soloNetPreview}` : soloNetPreview}
              </strong>
            </>
          ) : ramschMode === 'loser' ? (
            <>
              <span className="live-formula">
                Ramsch: {ramschEyes} Augen{ramschJungfrau ? ' × 2 (Jungfrau)' : ''}
              </span>
              <strong className="live-score mono neg-text">
                −{ramschEyes * (ramschJungfrau ? 2 : 1)}
              </strong>
            </>
          ) : ramschMode === 'durchmarsch' ? (
            <>
              <span className="live-formula">Ramsch: Durchmarsch</span>
              <strong className="live-score mono pos-text">+120</strong>
            </>
          ) : (
            <>
              <span className="live-formula">Eingepasst ohne Punkte</span>
              <strong className="live-score mono">0</strong>
            </>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-full btn-lg"
          disabled={!canSave || saving}
          onClick={handleSave}
        >
          <Check size={20} />
          <span>
            {saving
              ? 'Speichert…'
              : isEditing
              ? 'Änderungen speichern'
              : 'Spiel speichern'}
          </span>
        </button>
      </div>
    </div>
  );
};
