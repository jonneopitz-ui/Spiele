import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Coins,
  Compass,
  Crown,
  Edit3,
  FlaskConical,
  Landmark,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  ScrollText,
  Settings2,
  Shuffle,
  Sparkles,
  Sun,
  Swords,
  Trophy,
} from 'lucide-react';
import { CozyOnlyAvatar, PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { MatchViewProps, RoundRecord } from '../../core/types';
import {
  SEVEN_WONDERS_CATEGORIES,
  SEVEN_WONDERS_LIST,
  assignRandomWonders,
  calculateOptimalScienceScore,
  computeMilitaryFromTokens,
  createEmptyPlayerScoreInput,
  evaluateSevenWondersGame,
  getWonderDef,
} from './scoring';
import type {
  PlayerWonderAssignment,
  SevenWondersConfig,
  SevenWondersMilitaryTokens,
  SevenWondersPlayerScoreInput,
  SevenWondersRoundData,
  WonderId,
} from './types';

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.trunc(val)));
}

export const SevenWondersMatchView: React.FC<
  MatchViewProps<SevenWondersConfig, SevenWondersRoundData>
> = ({
  match,
  players,
  onSaveMatch,
  onBack,
  onRematch,
  readOnly = false,
}) => {
  const config = match.config;
  const finalRound = match.rounds[match.rounds.length - 1];
  const isFinished = match.status === 'finished' && Boolean(finalRound?.data?.results);

  const [isEditingScores, setIsEditingScores] = useState<boolean>(() => !isFinished);
  const [activePlayerIdx, setActivePlayerIdx] = useState(0);
  const [showWonderDrawer, setShowWonderDrawer] = useState(false);
  const [showMilitaryHelper, setShowMilitaryHelper] = useState(false);
  const [saving, setSaving] = useState(false);

  const [inputs, setInputs] = useState<
    Record<string, SevenWondersPlayerScoreInput>
  >(() => {
    const source =
      finalRound?.data?.inputs ?? config.draftInputs ?? {};
    const map: Record<string, SevenWondersPlayerScoreInput> = {};
    for (const pid of match.playerIds) {
      const assignment = config.wonderAssignments?.[pid];
      map[pid] = source[pid]
        ? {
            ...createEmptyPlayerScoreInput(pid, assignment),
            ...source[pid],
            science: {
              ...createEmptyPlayerScoreInput(pid, assignment).science,
              ...(source[pid].science ?? {}),
            },
          }
        : createEmptyPlayerScoreInput(pid, assignment);
    }
    return map;
  });

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  // Auto-assign Wonders once on fresh match open when configured
  const initWondersRef = useRef(false);
  useEffect(() => {
    if (
      readOnly ||
      initWondersRef.current ||
      !config.autoAssignWonders ||
      (config.wonderAssignments &&
        Object.keys(config.wonderAssignments).length >= match.playerIds.length)
    ) {
      return;
    }
    initWondersRef.current = true;
    const assigned = assignRandomWonders(
      match.playerIds,
      config.wonderSidePolicy
    );
    setInputs((prev) => {
      const next = { ...prev };
      for (const pid of match.playerIds) {
        next[pid] = {
          ...(next[pid] ?? createEmptyPlayerScoreInput(pid, assigned[pid])),
          wonderId: assigned[pid].wonderId,
          wonderSide: assigned[pid].side,
        };
      }
      return next;
    });
    void onSaveMatch({
      ...match,
      updatedAt: Date.now(),
      config: {
        ...config,
        wonderAssignments: assigned,
      },
    });
  }, [config, match, onSaveMatch, readOnly]);

  const liveEvaluation = useMemo(
    () => evaluateSevenWondersGame(match.playerIds, inputs, config),
    [match.playerIds, inputs, config]
  );

  const displayEval = isFinished && !isEditingScores && finalRound?.data
    ? {
        results: finalRound.data.results,
        tiebreakUsedByCoins: finalRound.data.tiebreakUsedByCoins,
        rankedIds: [...match.playerIds].sort((a, b) => {
          const rA = finalRound.data.results[a];
          const rB = finalRound.data.results[b];
          if ((rB?.totalPoints ?? 0) !== (rA?.totalPoints ?? 0)) {
            return (rB?.totalPoints ?? 0) - (rA?.totalPoints ?? 0);
          }
          return (rB?.coins ?? 0) - (rA?.coins ?? 0);
        }),
        winnerIds: match.winnerIds,
      }
    : {
        results: liveEvaluation.data.results,
        tiebreakUsedByCoins: liveEvaluation.data.tiebreakUsedByCoins,
        rankedIds: liveEvaluation.rankedIds,
        winnerIds: liveEvaluation.winnerIds,
      };

  const currentPid =
    match.playerIds[activePlayerIdx] ?? match.playerIds[0] ?? '';
  const curInput =
    inputs[currentPid] ??
    createEmptyPlayerScoreInput(currentPid, config.wonderAssignments?.[currentPid]);
  const curResult = liveEvaluation.data.results[currentPid];
  const curScienceEval = useMemo(
    () => calculateOptimalScienceScore(curInput.science),
    [curInput.science]
  );

  const updateCurrent = (
    updater: (prev: SevenWondersPlayerScoreInput) => SevenWondersPlayerScoreInput
  ) => {
    setInputs((prev) => {
      const base =
        prev[currentPid] ??
        createEmptyPlayerScoreInput(
          currentPid,
          config.wonderAssignments?.[currentPid]
        );
      return { ...prev, [currentPid]: updater(base) };
    });
  };

  const handleRerollAllWonders = async () => {
    if (readOnly || saving) return;
    const assigned = assignRandomWonders(
      match.playerIds,
      config.wonderSidePolicy
    );
    setInputs((prev) => {
      const next = { ...prev };
      for (const pid of match.playerIds) {
        next[pid] = {
          ...(next[pid] ?? createEmptyPlayerScoreInput(pid, assigned[pid])),
          wonderId: assigned[pid].wonderId,
          wonderSide: assigned[pid].side,
        };
      }
      return next;
    });
    await onSaveMatch({
      ...match,
      updatedAt: Date.now(),
      config: { ...config, wonderAssignments: assigned },
    });
  };

  const handleAssignPlayerWonder = async (
    pid: string,
    patch: Partial<PlayerWonderAssignment>
  ) => {
    if (readOnly) return;
    const prevAss = config.wonderAssignments?.[pid] ?? {
      wonderId: SEVEN_WONDERS_LIST[0].id,
      side: 'day' as const,
    };
    const nextAss: PlayerWonderAssignment = { ...prevAss, ...patch };
    const nextAll = {
      ...(config.wonderAssignments ?? {}),
      [pid]: nextAss,
    };
    setInputs((prev) => ({
      ...prev,
      [pid]: {
        ...(prev[pid] ?? createEmptyPlayerScoreInput(pid, nextAss)),
        wonderId: nextAss.wonderId,
        wonderSide: nextAss.side,
      },
    }));
    await onSaveMatch({
      ...match,
      updatedAt: Date.now(),
      config: { ...config, wonderAssignments: nextAll },
    });
  };

  const handleCommitFinalScore = async () => {
    if (readOnly || saving) return;
    setSaving(true);
    try {
      const evaluation = evaluateSevenWondersGame(
        match.playerIds,
        inputs,
        config
      );
      const wonderAssignments: Record<string, PlayerWonderAssignment> = {
        ...(config.wonderAssignments ?? {}),
      };
      for (const pid of match.playerIds) {
        const inp = inputs[pid];
        if (inp?.wonderId) {
          wonderAssignments[pid] = {
            wonderId: inp.wonderId,
            side: inp.wonderSide ?? 'day',
          };
        }
      }

      const roundRec: RoundRecord<SevenWondersRoundData> = {
        id: finalRound?.id ?? createId(),
        roundNumber: 1,
        timestamp: Date.now(),
        scores: evaluation.scores,
        data: evaluation.data,
      };

      await onSaveMatch({
        ...match,
        status: 'finished',
        updatedAt: Date.now(),
        finishedAt: Date.now(),
        winnerIds: evaluation.winnerIds,
        rounds: [roundRec],
        config: {
          ...config,
          wonderAssignments,
          draftInputs: inputs,
        },
      });
      setIsEditingScores(false);
    } finally {
      setSaving(false);
    }
  };

  const renderNumberStepper = (
    label: string,
    color: string,
    value: number,
    onChangeVal: (v: number) => void,
    options?: { min?: number; max?: number; subLabel?: string }
  ) => {
    const min = options?.min ?? 0;
    const max = options?.max ?? 99;
    return (
      <div className="sw-cat-row" style={{ borderLeftColor: color }}>
        <div className="sw-cat-label">
          <strong>{label}</strong>
          {options?.subLabel && (
            <span className="muted-xs">{options.subLabel}</span>
          )}
        </div>
        <div className="sw-stepper">
          <button
            type="button"
            className="mini-icon-btn"
            disabled={value <= min}
            onClick={() => onChangeVal(clampInt(value - 1, min, max))}
            aria-label={`${label} verringern`}
          >
            <Minus size={15} />
          </button>
          <input
            type="number"
            inputMode="numeric"
            className="input-field mono sw-num-input"
            value={value}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '' || raw === '-') {
                onChangeVal(0);
                return;
              }
              onChangeVal(clampInt(parseInt(raw, 10), min, max));
            }}
          />
          <button
            type="button"
            className="mini-icon-btn"
            disabled={value >= max}
            onClick={() => onChangeVal(clampInt(value + 1, min, max))}
            aria-label={`${label} erhöhen`}
          >
            <Plus size={15} />
          </button>
        </div>
      </div>
    );
  };

  const milTokens: SevenWondersMilitaryTokens = curInput.militaryTokens ?? {
    age1Wins: 0,
    age2Wins: 0,
    age3Wins: 0,
    defeats: 0,
  };

  const updateMilTokens = (patch: Partial<SevenWondersMilitaryTokens>) => {
    const nextTokens = { ...milTokens, ...patch };
    const net = computeMilitaryFromTokens(nextTokens);
    updateCurrent((p) => ({
      ...p,
      militaryTokens: nextTokens,
      militaryPoints: net,
    }));
  };

  return (
    <div className="page-stack">
      {/* 1. Top Bar */}
      <div className="top-bar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>

        <div className="top-bar-title">
          <strong>7 Wonders</strong>
          <span className="muted-xs">
            {isFinished && !isEditingScores
              ? 'Endwertung abgeschlossen'
              : `Wertungsblock · ${match.playerIds.length} Städte`}
          </span>
        </div>

        <button
          type="button"
          className={`icon-btn ${showWonderDrawer ? 'sw-btn-lit' : ''}`}
          onClick={() => setShowWonderDrawer((v) => !v)}
          aria-label="Weltwunder zuordnen"
          title="Weltwunder & Tag/Nacht-Seiten"
        >
          <Landmark size={18} />
        </button>
      </div>

      {/* 2. Wonder Assignment Drawer (Collapsible, also great during game setup!) */}
      {showWonderDrawer && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Weltwunder-Verteilung</h3>
            {!readOnly && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void handleRerollAllWonders()}
              >
                <Shuffle size={14} />
                <span>Neu auslosen</span>
              </button>
            )}
          </div>

          <div className="stack-xs">
            {match.playerIds.map((pid, idx) => {
              const ass = config.wonderAssignments?.[pid];
              const wId = inputs[pid]?.wonderId ?? ass?.wonderId;
              const side = inputs[pid]?.wonderSide ?? ass?.side ?? 'day';
              return (
                <div key={pid} className="sw-wonder-assign-row">
                  <div className="player-ident" style={{ gap: 6, minWidth: 92 }}>
                    <PlayerAvatarDot
                      playerId={pid}
                      players={players}
                      name={nameOf(pid)}
                      color={colorOf(pid, idx)}
                      size={20}
                    />
                    <StyledPlayerName
                      playerId={pid}
                      players={players}
                      name={nameOf(pid)}
                      as="strong"
                    />
                  </div>

                  <div className="row-actions" style={{ gap: 5, flex: 1, justifyContent: 'flex-end' }}>
                    <select
                      className="input-field sw-wonder-select"
                      disabled={readOnly}
                      value={wId ?? ''}
                      onChange={(e) => {
                        const val = e.target.value as WonderId;
                        if (val) void handleAssignPlayerWonder(pid, { wonderId: val });
                      }}
                    >
                      <option value="">Wunder wählen…</option>
                      {SEVEN_WONDERS_LIST.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.startResource})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="mini-icon-btn"
                      disabled={readOnly}
                      onClick={() =>
                        void handleAssignPlayerWonder(pid, {
                          side: side === 'day' ? 'night' : 'day',
                        })
                      }
                      title={side === 'day' ? 'Tag-Seite (wechseln)' : 'Nacht-Seite (wechseln)'}
                      aria-label="Tag- oder Nacht-Seite wechseln"
                    >
                      {side === 'day' ? <Sun size={15} /> : <Moon size={15} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Victory Banner (when finished and not currently editing) */}
      {isFinished && !isEditingScores && (
        <div className="surface-card banner-winner stack-md">
          <div className="player-ident">
            <Trophy size={26} className="gold-icon" />
            <div>
              <h2 style={{ margin: 0 }}>
                {displayEval.winnerIds.length === 1
                  ? `${nameOf(displayEval.winnerIds[0])} gewinnt!`
                  : 'Geteilter Sieg!'}
              </h2>
              <span className="muted-xs">
                Höchstwert:{' '}
                <strong>
                  {displayEval.results[displayEval.winnerIds[0]]?.totalPoints ?? 0}{' '}
                  Siegpunkte
                </strong>
                {displayEval.tiebreakUsedByCoins
                  ? ' · Entschieden durch das höhere Vermögen (Münzen)!'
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
                  config: {
                    ...config,
                    wonderAssignments: undefined,
                    draftInputs: undefined,
                  },
                })
              }
            >
              <RotateCcw size={16} />
              <span>Neue Partie</span>
            </button>
            {!readOnly && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsEditingScores(true)}
              >
                <Edit3 size={15} />
                <span>Bearbeiten</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4. INTERACTIVE PER-PLAYER SCORE ENTRY (while active or editing) */}
      {isEditingScores && !readOnly && (
        <div className="surface-card stack-md">
          {/* Player Selector Pills with live totals */}
          <div className="sw-player-tabs">
            {match.playerIds.map((pid, idx) => {
              const active = idx === activePlayerIdx;
              const pts = liveEvaluation.data.results[pid]?.totalPoints ?? 0;
              return (
                <button
                  key={pid}
                  type="button"
                  className={`sw-player-tab ${active ? 'active' : ''}`}
                  onClick={() => setActivePlayerIdx(idx)}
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
                  <strong className="mono">{pts}</strong>
                </button>
              );
            })}
          </div>

          {/* Active Player Header & Wonder Badge */}
          <div className="section-row-head">
            <div className="player-ident" style={{ gap: 8 }}>
              <PlayerAvatarDot
                playerId={currentPid}
                players={players}
                name={nameOf(currentPid)}
                color={colorOf(currentPid, activePlayerIdx)}
                size={28}
              />
              <div>
                <StyledPlayerName
                  playerId={currentPid}
                  players={players}
                  name={nameOf(currentPid)}
                  as="strong"
                />
                <span className="muted-xs block">
                  {getWonderDef(curInput.wonderId)?.name ?? 'Weltwunder offen'}
                  {curInput.wonderId
                    ? curInput.wonderSide === 'night'
                      ? ' (Nacht)'
                      : ' (Tag)'
                    : ''}
                </span>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span className="muted-xs block">Zwischensumme</span>
              <strong className="mono" style={{ fontSize: '1.3rem' }}>
                {curResult?.totalPoints ?? 0} Pkt.
              </strong>
            </div>
          </div>

          {/* 1. Weltwunder */}
          {renderNumberStepper(
            '1. Weltwunder',
            '#d97706',
            curInput.wonderPoints,
            (v) => updateCurrent((p) => ({ ...p, wonderPoints: v })),
            { max: 40, subLabel: 'Vollendete Bauabschnitte' }
          )}

          {/* 2. Vermögen (Münzen -> floor(coins/3) + Tiebreaker) */}
          {renderNumberStepper(
            '2. Vermögen (Münzen)',
            '#eab308',
            curInput.coins,
            (v) => updateCurrent((p) => ({ ...p, coins: v })),
            {
              max: 99,
              subLabel: `${curInput.coins} 🪙 → +${Math.floor(curInput.coins / 3)} Pkt. (Tiebreaker)`,
            }
          )}

          {/* 3. Militärkonflikte + Optional Marker Helper */}
          <div className="stack-xs">
            {renderNumberStepper(
              '3. Militärkonflikte',
              '#ef4444',
              curInput.militaryPoints,
              (v) =>
                updateCurrent((p) => ({
                  ...p,
                  militaryPoints: v,
                  militaryTokens: undefined,
                })),
              { min: -12, max: 30, subLabel: 'Siegmarker (+1/+3/+5) & Niederlagen (−1)' }
            )}

            <button
              type="button"
              className="text-btn"
              style={{ alignSelf: 'flex-start', paddingLeft: 4 }}
              onClick={() => setShowMilitaryHelper((v) => !v)}
            >
              <Swords size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              {showMilitaryHelper
                ? 'Konfliktmarker-Rechner ausblenden ▲'
                : 'Konfliktmarker einzeln zählen ▼'}
            </button>

            {showMilitaryHelper && (
              <div className="sw-subhelper-box stack-xs">
                {(
                  [
                    ['age1Wins', 'Zeitalter I (+1)', 2],
                    ['age2Wins', 'Zeitalter II (+3)', 2],
                    ['age3Wins', 'Zeitalter III (+5)', 2],
                    ['defeats', 'Niederlagen (−1)', 6],
                  ] as const
                ).map(([field, lbl, maxVal]) => (
                  <div key={field} className="section-row-head">
                    <span className="muted-xs">{lbl}</span>
                    <div className="sw-stepper">
                      <button
                        type="button"
                        className="mini-icon-btn"
                        disabled={milTokens[field] <= 0}
                        onClick={() =>
                          updateMilTokens({
                            [field]: Math.max(0, milTokens[field] - 1),
                          })
                        }
                      >
                        <Minus size={13} />
                      </button>
                      <span className="mono" style={{ minWidth: 22, textAlign: 'center', fontWeight: 800 }}>
                        {milTokens[field]}
                      </span>
                      <button
                        type="button"
                        className="mini-icon-btn"
                        disabled={milTokens[field] >= maxVal}
                        onClick={() =>
                          updateMilTokens({
                            [field]: Math.min(maxVal, milTokens[field] + 1),
                          })
                        }
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. Blaue Karten */}
          {renderNumberStepper(
            '4. Blaue Karten (Zivilbauten)',
            '#3b82f6',
            curInput.civilianPoints,
            (v) => updateCurrent((p) => ({ ...p, civilianPoints: v })),
            { max: 80 }
          )}

          {/* 5. Gelbe Karten */}
          {renderNumberStepper(
            '5. Gelbe Karten (Handel)',
            '#f59e0b',
            curInput.commercialPoints,
            (v) => updateCurrent((p) => ({ ...p, commercialPoints: v })),
            { max: 60 }
          )}

          {/* 6. Grüne Karten (Wissenschafts-Automatik + Optimaler Joker!) */}
          <div className="sw-science-box stack-sm">
            <div className="section-row-head">
              <div className="player-ident" style={{ gap: 6 }}>
                <FlaskConical size={16} color="#10b981" />
                <strong>6. Grüne Karten (Wissenschaft)</strong>
              </div>
              <strong className="mono" style={{ color: '#10b981' }}>
                +{curScienceEval.points} Pkt.
              </strong>
            </div>

            <div className="segmented-control">
              <button
                type="button"
                className={curInput.science.mode === 'symbols' ? 'active' : ''}
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    science: { ...p.science, mode: 'symbols' },
                  }))
                }
              >
                Symbole (Automatik)
              </button>
              <button
                type="button"
                className={curInput.science.mode === 'direct' ? 'active' : ''}
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    science: { ...p.science, mode: 'direct' },
                  }))
                }
              >
                Punkte direkt
              </button>
            </div>

            {curInput.science.mode === 'symbols' ? (
              <>
                <div className="sw-sci-grid">
                  {(
                    [
                      ['compass', 'Kompass', <Compass size={15} key="c" />, 7],
                      ['tablet', 'Steintafel', <ScrollText size={15} key="t" />, 7],
                      ['gear', 'Zahnrad', <Settings2 size={15} key="g" />, 7],
                      ['jokers', 'Joker', <Sparkles size={15} key="j" />, 4],
                    ] as const
                  ).map(([field, lbl, icon, maxVal]) => {
                    const cnt = curInput.science[field];
                    return (
                      <div key={field} className="sw-sci-tile">
                        <span className="player-ident" style={{ gap: 4, fontSize: '0.74rem', fontWeight: 700 }}>
                          {icon}
                          {lbl}
                        </span>
                        <div className="sw-stepper">
                          <button
                            type="button"
                            className="mini-icon-btn"
                            disabled={cnt <= 0}
                            onClick={() =>
                              updateCurrent((p) => ({
                                ...p,
                                science: {
                                  ...p.science,
                                  [field]: Math.max(0, cnt - 1),
                                },
                              }))
                            }
                          >
                            <Minus size={13} />
                          </button>
                          <span className="mono" style={{ minWidth: 18, textAlign: 'center', fontWeight: 900 }}>
                            {cnt}
                          </span>
                          <button
                            type="button"
                            className="mini-icon-btn"
                            disabled={cnt >= maxVal}
                            onClick={() =>
                              updateCurrent((p) => ({
                                ...p,
                                science: {
                                  ...p.science,
                                  [field]: Math.min(maxVal, cnt + 1),
                                },
                              }))
                            }
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <span className="muted-xs mono">{curScienceEval.breakdown}</span>
              </>
            ) : (
              <div className="inline-input-row">
                <span className="muted-sm">Wissenschaftspunkte:</span>
                <input
                  type="number"
                  inputMode="numeric"
                  className="input-field compact-num mono"
                  value={curInput.science.directPoints}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) =>
                    updateCurrent((p) => ({
                      ...p,
                      science: {
                        ...p.science,
                        directPoints: clampInt(parseInt(e.target.value, 10) || 0, 0, 150),
                      },
                    }))
                  }
                />
              </div>
            )}
          </div>

          {/* 7. Violette Karten (Gilden) */}
          {renderNumberStepper(
            '7. Violette Karten (Gilden)',
            '#8b5cf6',
            curInput.guildPoints,
            (v) => updateCurrent((p) => ({ ...p, guildPoints: v })),
            { max: 60 }
          )}

          {/* Navigation / Finish Footer */}
          <div className="inline-form">
            {activePlayerIdx < match.playerIds.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => setActivePlayerIdx(activePlayerIdx + 1)}
              >
                <span>
                  Weiter → {nameOf(match.playerIds[activePlayerIdx + 1])}
                </span>
                <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-full"
                disabled={saving}
                onClick={() => void handleCommitFinalScore()}
              >
                <Check size={17} />
                <span>Endwertung abschließen</span>
              </button>
            )}
          </div>

          {activePlayerIdx < match.playerIds.length - 1 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-full"
              disabled={saving}
              onClick={() => void handleCommitFinalScore()}
            >
              <Check size={14} />
              <span>Alle Werte jetzt als Endwertung speichern</span>
            </button>
          )}
        </div>
      )}

      {/* 5. RANKING & OFFICIAL 7-CATEGORY SCOREPAD TABLE */}
      <div className="surface-card stack-sm">
        <div className="section-row-head">
          <h3 className="card-title">Wertungsblock (Übersicht)</h3>
          <span className="muted-xs">
            <Coins size={12} style={{ verticalAlign: '-2px', marginRight: 3 }} />
            Münzen bei Gleichstand
          </span>
        </div>

        <div className="table-scroll">
          <table className="rounds-table sw-scorepad-table">
            <thead>
              <tr>
                <th>Kategorie</th>
                {displayEval.rankedIds.map((pid, rankIdx) => {
                  const pName = nameOf(pid);
                  const res = displayEval.results[pid];
                  const wonder = getWonderDef(res?.wonderId);
                  const isWin = displayEval.winnerIds.includes(pid);
                  return (
                    <th key={pid}>
                      <div className="sw-th-stack">
                        <span className="cozy-th-player">
                          <CozyOnlyAvatar
                            playerId={pid}
                            players={players}
                            name={pName}
                            color={colorOf(pid, match.playerIds.indexOf(pid))}
                            size={18}
                          />
                          <StyledPlayerName
                            playerId={pid}
                            players={players}
                            name={pName}
                          />
                          {isWin && isFinished && (
                            <Crown size={12} className="gold-icon" />
                          )}
                        </span>
                        <span className="muted-xs" style={{ fontWeight: 600 }}>
                          {rankIdx + 1}. {wonder ? wonder.shortName : ''}
                        </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {SEVEN_WONDERS_CATEGORIES.map((cat) => (
                <tr key={cat.key}>
                  <td>
                    <span className="player-ident" style={{ gap: 6 }}>
                      <span
                        className="dot"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.shortLabel}</span>
                    </span>
                  </td>
                  {displayEval.rankedIds.map((pid) => {
                    const res = displayEval.results[pid];
                    const val = res ? res[cat.key] : 0;
                    return (
                      <td key={pid} className="mono">
                        {val}
                        {cat.key === 'treasuryPoints' && res && res.coins > 0 ? (
                          <span className="muted-xs"> ({res.coins}🪙)</span>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Total Sum Row */}
              <tr className="sw-total-row">
                <td>
                  <strong>Σ Gesamt</strong>
                </td>
                {displayEval.rankedIds.map((pid) => {
                  const res = displayEval.results[pid];
                  return (
                    <td key={pid} className="mono">
                      <strong style={{ fontSize: '1rem' }}>
                        {res?.totalPoints ?? 0}
                      </strong>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
