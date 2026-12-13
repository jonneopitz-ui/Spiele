import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Check,
  Keyboard,
  Minus,
  Plus,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, Player } from '../../core/types';
import {
  DOKO_DIRECT_PRESETS,
  buildIndividualDokoRound,
  buildTournamentDokoRound,
  calculateDokoFromCalculator,
  normalizeDokoCalculator,
} from './scoring';
import { getActiveSpecialPointRules } from './specialPoints';
import type {
  DokoCalculatorInput,
  DokoConfig,
  DokoEntryMode,
  DokoParty,
  DokoRoundData,
  DokoSeatAssignment,
} from './types';

interface DoppelkopfRoundEntryProps {
  match: Match<DokoConfig, DokoRoundData>;
  players: Player[];
  roundNumber: number;
  seats: DokoSeatAssignment;
  initialData?: DokoRoundData;
  isEditing?: boolean;
  initialScoresForEdit?: Record<string, number>;
  onCancel: () => void;
  onCommit: (scores: Record<string, number>, data: DokoRoundData) => Promise<void>;
}

const DEFAULT_DOKO_CALC: DokoCalculatorInput = {
  winnerParty: 're',
  keine90: false,
  keine60: false,
  keine30: false,
  schwarz: false,
  reAnnounced: false,
  kontraAnnounced: false,
  keine90Announced: false,
  keine60Announced: false,
  keine30Announced: false,
  schwarzAnnounced: false,
  winnerSpecials: {},
  loserSpecials: {},
};

export const DoppelkopfRoundEntry: React.FC<DoppelkopfRoundEntryProps> = ({
  match,
  players,
  roundNumber,
  seats,
  initialData,
  isEditing = false,
  initialScoresForEdit,
  onCancel,
  onCommit,
}) => {
  const tableIds = seats.activeTableIds;
  const specialRules = useMemo(() => getActiveSpecialPointRules(), []);

  // Direct entry is FIRST and DEFAULT!
  const [entryMode, setEntryMode] = useState<DokoEntryMode>(
    initialData?.entryMode ?? 'direct'
  );

  // Selected Re players (1 = Solo / 1v3, 2 = Normalspiel / Hochzeit; remaining table players = Kontra)
  const [reIds, setReIds] = useState<string[]>(() =>
    initialData?.rePlayerIds?.length
      ? initialData.rePlayerIds.filter((id) => tableIds.includes(id))
      : tableIds.slice(0, 2)
  );

  // Direct mode state
  const [directWinner, setDirectWinner] = useState<DokoParty>(
    initialData?.winnerParty ?? 're'
  );
  const [directPoints, setDirectPoints] = useState<number>(
    initialData?.baseValue ?? 2
  );

  // Calculator mode state
  const [calc, setCalc] = useState<DokoCalculatorInput>(() =>
    initialData?.calculator
      ? normalizeDokoCalculator(initialData.calculator)
      : DEFAULT_DOKO_CALC
  );

  // Individual mode state
  const [indivScores, setIndivScores] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const pid of tableIds) {
      map[pid] = initialScoresForEdit?.[pid] ?? 0;
    }
    return map;
  });

  const [saving, setSaving] = useState(false);

  const toggleRePlayer = (pid: string) => {
    setReIds((prev) => {
      if (prev.includes(pid)) {
        return prev.filter((id) => id !== pid);
      }
      if (prev.length >= 2) {
        // Replace oldest selected Re player so max 2 Re players are selected
        return [prev[1], pid];
      }
      return [...prev, pid];
    });
  };

  const kontraIds = useMemo(
    () => tableIds.filter((pid) => !reIds.includes(pid)),
    [tableIds, reIds]
  );

  const isSolo = reIds.length === 1;
  const isValidPartySplit = reIds.length === 1 || reIds.length === 2;

  const updateCalc = (patch: Partial<DokoCalculatorInput>) => {
    setCalc((prev) => normalizeDokoCalculator({ ...prev, ...patch }));
  };

  const adjustSpecial = (
    side: 'winner' | 'loser',
    ruleId: string,
    delta: -1 | 1,
    maxCount: number
  ) => {
    setCalc((prev) => {
      const targetMap =
        side === 'winner' ? { ...prev.winnerSpecials } : { ...prev.loserSpecials };
      const cur = targetMap[ruleId] ?? 0;
      const next = Math.max(0, Math.min(maxCount, cur + delta));
      targetMap[ruleId] = next;
      return side === 'winner'
        ? { ...prev, winnerSpecials: targetMap }
        : { ...prev, loserSpecials: targetMap };
    });
  };

  const calcResult = useMemo(
    () => calculateDokoFromCalculator(calc, isSolo),
    [calc, isSolo]
  );

  // Preview scores across the 4 active players
  const previewDistribution = useMemo(() => {
    if (entryMode === 'individual') {
      return { ...indivScores };
    }
    const winner: DokoParty =
      entryMode === 'direct' ? directWinner : calc.winnerParty;
    const pts =
      entryMode === 'direct'
        ? Math.max(0, Math.abs(Math.trunc(directPoints || 0)))
        : calcResult.signedWinnerPoints;

    const reSigned = winner === 're' ? pts : -pts;
    const map: Record<string, number> = {};
    for (const pid of tableIds) {
      if (reIds.includes(pid)) {
        map[pid] = isSolo ? 3 * reSigned : reSigned;
      } else {
        map[pid] = -reSigned;
      }
    }
    return map;
  }, [
    entryMode,
    indivScores,
    directWinner,
    directPoints,
    calc.winnerParty,
    calcResult.signedWinnerPoints,
    tableIds,
    reIds,
    isSolo,
  ]);

  const indivSum = useMemo(
    () => tableIds.reduce((acc, pid) => acc + (indivScores[pid] ?? 0), 0),
    [tableIds, indivScores]
  );

  const canSave = useMemo(() => {
    if (entryMode === 'individual') return true;
    if (!isValidPartySplit) return false;
    if (entryMode === 'direct') return directPoints > 0;
    return true;
  }, [entryMode, isValidPartySplit, directPoints]);

  const handleSave = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      if (entryMode === 'individual') {
        const built = buildIndividualDokoRound({
          allPlayerIds: match.playerIds,
          seats,
          rePlayerIds: reIds,
          tableScores: indivScores,
          summaryText: `Einzeleingabe (${tableIds
            .map((id) => {
              const v = indivScores[id] ?? 0;
              return `${getPlayerName(id, players, match)}: ${v > 0 ? `+${v}` : v}`;
            })
            .join(', ')})`,
        });
        await onCommit(built.scores, built.data);
      } else if (entryMode === 'direct') {
        const cleanPts = Math.max(0, Math.abs(Math.trunc(directPoints || 0)));
        const built = buildTournamentDokoRound({
          allPlayerIds: match.playerIds,
          seats,
          entryMode: 'direct',
          rePlayerIds: reIds,
          winnerParty: directWinner,
          pointsForWinner: cleanPts,
          summaryText: `${isSolo ? 'Solo' : 'Normal'} · ${
            directWinner === 're' ? 'Re' : 'Kontra'
          } gewinnt (${cleanPts} Pkt.)`,
        });
        await onCommit(built.scores, built.data);
      } else {
        const built = buildTournamentDokoRound({
          allPlayerIds: match.playerIds,
          seats,
          entryMode: 'calculator',
          rePlayerIds: reIds,
          winnerParty: calc.winnerParty,
          pointsForWinner: calcResult.signedWinnerPoints,
          calculator: calc,
          summaryText: `${isSolo ? 'Solo' : 'Normal'} · ${
            calc.winnerParty === 're' ? 'Re' : 'Kontra'
          }: ${calcResult.formula}`,
        });
        await onCommit(built.scores, built.data);
      }
    } finally {
      setSaving(false);
    }
  };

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
        {/* Entry Mode Switcher: DIRECT FIRST, CALCULATOR SECOND, INDIVIDUAL THIRD */}
        <div className="segmented-control">
          <button
            type="button"
            className={entryMode === 'direct' ? 'active' : ''}
            onClick={() => setEntryMode('direct')}
          >
            <Keyboard size={15} />
            <span>Direkt</span>
          </button>
          <button
            type="button"
            className={entryMode === 'calculator' ? 'active' : ''}
            onClick={() => setEntryMode('calculator')}
          >
            <Calculator size={15} />
            <span>Rechner</span>
          </button>
          <button
            type="button"
            className={entryMode === 'individual' ? 'active' : ''}
            onClick={() => setEntryMode('individual')}
          >
            <Users size={15} />
            <span>Einzeln</span>
          </button>
        </div>

        {/* Party Selection (Re vs. Kontra) — used in Direct & Calculator, optional tag in Individual */}
        {entryMode !== 'individual' && (
          <div className="card-section stack-sm">
            <div className="section-row-head">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Wer spielt Re? (1 = Solo, 2 = Normalspiel)
              </span>
              <span className={`tag ${isSolo ? 'tag-gold' : 'tag-live'}`}>
                {reIds.length === 1
                  ? 'Solo (1 vs. 3)'
                  : reIds.length === 2
                  ? 'Normal (2 vs. 2)'
                  : 'Bitte 1–2 wählen'}
              </span>
            </div>

            <div className="doko-party-grid">
              {tableIds.map((pid) => {
                const name = getPlayerName(pid, players, match);
                const color = getPlayerColor(
                  pid,
                  players,
                  match.playerIds.indexOf(pid)
                );
                const isRe = reIds.includes(pid);

                return (
                  <button
                    key={pid}
                    type="button"
                    className={`doko-party-btn ${isRe ? 'is-re' : 'is-kontra'}`}
                    onClick={() => toggleRePlayer(pid)}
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
                    <span className={`party-badge ${isRe ? 're' : 'kontra'}`}>
                      {isRe ? 'RE' : 'KONTRA'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 1: DIRECT ENTRY */}
        {entryMode === 'direct' && (
          <div className="card-section stack-md">
            <div className="stack-xs">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Welche Partei hat gewonnen?
              </span>
              <div className="mode-cards-grid">
                <button
                  type="button"
                  className={`mode-choice-card ${
                    directWinner === 're' ? 'selected' : ''
                  }`}
                  onClick={() => setDirectWinner('re')}
                >
                  <div className="mode-choice-head">
                    <ThumbsUp size={17} />
                    <strong>Re gewinnt</strong>
                  </div>
                  <span className="muted-xs">
                    {isSolo ? 'Alleinspieler:in +3×' : 'Re + / Kontra −'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`mode-choice-card danger-choice ${
                    directWinner === 'kontra' ? 'selected' : ''
                  }`}
                  onClick={() => setDirectWinner('kontra')}
                >
                  <div className="mode-choice-head">
                    <ThumbsDown size={17} />
                    <strong>Kontra gewinnt</strong>
                  </div>
                  <span className="muted-xs">
                    {isSolo ? 'Kontra + / Solo −3×' : 'Kontra + / Re −'}
                  </span>
                </button>
              </div>
            </div>

            <div className="stack-xs">
              <label className="field-label" htmlFor="doko-direct-pts">
                Spielwert (einfach, wird bei Solo automatisch ×3 gerechnet)
              </label>
              <input
                id="doko-direct-pts"
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                className="input-field direct-num-field"
                value={directPoints || ''}
                placeholder="z. B. 2"
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '') {
                    setDirectPoints(0);
                    return;
                  }
                  const val = parseInt(raw, 10);
                  if (Number.isFinite(val)) {
                    setDirectPoints(Math.abs(val));
                  }
                }}
              />

              <div className="skat-preset-grid">
                {DOKO_DIRECT_PRESETS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`preset-val-btn mono ${
                      directPoints === val ? 'active' : ''
                    }`}
                    onClick={() => setDirectPoints(val)}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DOPPELKOPF CALCULATOR */}
        {entryMode === 'calculator' && (
          <div className="card-section stack-md">
            {/* Winner Party */}
            <div className="stack-xs">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Gewinnerpartei (nach Augen)
              </span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={calc.winnerParty === 're' ? 'active' : ''}
                  onClick={() => updateCalc({ winnerParty: 're' })}
                >
                  Re gewinnt
                </button>
                <button
                  type="button"
                  className={calc.winnerParty === 'kontra' ? 'active' : ''}
                  onClick={() => updateCalc({ winnerParty: 'kontra' })}
                >
                  Kontra gewinnt
                </button>
              </div>
            </div>

            {/* Thresholds (+1 each) */}
            <div className="stack-xs">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Gewinnstufen (je +1 Punkt)
              </span>
              <div className="mode-cards-grid">
                <button
                  type="button"
                  className={`flag-chip-btn ${calc.keine90 ? 'active' : ''}`}
                  onClick={() =>
                    updateCalc({
                      keine90: !calc.keine90,
                      keine60: !calc.keine90 ? calc.keine60 : false,
                      keine30: !calc.keine90 ? calc.keine30 : false,
                      schwarz: !calc.keine90 ? calc.schwarz : false,
                    })
                  }
                >
                  Keine 90 (+1)
                </button>
                <button
                  type="button"
                  className={`flag-chip-btn ${calc.keine60 ? 'active' : ''}`}
                  onClick={() =>
                    updateCalc({
                      keine60: !calc.keine60,
                      keine30: !calc.keine60 ? calc.keine30 : false,
                      schwarz: !calc.keine60 ? calc.schwarz : false,
                    })
                  }
                >
                  Keine 60 (+1)
                </button>
                <button
                  type="button"
                  className={`flag-chip-btn ${calc.keine30 ? 'active' : ''}`}
                  onClick={() =>
                    updateCalc({
                      keine30: !calc.keine30,
                      schwarz: !calc.keine30 ? calc.schwarz : false,
                    })
                  }
                >
                  Keine 30 (+1)
                </button>
                <button
                  type="button"
                  className={`flag-chip-btn ${calc.schwarz ? 'active' : ''}`}
                  onClick={() => updateCalc({ schwarz: !calc.schwarz })}
                >
                  Schwarz (+1)
                </button>
              </div>
            </div>

            {/* Announcements (+1 each) */}
            <div className="stack-xs">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Ansagen &amp; Absagen (je +1 Punkt)
              </span>
              <div className="skat-flags-grid">
                <button
                  type="button"
                  className={`flag-chip-btn ${calc.reAnnounced ? 'active' : ''}`}
                  onClick={() => updateCalc({ reAnnounced: !calc.reAnnounced })}
                >
                  Re (+1)
                </button>
                <button
                  type="button"
                  className={`flag-chip-btn ${calc.kontraAnnounced ? 'active' : ''}`}
                  onClick={() =>
                    updateCalc({ kontraAnnounced: !calc.kontraAnnounced })
                  }
                >
                  Kontra (+1)
                </button>
                <button
                  type="button"
                  className={`flag-chip-btn ${
                    calc.keine90Announced ? 'active' : ''
                  }`}
                  onClick={() =>
                    updateCalc({ keine90Announced: !calc.keine90Announced })
                  }
                >
                  K90 ang. (+1)
                </button>
                <button
                  type="button"
                  className={`flag-chip-btn ${
                    calc.keine60Announced ? 'active' : ''
                  }`}
                  onClick={() =>
                    updateCalc({ keine60Announced: !calc.keine60Announced })
                  }
                >
                  K60 ang. (+1)
                </button>
                <button
                  type="button"
                  className={`flag-chip-btn ${
                    calc.keine30Announced ? 'active' : ''
                  }`}
                  onClick={() =>
                    updateCalc({ keine30Announced: !calc.keine30Announced })
                  }
                >
                  K30 ang. (+1)
                </button>
                <button
                  type="button"
                  className={`flag-chip-btn ${
                    calc.schwarzAnnounced ? 'active' : ''
                  }`}
                  onClick={() =>
                    updateCalc({ schwarzAnnounced: !calc.schwarzAnnounced })
                  }
                >
                  Schw. ang. (+1)
                </button>
              </div>
            </div>

            {/* Extensible Special Points (Normal games only) */}
            {!isSolo && specialRules.length > 0 && (
              <div className="stack-sm">
                <span className="field-label" style={{ marginBottom: 0 }}>
                  Sonderpunkte (je +1 für Gewinner:innen / −1 für Verlierer:innen)
                </span>

                {specialRules.map((rule) => {
                  const winVal = calc.winnerSpecials[rule.id] ?? 0;
                  const loseVal = calc.loserSpecials[rule.id] ?? 0;
                  return (
                    <div key={rule.id} className="doko-special-row">
                      <div className="doko-special-label">
                        <strong>{rule.label}</strong>
                        <span className="muted-xs">{rule.description}</span>
                      </div>

                      <div className="doko-special-counters">
                        <div className="special-side-box">
                          <span className="muted-xs pos-text">Gew. (+)</span>
                          <div className="stepper-box compact-stepper">
                            <button
                              type="button"
                              className="mini-icon-btn"
                              disabled={winVal <= 0}
                              onClick={() =>
                                adjustSpecial('winner', rule.id, -1, rule.maxCount)
                              }
                              aria-label={`${rule.label} Gewinner:innen minus`}
                            >
                              <Minus size={13} />
                            </button>
                            <strong className="mono stepper-val">{winVal}</strong>
                            <button
                              type="button"
                              className="mini-icon-btn"
                              disabled={winVal >= rule.maxCount}
                              onClick={() =>
                                adjustSpecial('winner', rule.id, 1, rule.maxCount)
                              }
                              aria-label={`${rule.label} Gewinner:innen plus`}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="special-side-box">
                          <span className="muted-xs neg-text">Verl. (−)</span>
                          <div className="stepper-box compact-stepper">
                            <button
                              type="button"
                              className="mini-icon-btn"
                              disabled={loseVal <= 0}
                              onClick={() =>
                                adjustSpecial('loser', rule.id, -1, rule.maxCount)
                              }
                              aria-label={`${rule.label} Verlierer:innen minus`}
                            >
                              <Minus size={13} />
                            </button>
                            <strong className="mono stepper-val">{loseVal}</strong>
                            <button
                              type="button"
                              className="mini-icon-btn"
                              disabled={loseVal >= rule.maxCount}
                              onClick={() =>
                                adjustSpecial('loser', rule.id, 1, rule.maxCount)
                              }
                              aria-label={`${rule.label} Verlierer:innen plus`}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: INDIVIDUAL ENTRY */}
        {entryMode === 'individual' && (
          <div className="card-section stack-sm">
            <div className="section-row-head">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Punkte einzeln pro Person eintragen
              </span>
              <span
                className={`tag ${indivSum === 0 ? 'tag-live' : 'tag-gold'}`}
              >
                Summe: {indivSum > 0 ? `+${indivSum}` : indivSum}
              </span>
            </div>

            <div className="stack-xs">
              {tableIds.map((pid) => {
                const name = getPlayerName(pid, players, match);
                const color = getPlayerColor(
                  pid,
                  players,
                  match.playerIds.indexOf(pid)
                );
                const val = indivScores[pid] ?? 0;

                return (
                  <div key={pid} className="doko-indiv-row">
                    <div className="player-ident" style={{ flex: 1 }}>
                      <PlayerAvatarDot
                        playerId={pid}
                        players={players}
                        name={name}
                        color={color}
                        size={26}
                      />
                      <strong>{name}</strong>
                    </div>

                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ minWidth: 44 }}
                        onClick={() =>
                          setIndivScores((prev) => ({
                            ...prev,
                            [pid]: val === 0 ? -1 : -val,
                          }))
                        }
                        title="Vorzeichen wechseln"
                      >
                        +/−
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        className="input-field compact-num"
                        value={val}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '' || raw === '-') {
                            setIndivScores((prev) => ({ ...prev, [pid]: 0 }));
                            return;
                          }
                          const parsed = parseInt(raw, 10);
                          if (Number.isFinite(parsed)) {
                            setIndivScores((prev) => ({ ...prev, [pid]: parsed }));
                          }
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Live 4-Player Distribution Preview */}
        <div className="card-section stack-xs">
          <span className="muted-xs">Punkteverteilung in diesem Spiel:</span>
          <div className="doko-preview-grid">
            {tableIds.map((pid) => {
              const name = getPlayerName(pid, players, match);
              const pts = previewDistribution[pid] ?? 0;
              return (
                <div key={pid} className="doko-preview-pill">
                  <span className="preview-name">{name}</span>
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
        </div>
      </div>

      <div className="wizard-footer">
        {entryMode === 'calculator' && (
          <div className="live-calc-bar">
            <span className="live-formula">{calcResult.formula}</span>
            <strong className="live-score mono">
              {calcResult.signedWinnerPoints} Pkt.
            </strong>
          </div>
        )}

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
