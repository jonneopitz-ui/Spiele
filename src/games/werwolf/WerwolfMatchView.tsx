import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  BookOpen,
  Check,
  Clock,
  Crown,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { createId } from '../../core/db';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, MatchViewProps, RoundRecord } from '../../core/types';
import {
  createInitialWerwolfState,
  getDeathCauseLabel,
  isPlayerInWolfPack,
  resolveDayLynch,
  resolveHunterShot,
  resolveMayorSuccession,
  resolveNightPhase,
  startNextNight,
} from './engine';
import {
  getFactionBadgeClass,
  getFactionLabel,
  getRoleDef,
} from './roles';
import {
  isVibrationSupported,
  loadWerwolfVibrationEnabled,
  saveWerwolfVibrationEnabled,
  triggerWerwolfVibration,
} from './haptics';
import {
  isSpeechSupported,
  speakWerwolfLine,
  stopWerwolfSpeech,
} from './speech';
import type {
  WerwolfConfig,
  WerwolfGameState,
  WerwolfNightActions,
  WerwolfNightStep,
  WerwolfRoundData,
} from './types';

const DEVICE_PLAYER_KEY_PREFIX = 'spieleblock_ww_identity_v1_';

function loadLocalIdentity(matchId: string): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(`${DEVICE_PLAYER_KEY_PREFIX}${matchId}`);
}

function saveLocalIdentity(matchId: string, playerId: string | null): void {
  if (typeof window === 'undefined') return;
  const key = `${DEVICE_PLAYER_KEY_PREFIX}${matchId}`;
  if (playerId) {
    localStorage.setItem(key, playerId);
  } else {
    localStorage.removeItem(key);
  }
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const WerwolfMatchView: React.FC<
  MatchViewProps<WerwolfConfig, WerwolfRoundData>
> = ({
  match,
  players,
  onSaveMatch,
  onBack,
  onRematch,
  readOnly = false,
  currentUid = null,
}) => {
  const config = match.config;
  const state = config.liveState;

  // Determine whether this device is the match host / narrator
  const isHostDevice =
    !match.hostUid || !currentUid || match.hostUid === currentUid;

  // Identity on this device ('__host__' for Narrator console, or an active playerId)
  const [identity, setIdentity] = useState<string | null>(() => {
    const saved = loadLocalIdentity(match.id);
    if (saved) return saved;
    if (config.playMode === 'host' && isHostDevice) return '__host__';
    return null;
  });

  // UI states
  const [roleRevealed, setRoleRevealed] = useState(false);
  const [hostPrivacyVeil, setHostPrivacyVeil] = useState(false);
  const [passPhonePlayerId, setPassPhonePlayerId] = useState<string | null>(null);
  const [passPhoneRevealed, setPassPhoneRevealed] = useState(false);

  // Silent-mode decoy moon taps & Blinzelmädchen peek
  const [moonTaps, setMoonTaps] = useState(0);
  const [blinzelFlashWolfId, setBlinzelFlashWolfId] = useState<string | null>(null);

  // Table Speech Narrator toggle (in no_host + speech mode, ONE table phone turns this ON)
  const [speechEnabled, setSpeechEnabled] = useState<boolean>(
    () => config.playMode === 'no_host' && config.wakeMode === 'speech' && isHostDevice
  );
  const [vibrationEnabled, setVibrationEnabled] = useState<boolean>(() =>
    loadWerwolfVibrationEnabled()
  );
  const lastSpokenStepRef = useRef<string>('');
  const decoyAdvanceTimerRef = useRef<number | null>(null);
  const [decoySecondsLeft, setDecoySecondsLeft] = useState<number>(0);

  // Day discussion timer (default 5 min)
  const [timerSec, setTimerSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  // Selection states for multi-pick / confirmation steps
  const [pendingLynchId, setPendingLynchId] = useState<string | null>(null);
  const [pendingMayorId, setPendingMayorId] = useState<string | null>(null);
  const [pendingHunterTargetId, setPendingHunterTargetId] = useState<string | null>(null);
  const [amorDraft, setAmorDraft] = useState<string[]>([]);
  const [goetheDraft, setGoetheDraft] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  // Initialize liveState automatically on first open if not yet dealt
  const initTriggeredRef = useRef(false);
  useEffect(() => {
    if (state || initTriggeredRef.current || readOnly) return;
    initTriggeredRef.current = true;
    const fresh = createInitialWerwolfState(match.playerIds, config);
    const updated: Match<WerwolfConfig, WerwolfRoundData> = {
      ...match,
      updatedAt: Date.now(),
      config: { ...config, liveState: fresh },
    };
    void onSaveMatch(updated);
  }, [state, readOnly, match, config, onSaveMatch]);

  // Day discussion timer tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Helper to persist updated WerwolfGameState (+ optional RoundRecord & Match finish status)
  const commitState = async (
    nextState: WerwolfGameState,
    roundRecord?: RoundRecord<WerwolfRoundData>
  ) => {
    if (saving) return;
    setSaving(true);
    try {
      const nextRounds = roundRecord
        ? [...match.rounds, roundRecord]
        : match.rounds;
      const isFinished = nextState.phase === 'finished' && Boolean(nextState.winner);
      const updated: Match<WerwolfConfig, WerwolfRoundData> = {
        ...match,
        status: isFinished ? 'finished' : 'active',
        updatedAt: Date.now(),
        ...(isFinished
          ? {
              finishedAt: Date.now(),
              winnerIds: nextState.winner?.winnerIds ?? [],
            }
          : {}),
        rounds: nextRounds,
        config: {
          ...config,
          liveState: nextState,
        },
      };
      await onSaveMatch(updated);
    } finally {
      setSaving(false);
    }
  };

  const currentNightStep: WerwolfNightStep | undefined =
    state && state.phase === 'night'
      ? state.nightSteps[state.nightStepIndex]
      : undefined;

  // Speech announcements + Automatic Decoy Timer for dead roles in No-Host Mode
  useEffect(() => {
    if (decoyAdvanceTimerRef.current !== null) {
      window.clearInterval(decoyAdvanceTimerRef.current);
      decoyAdvanceTimerRef.current = null;
      setDecoySecondsLeft(0);
    }

    if (!state || state.phase !== 'night' || !currentNightStep) {
      return;
    }

    const stepKey = `${state.nightNumber}-${currentNightStep.id}`;
    if (
      config.playMode === 'no_host' &&
      config.wakeMode === 'speech' &&
      speechEnabled &&
      lastSpokenStepRef.current !== stepKey
    ) {
      lastSpokenStepRef.current = stepKey;
      const prefix =
        state.nightStepIndex === 0
          ? `Nacht ${state.nightNumber}. Das ganze Dorf schläft ein. `
          : '';
      speakWerwolfLine(`${prefix}${currentNightStep.speechWake}`);
    }

    // Automatic decoy timer in No-Host mode (driven by Host device so only 1 phone advances!)
    if (
      config.playMode === 'no_host' &&
      currentNightStep.isDecoy &&
      isHostDevice &&
      !readOnly
    ) {
      const waitSec = 7 + Math.floor(Math.random() * 4);
      setDecoySecondsLeft(waitSec);
      let left = waitSec;
      decoyAdvanceTimerRef.current = window.setInterval(() => {
        left -= 1;
        setDecoySecondsLeft(left);
        if (left <= 0) {
          if (decoyAdvanceTimerRef.current !== null) {
            window.clearInterval(decoyAdvanceTimerRef.current);
            decoyAdvanceTimerRef.current = null;
          }
          void advanceNightStep(state, state.currentNight);
        }
      }, 1000);
    }

    return () => {
      if (decoyAdvanceTimerRef.current !== null) {
        window.clearInterval(decoyAdvanceTimerRef.current);
        decoyAdvanceTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.phase, state?.nightNumber, state?.nightStepIndex, speechEnabled]);

  // Announce morning deaths via speech if enabled
  const lastMorningSpokenRef = useRef<number>(0);
  useEffect(() => {
    if (
      !state ||
      state.phase !== 'morning' ||
      config.playMode !== 'no_host' ||
      config.wakeMode !== 'speech' ||
      !speechEnabled ||
      lastMorningSpokenRef.current === state.dayNumber
    ) {
      return;
    }
    lastMorningSpokenRef.current = state.dayNumber;
    if (state.lastMorningDeaths.length === 0) {
      speakWerwolfLine(
        `Der Morgen bricht an. Das Dorf wacht auf! Gute Nachrichten: Niemand ist in dieser Nacht gestorben.`
      );
    } else {
      const names = state.lastMorningDeaths
        .map((d) => nameOf(d.playerId))
        .join(' und ');
      speakWerwolfLine(
        `Der Morgen bricht an. Das Dorf wacht auf! Heute Nacht gestorben: ${names}.`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.phase, state?.dayNumber, speechEnabled]);

  useEffect(() => {
    return () => stopWerwolfSpeech();
  }, []);

  const advanceNightStep = async (
    baseState: WerwolfGameState,
    updatedNightActions: WerwolfNightActions
  ) => {
    const nextIdx = baseState.nightStepIndex + 1;
    const withActions: WerwolfGameState = {
      ...baseState,
      currentNight: updatedNightActions,
    };

    if (nextIdx < baseState.nightSteps.length) {
      if (
        config.playMode === 'no_host' &&
        config.wakeMode === 'speech' &&
        speechEnabled &&
        currentNightStep
      ) {
        speakWerwolfLine(currentNightStep.speechSleep);
      }
      setAmorDraft([]);
      setGoetheDraft([]);
      await commitState({ ...withActions, nightStepIndex: nextIdx });
      return;
    }

    // End of night -> resolve all actions & enter Morning (or Hunter/Victory)
    const { nextState, morningDeaths, summary } = resolveNightPhase(
      withActions,
      config,
      nameOf
    );

    const scores: Record<string, number> = {};
    for (const pid of nextState.activePlayerIds) {
      scores[pid] = nextState.aliveIds.includes(pid) ? 1 : 0;
    }
    const roundRec: RoundRecord<WerwolfRoundData> = {
      id: createId(),
      roundNumber: match.rounds.length + 1,
      timestamp: Date.now(),
      scores,
      data: {
        phase: 'night',
        cycleNumber: baseState.nightNumber,
        deaths: morningDeaths,
        summary,
      },
    };
    setAmorDraft([]);
    setGoetheDraft([]);
    await commitState(nextState, roundRec);
  };

  const handleSelectIdentity = async (chosen: string) => {
    setIdentity(chosen);
    setRoleRevealed(false);
    saveLocalIdentity(match.id, chosen);
    if (
      state &&
      chosen !== '__host__' &&
      currentUid &&
      !readOnly &&
      state.deviceClaims[chosen] !== currentUid
    ) {
      await commitState({
        ...state,
        deviceClaims: { ...state.deviceClaims, [chosen]: currentUid },
      });
    }
  };

  const handleResetIdentity = () => {
    setIdentity(null);
    setRoleRevealed(false);
    saveLocalIdentity(match.id, null);
  };

  // Haptic notifications for the player's phone (wake up, Amor, Goethe, Urwolf, Hunter, Mayor, Blinzelmädchen)
  const hapticPrevRef = useRef<{
    identity: string | null;
    wakeKey: string;
    lover: boolean;
    enchanted: boolean;
    infected: boolean;
    hunterTurn: boolean;
    mayorEvent: boolean;
    blinzelKey: string;
  } | null>(null);

  useEffect(() => {
    const pid = identity && identity !== '__host__' ? identity : null;
    if (!state || !pid) {
      hapticPrevRef.current = null;
      return;
    }

    const curStep =
      state.phase === 'night'
        ? state.nightSteps[state.nightStepIndex]
        : undefined;
    const isActorNow = Boolean(
      curStep && !curStep.isDecoy && curStep.actorIds.includes(pid)
    );
    const wakeKey = isActorNow ? `${state.nightNumber}:${curStep!.id}` : '';
    const lover = Boolean(state.lovers?.includes(pid));
    const enchanted = state.enchantedIds.includes(pid);
    const infected = state.infectedIds.includes(pid);
    const hunterTurn =
      state.phase === 'hunter_shot' && state.pendingHunterId === pid;
    const mayorEvent =
      state.mayorId === pid ||
      (state.phase === 'mayor_succession' &&
        state.pendingMayorSuccessionFromId === pid);
    const isBlinzelNow =
      state.roles[pid] === 'blinzelmaedchen' &&
      state.aliveIds.includes(pid) &&
      state.phase === 'night' &&
      Boolean(curStep?.blinzelAllowed);
    const blinzelKey = isBlinzelNow ? `${state.nightNumber}:${curStep!.id}` : '';

    const prev = hapticPrevRef.current;
    // Seed snapshot on initial mount or identity change so reloading never buzzes falsely
    if (!prev || prev.identity !== pid) {
      hapticPrevRef.current = {
        identity: pid,
        wakeKey,
        lover,
        enchanted,
        infected,
        hunterTurn,
        mayorEvent,
        blinzelKey,
      };
      return;
    }

    if (hunterTurn && !prev.hunterTurn) {
      triggerWerwolfVibration('hunter_shot', vibrationEnabled);
    } else if (infected && !prev.infected) {
      triggerWerwolfVibration('urwolf_infected', vibrationEnabled);
    } else if (lover && !prev.lover) {
      triggerWerwolfVibration('amor_lover', vibrationEnabled);
    } else if (enchanted && !prev.enchanted) {
      triggerWerwolfVibration('goethe_enchanted', vibrationEnabled);
    } else if (mayorEvent && !prev.mayorEvent) {
      triggerWerwolfVibration('mayor_event', vibrationEnabled);
    } else if (wakeKey && wakeKey !== prev.wakeKey) {
      triggerWerwolfVibration('wake_turn', vibrationEnabled);
    } else if (blinzelKey && blinzelKey !== prev.blinzelKey) {
      triggerWerwolfVibration('blinzel_wolf', vibrationEnabled);
    }

    hapticPrevRef.current = {
      identity: pid,
      wakeKey,
      lover,
      enchanted,
      infected,
      hunterTurn,
      mayorEvent,
      blinzelKey,
    };
  }, [state, identity, vibrationEnabled]);

  const isNarratorView = config.playMode === 'host' && identity === '__host__';
  const myPlayerId =
    identity && identity !== '__host__' ? identity : null;

  // Precompute alive/dead lists
  const activePlayerIds = useMemo(
    () => state?.activePlayerIds ?? [],
    [state?.activePlayerIds]
  );

  if (!state) {
    return (
      <div className="page-stack">
        <div className="surface-card empty-box">
          Rollen werden gemischt &amp; ausgeteilt…
        </div>
      </div>
    );
  }

  const narratorName =
    config.playMode === 'host'
      ? config.narratorPlayerId
        ? nameOf(config.narratorPlayerId)
        : match.hostName || 'Erzähler:in'
      : 'Ohne Erzähler:in';

  // =========================================================================
  // 1. FINISHED SCREEN (Full Role Reveal + Full Chronicle for Everyone!)
  // =========================================================================
  if (state.phase === 'finished' && state.winner) {
    return (
      <div className="page-stack">
        <div className="top-bar">
          <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
            <ArrowLeft size={20} />
          </button>
          <div className="top-bar-title">
            <strong>Werwolf – Abschluss</strong>
            <span className="muted-xs">
              {state.nightNumber} {state.nightNumber === 1 ? 'Nacht' : 'Nächte'} ·{' '}
              {narratorName}
            </span>
          </div>
          <div style={{ width: 40 }} />
        </div>

        <div className="surface-card banner-winner ww-victory-banner stack-sm">
          <div className="player-ident">
            <Trophy size={26} className="gold-icon" />
            <div>
              <h2 style={{ margin: 0 }}>{state.winner.title}</h2>
              <span className="muted-xs">{state.winner.subtitle}</span>
            </div>
          </div>
          {state.winner.winnerIds.length > 0 && (
            <div className="chip-row">
              {state.winner.winnerIds.map((pid, idx) => (
                <span key={pid} className="cozy-inline-player-pill">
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
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Full Role Resolution */}
        <div className="surface-card stack-sm">
          <h3 className="card-title">Rollen-Auflösung</h3>
          <div className="stack-xs">
            {activePlayerIds.map((pid, idx) => {
              const role = getRoleDef(state.roles[pid], config.customRoles);
              const alive = state.aliveIds.includes(pid);
              const infected = state.infectedIds.includes(pid);
              const enchanted = state.enchantedIds.includes(pid);
              const isLover = state.lovers?.includes(pid);
              const cause = state.deathCauses[pid];
              return (
                <div
                  key={pid}
                  className={`ww-player-status-row ${alive ? '' : 'dead'}`}
                >
                  <div className="player-ident">
                    <PlayerAvatarDot
                      playerId={pid}
                      players={players}
                      name={nameOf(pid)}
                      color={colorOf(pid, idx)}
                      size={28}
                    />
                    <div>
                      <div className="ww-role-title-line">
                        <StyledPlayerName
                          playerId={pid}
                          players={players}
                          name={nameOf(pid)}
                          as="strong"
                        />
                        {state.mayorId === pid && <Crown size={13} className="gold-icon" />}
                        {isLover && <Heart size={13} color="#ec4899" />}
                        {enchanted && <Sparkles size={13} color="#a855f7" />}
                      </div>
                      <span className="muted-xs">
                        {alive ? 'Überlebt' : cause ? getDeathCauseLabel(cause) : 'Gestorben'}
                        {infected ? ' · Infiziert (Werwolf)' : ''}
                        {enchanted ? ' · Verzaubert (Reime)' : ''}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`ww-faction-pill ${getFactionBadgeClass(
                      infected ? 'werwolf' : role.faction
                    )}`}
                  >
                    {role.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Full Night-by-Night Chronicle */}
        <div className="surface-card stack-sm">
          <h3 className="card-title">Chronik der Partie</h3>
          <div className="stack-xs">
            {state.chronicle.map((entry) => (
              <div key={entry.id} className="ww-chronicle-item">
                <div className="ww-chronicle-head">
                  <span className="tag">{entry.phaseLabel}</span>
                </div>
                <div>{entry.summary}</div>
                {entry.secretDetail && (
                  <div className="muted-xs" style={{ marginTop: 3 }}>
                    {entry.secretDetail}
                  </div>
                )}
              </div>
            ))}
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
            <span>Neue Runde</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            Zurück
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. IDENTITY GATE ("Wer bist du?" — Anti-Spoiler Multi-Phone Entry!)
  // =========================================================================
  if (!identity) {
    return (
      <div className="page-stack">
        <div className="top-bar">
          <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
            <ArrowLeft size={20} />
          </button>
          <div className="top-bar-title">
            <strong>Werwolf – Handy verknüpfen</strong>
            <span className="muted-xs">
              {config.playMode === 'host'
                ? `Mit Erzähler:in (${narratorName})`
                : 'Ohne Erzähler:in – Alle spielen mit'}
            </span>
          </div>
          <div style={{ width: 40 }} />
        </div>

        <div className="surface-card stack-md">
          <div className="stack-xs">
            <h3 className="card-title">Wer bist du an diesem Handy?</h3>
            <p className="muted-xs" style={{ margin: 0 }}>
              Tippe auf deinen Namen, um ausschließlich deine eigene geheime Rollenkarte zu sehen – niemand sonst sieht sie!
            </p>
          </div>

          <div className="ww-identity-grid">
            {activePlayerIds.map((pid, idx) => (
              <button
                key={pid}
                type="button"
                className="ww-identity-btn"
                onClick={() => void handleSelectIdentity(pid)}
              >
                <PlayerAvatarDot
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  color={colorOf(pid, idx)}
                  size={34}
                />
                <StyledPlayerName
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  as="strong"
                />
              </button>
            ))}
          </div>

          {config.playMode === 'host' && (
            <>
              <hr className="divider" />
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => void handleSelectIdentity('__host__')}
              >
                <BookOpen size={17} />
                <span>Ich bin Erzähler:in ({narratorName})</span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SHARED RENDER HELPERS FOR NIGHT ACTIONS (used by Narrator AND No-Host active phones!)
  // =========================================================================
  const renderNightActionControls = (
    step: WerwolfNightStep,
    mode: 'narrator' | 'player'
  ) => {
    const alive = state.aliveIds;
    const act = state.currentNight;

    // 1. Amor (pick 2 lovers)
    if (step.kind === 'amor') {
      const toggleLover = (pid: string) => {
        setAmorDraft((prev) => {
          if (prev.includes(pid)) return prev.filter((x) => x !== pid);
          if (prev.length >= 2) return [prev[1], pid];
          return [...prev, pid];
        });
      };
      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            Wähle genau <strong>2 Personen</strong>, die sich unsterblich verlieben:
          </p>
          <div className="ww-target-grid">
            {alive.map((pid, idx) => {
              const picked = amorDraft.includes(pid);
              return (
                <button
                  key={pid}
                  type="button"
                  className={`ww-target-btn ${picked ? 'selected' : ''}`}
                  onClick={() => toggleLover(pid)}
                >
                  <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                  <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                  {picked && <Heart size={14} color="#ec4899" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-full"
            disabled={amorDraft.length !== 2 || saving}
            onClick={() =>
              void advanceNightStep(state, {
                ...act,
                amorPair: [amorDraft[0], amorDraft[1]],
              })
            }
          >
            <Heart size={16} />
            <span>Liebespaar bestätigen</span>
          </button>
        </div>
      );
    }

    // 2. Beschützer:in (pick 1 alive, not lastBeschuetzerTargetId)
    if (step.kind === 'beschuetzer') {
      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            Wähle 1 Person, die heute Nacht vor Werwölfen geschützt ist
            {state.lastBeschuetzerTargetId
              ? ` (nicht ${nameOf(state.lastBeschuetzerTargetId)} wie letzte Nacht)`
              : ''}:
          </p>
          <div className="ww-target-grid">
            {alive.map((pid, idx) => {
              const blocked = state.lastBeschuetzerTargetId === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={blocked || saving}
                  className="ww-target-btn"
                  onClick={() =>
                    void advanceNightStep(state, {
                      ...act,
                      beschuetzerTargetId: pid,
                    })
                  }
                >
                  <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                  <span>
                    {nameOf(pid)}
                    {blocked ? ' (gesperrt)' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 3. Bettmatratze (must pick a DIFFERENT alive player, not self & not last host)
    if (step.kind === 'bettmatratze') {
      const matratzeId = step.actorIds[0];
      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            Bei wem übernachtet die Bettmatratze heute? (Muss jede Nacht wechseln!)
          </p>
          <div className="ww-target-grid">
            {alive
              .filter((pid) => pid !== matratzeId)
              .map((pid, idx) => {
                const blocked = state.lastBettmatratzeHostId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    disabled={blocked || saving}
                    className="ww-target-btn"
                    onClick={() =>
                      void advanceNightStep(state, {
                        ...act,
                        bettmatratzeHostId: pid,
                      })
                    }
                  >
                    <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                    <span>
                      {nameOf(pid)}
                      {blocked ? ' (letzte Nacht)' : ''}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      );
    }

    // 4. Werwölfe (with live multi-wolf votes in no-host mode + Blinzelmädchen reminder!)
    if (step.kind === 'werwoelfe') {
      const votes = act.wolfVotes ?? {};
      const myVote = myPlayerId ? votes[myPlayerId] : undefined;
      const aliveWolves = step.actorIds;

      const handleWolfVote = async (targetId: string) => {
        if (mode === 'narrator') {
          await advanceNightStep(state, { ...act, wolfTargetId: targetId });
          return;
        }
        if (!myPlayerId) return;
        const nextVotes = { ...votes, [myPlayerId]: targetId };
        // If only 1 alive wolf, or all alive wolves agree on the same target -> auto-confirm!
        const allAgreed =
          aliveWolves.length > 0 &&
          aliveWolves.every((wid) => nextVotes[wid] === targetId);

        if (allAgreed) {
          await advanceNightStep(state, {
            ...act,
            wolfVotes: nextVotes,
            wolfTargetId: targetId,
          });
        } else {
          await commitState({
            ...state,
            currentNight: { ...act, wolfVotes: nextVotes },
          });
        }
      };

      return (
        <div className="stack-sm">
          {mode === 'player' && aliveWolves.length > 1 && (
            <div className="ww-info-box">
              <strong>Dein Rudel:</strong>{' '}
              {aliveWolves.map((wid) => nameOf(wid)).join(', ')}
              <span className="muted-xs block">
                Tippt alle auf dasselbe Opfer – sobald ihr euch einig seid, geht es automatisch weiter!
              </span>
            </div>
          )}

          {mode === 'narrator' &&
            state.aliveIds.some((pid) => state.roles[pid] === 'blinzelmaedchen') && (
              <div className="inline-hint hint-warn">
                👀 <strong>Blinzelmädchen aktiv:</strong> Darf ausschließlich jetzt während der Werwolf-Phase blinzeln!
              </div>
            )}

          <div className="ww-target-grid">
            {alive.map((pid, idx) => {
              const votersForThis = Object.entries(votes)
                .filter(([, tid]) => tid === pid)
                .map(([wid]) => nameOf(wid));
              const isWolf = isPlayerInWolfPack(pid, state);
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={saving}
                  className={`ww-target-btn ${myVote === pid ? 'selected' : ''}`}
                  onClick={() => void handleWolfVote(pid)}
                >
                  <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                  <div style={{ textAlign: 'left' }}>
                    <div>
                      {nameOf(pid)} {isWolf ? '🐺' : ''}
                    </div>
                    {votersForThis.length > 0 && (
                      <span className="muted-xs">
                        Stimmen: {votersForThis.join(', ')}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {mode === 'player' && myVote && aliveWolves.length > 1 && (
            <button
              type="button"
              className="btn btn-primary btn-sm btn-full"
              disabled={saving}
              onClick={() =>
                void advanceNightStep(state, {
                  ...act,
                  wolfTargetId: myVote,
                })
              }
            >
              <Check size={15} />
              <span>Opfer „{nameOf(myVote)}“ jetzt festlegen</span>
            </button>
          )}
        </div>
      );
    }

    // 5. Urwolf (1x infect wolfTargetId instead of killing)
    if (step.kind === 'urwolf') {
      const victimName = act.wolfTargetId ? nameOf(act.wolfTargetId) : null;
      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            {victimName
              ? `Heutiges Wolfsopfer: ${victimName}. Einmalig pro Spiel infizieren (wird zum Werwolf) statt fressen?`
              : 'Kein Wolfsopfer ausgewählt.'}
          </p>
          <div className="inline-form">
            {victimName && !state.urwolfUsed && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ flex: 1 }}
                disabled={saving}
                onClick={() =>
                  void advanceNightStep(state, { ...act, urwolfInfect: true })
                }
              >
                <Flame size={16} />
                <span>{victimName} infizieren!</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              disabled={saving}
              onClick={() =>
                void advanceNightStep(state, { ...act, urwolfInfect: false })
              }
            >
              <span>Nicht nutzen</span>
            </button>
          </div>
        </div>
      );
    }

    // 6. Großer Böser Wolf (2nd kill)
    if (step.kind === 'grosser_boeser_wolf') {
      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            Wähle ein zweites Opfer (oder überspringen):
          </p>
          <div className="ww-target-grid">
            {alive
              .filter((pid) => pid !== act.wolfTargetId)
              .map((pid, idx) => (
                <button
                  key={pid}
                  type="button"
                  disabled={saving}
                  className="ww-target-btn"
                  onClick={() =>
                    void advanceNightStep(state, { ...act, gbwTargetId: pid })
                  }
                >
                  <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                  <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                </button>
              ))}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-full"
            disabled={saving}
            onClick={() => void advanceNightStep(state, act)}
          >
            Kein zweites Opfer
          </button>
        </div>
      );
    }

    // 7. Weißer Werwolf (even nights — kill another wolf optionally)
    if (step.kind === 'weisser_werwolf') {
      const otherWolves = alive.filter(
        (pid) =>
          isPlayerInWolfPack(pid, state) &&
          state.roles[pid] !== 'weisser_werwolf'
      );
      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            Gerade Nacht! Du darfst optional einen anderen Werwolf fressen:
          </p>
          <div className="ww-target-grid">
            {otherWolves.map((pid, idx) => (
              <button
                key={pid}
                type="button"
                disabled={saving}
                className="ww-target-btn"
                onClick={() =>
                  void advanceNightStep(state, {
                    ...act,
                    whiteWolfTargetId: pid,
                  })
                }
              >
                <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                <span>{nameOf(pid)} 🐺</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-full"
            disabled={saving}
            onClick={() => void advanceNightStep(state, act)}
          >
            Niemanden fressen
          </button>
        </div>
      );
    }

    // 8. Seher:in (inspect 1 player -> reveals role privately before continuing!)
    if (step.kind === 'seherin') {
      const inspectedId = act.seherinTargetId;
      if (inspectedId) {
        const revealedRole = getRoleDef(
          state.roles[inspectedId],
          config.customRoles
        );
        const infected = state.infectedIds.includes(inspectedId);
        return (
          <div className="stack-sm">
            <div className="ww-reveal-result-card">
              <span className="muted-xs">Vision (Seher:in)</span>
              <strong style={{ fontSize: '1.1rem' }}>
                {nameOf(inspectedId)} ist:
              </strong>
              <span
                className={`ww-faction-pill ${getFactionBadgeClass(
                  infected ? 'werwolf' : revealedRole.faction
                )}`}
                style={{ fontSize: '0.88rem', padding: '4px 12px' }}
              >
                {revealedRole.name}
                {infected ? ' (Infiziert – Werwolf!)' : ''}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={saving}
              onClick={() => void advanceNightStep(state, act)}
            >
              <Check size={16} />
              <span>Gesehen – wieder einschlafen</span>
            </button>
          </div>
        );
      }

      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            Wessen wahre Rolle möchtest du aufdecken?
          </p>
          <div className="ww-target-grid">
            {alive
              .filter((pid) => pid !== step.actorIds[0])
              .map((pid, idx) => (
                <button
                  key={pid}
                  type="button"
                  disabled={saving}
                  className="ww-target-btn"
                  onClick={() =>
                    void commitState({
                      ...state,
                      currentNight: {
                        ...act,
                        seherinTargetId: pid,
                        seherinResultRoleId: state.roles[pid],
                      },
                    })
                  }
                >
                  <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                  <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                </button>
              ))}
          </div>
        </div>
      );
    }

    // 9. Hexe (sees wolf victim; single-use heal + single-use poison, NEVER refills!)
    if (step.kind === 'hexe') {
      const wolfVictimId =
        act.wolfTargetId && !act.urwolfInfect ? act.wolfTargetId : null;
      const healAvailable = !state.hexeHealUsed;
      const poisonAvailable = !state.hexePoisonUsed;

      return (
        <div className="stack-sm">
          <div className="ww-info-box">
            {wolfVictimId ? (
              <>
                <strong>Werwolf-Opfer heute Nacht:</strong> {nameOf(wolfVictimId)}
              </>
            ) : (
              <span>Heute Nacht gibt es kein Werwolf-Opfer.</span>
            )}
          </div>

          <div className="stack-xs">
            <span className="field-label" style={{ marginBottom: 0 }}>
              Heiltrank ({healAvailable ? '1× verfügbar' : 'bereits verbraucht'})
            </span>
            {healAvailable && wolfVictimId ? (
              <button
                type="button"
                className={`btn btn-sm btn-full ${
                  act.hexeHeal ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() =>
                  void commitState({
                    ...state,
                    currentNight: { ...act, hexeHeal: !act.hexeHeal },
                  })
                }
              >
                <Shield size={15} />
                <span>
                  {act.hexeHeal
                    ? `✓ ${nameOf(wolfVictimId)} wird geheilt`
                    : `${nameOf(wolfVictimId)} heilen (einmalig)`}
                </span>
              </button>
            ) : (
              <span className="muted-xs">
                {!healAvailable
                  ? 'Heiltrank wurde bereits eingesetzt (füllt sich nicht auf).'
                  : 'Kein Opfer zum Heilen.'}
              </span>
            )}
          </div>

          <div className="stack-xs">
            <span className="field-label" style={{ marginBottom: 0 }}>
              Gifttrank ({poisonAvailable ? '1× verfügbar' : 'bereits verbraucht'})
            </span>
            {poisonAvailable ? (
              <div className="ww-target-grid">
                {alive.map((pid, idx) => {
                  const chosen = act.hexePoisonTargetId === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      className={`ww-target-btn ${chosen ? 'selected danger' : ''}`}
                      onClick={() =>
                        void commitState({
                          ...state,
                          currentNight: {
                            ...act,
                            hexePoisonTargetId: chosen ? undefined : pid,
                          },
                        })
                      }
                    >
                      <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                      <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="muted-xs">
                Gifttrank wurde bereits eingesetzt (füllt sich nicht auf).
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full"
            disabled={saving}
            onClick={() => void advanceNightStep(state, act)}
          >
            <Check size={16} />
            <span>Hexen-Zug abschließen</span>
          </button>
        </div>
      );
    }

    // 10. Goethe (enchants 1 or 2 un-enchanted alive players permanently!)
    if (step.kind === 'goethe') {
      const goetheId = step.actorIds[0];
      const eligible = alive.filter(
        (pid) => pid !== goetheId && !state.enchantedIds.includes(pid)
      );
      const maxPick = Math.min(config.goetheTargetsPerNight, eligible.length);

      const toggleGoethe = (pid: string) => {
        setGoetheDraft((prev) => {
          if (prev.includes(pid)) return prev.filter((x) => x !== pid);
          if (prev.length >= maxPick) {
            return maxPick === 1 ? [pid] : [...prev.slice(1), pid];
          }
          return [...prev, pid];
        });
      };

      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            Wähle <strong>{maxPick}</strong>{' '}
            {maxPick === 1 ? 'Person' : 'Personen'} zum Verzaubern (müssen ab morgen für immer in Reimen sprechen!):
          </p>
          <div className="ww-target-grid">
            {eligible.map((pid, idx) => {
              const picked = goetheDraft.includes(pid);
              return (
                <button
                  key={pid}
                  type="button"
                  className={`ww-target-btn ${picked ? 'selected' : ''}`}
                  onClick={() => toggleGoethe(pid)}
                >
                  <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                  <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                  {picked && <Sparkles size={14} color="#a855f7" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-full"
            disabled={(maxPick > 0 && goetheDraft.length !== maxPick) || saving}
            onClick={() =>
              void advanceNightStep(state, {
                ...act,
                goetheTargetIds: goetheDraft,
              })
            }
          >
            <Sparkles size={16} />
            <span>Verzauberung bestätigen</span>
          </button>
        </div>
      );
    }

    // 11. Custom role step
    const customDef = config.customRoles.find((c) => c.id === step.customRoleId);
    if (customDef && customDef.actionType === 'pick_player') {
      return (
        <div className="stack-sm">
          <p className="muted-xs" style={{ margin: 0 }}>
            {customDef.description}
          </p>
          <div className="ww-target-grid">
            {alive.map((pid, idx) => (
              <button
                key={pid}
                type="button"
                disabled={saving}
                className="ww-target-btn"
                onClick={() =>
                  void advanceNightStep(state, {
                    ...act,
                    customTargets: {
                      ...(act.customTargets ?? {}),
                      [customDef.id]: pid,
                    },
                  })
                }
              >
                <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-full"
            disabled={saving}
            onClick={() => void advanceNightStep(state, act)}
          >
            Überspringen
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        className="btn btn-primary btn-full"
        disabled={saving}
        onClick={() => void advanceNightStep(state, act)}
      >
        <Check size={16} />
        <span>Schritt abschließen</span>
      </button>
    );
  };

  // =========================================================================
  // 3. SPECIAL REACTION PHASES: HUNTER SHOT & MAYOR SUCCESSION
  // =========================================================================
  const canControlReactions =
    !readOnly &&
    (isNarratorView ||
      config.playMode === 'no_host' ||
      (state.phase === 'hunter_shot' && myPlayerId === state.pendingHunterId) ||
      (state.phase === 'mayor_succession' &&
        myPlayerId === state.pendingMayorSuccessionFromId));

  const renderReactionPanel = () => {
    if (state.phase === 'hunter_shot' && state.pendingHunterId) {
      return (
        <div className="surface-card ww-alert-card stack-md">
          <div className="player-ident">
            <Flame size={22} color="#ef4444" />
            <div>
              <h3 className="card-title">
                Letzter Schuss: {nameOf(state.pendingHunterId)} (Jäger:in)
              </h3>
              <span className="muted-xs">
                Wähle eine lebende Person, die mit in den Tod gerissen wird!
              </span>
            </div>
          </div>

          {canControlReactions ? (
            <>
              <div className="ww-target-grid">
                {state.aliveIds.map((pid, idx) => (
                  <button
                    key={pid}
                    type="button"
                    className={`ww-target-btn ${
                      pendingHunterTargetId === pid ? 'selected danger' : ''
                    }`}
                    onClick={() => setPendingHunterTargetId(pid)}
                  >
                    <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                    <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-danger btn-full"
                disabled={!pendingHunterTargetId || saving}
                onClick={() => {
                  if (!pendingHunterTargetId) return;
                  const next = resolveHunterShot(
                    state,
                    config,
                    pendingHunterTargetId,
                    nameOf
                  );
                  setPendingHunterTargetId(null);
                  void commitState(next);
                }}
              >
                <Skull size={16} />
                <span>Schuss bestätigen</span>
              </button>
            </>
          ) : (
            <p className="muted-sm">
              Warte auf den letzten Schuss von{' '}
              <strong>{nameOf(state.pendingHunterId)}</strong>…
            </p>
          )}
        </div>
      );
    }

    if (
      state.phase === 'mayor_succession' &&
      state.pendingMayorSuccessionFromId
    ) {
      return (
        <div className="surface-card ww-mayor-card stack-md">
          <div className="player-ident">
            <Crown size={22} className="gold-icon" />
            <div>
              <h3 className="card-title">Bürgermeister:innen-Nachfolge</h3>
              <span className="muted-xs">
                {nameOf(state.pendingMayorSuccessionFromId)} ist gestorben und bestimmt die Nachfolge:
              </span>
            </div>
          </div>

          {canControlReactions ? (
            <>
              <div className="ww-target-grid">
                {state.aliveIds.map((pid, idx) => (
                  <button
                    key={pid}
                    type="button"
                    className={`ww-target-btn ${
                      pendingMayorId === pid ? 'selected' : ''
                    }`}
                    onClick={() => setPendingMayorId(pid)}
                  >
                    <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                    <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                  </button>
                ))}
              </div>
              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={!pendingMayorId || saving}
                  onClick={() => {
                    const next = resolveMayorSuccession(
                      state,
                      config,
                      pendingMayorId,
                      nameOf
                    );
                    setPendingMayorId(null);
                    void commitState(next);
                  }}
                >
                  <Crown size={15} />
                  <span>Amt übergeben</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() => {
                    const next = resolveMayorSuccession(
                      state,
                      config,
                      null,
                      nameOf
                    );
                    setPendingMayorId(null);
                    void commitState(next);
                  }}
                >
                  Ohne Amt
                </button>
              </div>
            </>
          ) : (
            <p className="muted-sm">
              Warte auf die Bürgermeister:innen-Nachfolge…
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  // =========================================================================
  // 4. SHARED DAY-PHASE UI (Morning Report, Day 1 Mayor Election, Discussion Timer & 1-Click Lynch)
  // =========================================================================
  const canControlDay =
    !readOnly && (isNarratorView || config.playMode === 'no_host');

  const renderDayPanel = () => {
    if (state.phase === 'morning') {
      return (
        <div className="surface-card stack-md">
          <div className="player-ident">
            <Sun size={22} className="gold-icon" />
            <div>
              <h3 className="card-title">Morgen – Tag {state.dayNumber}</h3>
              <span className="muted-xs">Das Dorf erwacht</span>
            </div>
          </div>

          {state.lastMorningDeaths.length === 0 ? (
            <div className="inline-hint hint-success">
              Friedliche Nacht! Niemand ist gestorben.
            </div>
          ) : (
            <div className="stack-xs">
              {state.lastMorningDeaths.map((d) => {
                const role = d.revealedRoleId
                  ? getRoleDef(d.revealedRoleId, config.customRoles)
                  : null;
                return (
                  <div key={d.playerId} className="ww-death-banner">
                    <Skull size={18} color="#ef4444" />
                    <div>
                      <strong>{nameOf(d.playerId)}</strong> ist gestorben
                      {role ? ` – Rolle: ${role.name}` : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {canControlDay && (
            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={saving}
              onClick={() => {
                const nextPhase =
                  state.dayNumber === 1 &&
                  config.mayorElectionDay1 &&
                  !state.mayorId
                    ? 'day_mayor'
                    : 'day_discussion';
                setTimerSec(300);
                setTimerRunning(false);
                void commitState({ ...state, phase: nextPhase });
              }}
            >
              <span>
                {state.dayNumber === 1 &&
                config.mayorElectionDay1 &&
                !state.mayorId
                  ? 'Weiter zur Bürgermeister:innen-Wahl'
                  : 'Weiter zur Diskussion'}
              </span>
            </button>
          )}
        </div>
      );
    }

    if (state.phase === 'day_mayor') {
      return (
        <div className="surface-card stack-md">
          <div className="player-ident">
            <Crown size={22} className="gold-icon" />
            <div>
              <h3 className="card-title">Bürgermeister:in wählen</h3>
              <span className="muted-xs">
                Stimmt am Tisch ab und tippt die gewählte Person an (Doppelstimme).
              </span>
            </div>
          </div>

          {canControlDay ? (
            <>
              <div className="ww-target-grid">
                {state.aliveIds.map((pid, idx) => (
                  <button
                    key={pid}
                    type="button"
                    className={`ww-target-btn ${
                      pendingMayorId === pid ? 'selected' : ''
                    }`}
                    onClick={() => setPendingMayorId(pid)}
                  >
                    <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                    <StyledPlayerName playerId={pid} players={players} name={nameOf(pid)} />
                  </button>
                ))}
              </div>
              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={!pendingMayorId || saving}
                  onClick={() => {
                    if (!pendingMayorId) return;
                    const chosen = pendingMayorId;
                    setPendingMayorId(null);
                    void commitState({
                      ...state,
                      mayorId: chosen,
                      phase: 'day_discussion',
                      chronicle: [
                        ...state.chronicle,
                        {
                          id: createId(),
                          phaseLabel: `Tag ${state.dayNumber}`,
                          timestamp: Date.now(),
                          summary: `${nameOf(chosen)} wurde in das Bürgermeister:innen-Amt gewählt.`,
                        },
                      ],
                    });
                  }}
                >
                  <Crown size={15} />
                  <span>Wahl bestätigen</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() =>
                    void commitState({ ...state, phase: 'day_discussion' })
                  }
                >
                  Überspringen
                </button>
              </div>
            </>
          ) : (
            <p className="muted-sm">
              Das Dorf wählt gerade das Bürgermeister:innen-Amt…
            </p>
          )}
        </div>
      );
    }

    if (state.phase === 'day_discussion') {
      return (
        <div className="surface-card stack-md">
          <div className="section-row-head">
            <div className="player-ident">
              <Sun size={20} className="gold-icon" />
              <h3 className="card-title">Tag {state.dayNumber} – Diskussion &amp; Lynch</h3>
            </div>
            {state.mayorId && (
              <span className="tag tag-gold">
                <Crown size={11} /> {nameOf(state.mayorId)}
              </span>
            )}
          </div>

          {/* Optional Discussion Timer */}
          <div className="ww-timer-box">
            <div className="player-ident">
              <Clock size={18} />
              <strong className="mono" style={{ fontSize: '1.25rem' }}>
                {formatTimer(timerSec)}
              </strong>
            </div>
            <div className="row-actions" style={{ gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setTimerRunning((r) => !r)}
              >
                {timerRunning ? <Pause size={14} /> : <Play size={14} />}
                <span>{timerRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setTimerSec((s) => s + 60)}
              >
                +1m
              </button>
              <button
                type="button"
                className="mini-icon-btn"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(300);
                }}
                aria-label="Timer zurücksetzen"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          <div className="chip-row">
            {[180, 300, 420].map((sec) => (
              <button
                key={sec}
                type="button"
                className="pill-btn"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(sec);
                }}
              >
                {sec / 60} Min.
              </button>
            ))}
          </div>

          {canControlDay ? (
            <div className="stack-sm">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Abstimmungsergebnis (Name antippen):
              </span>
              <div className="ww-target-grid">
                {state.aliveIds.map((pid, idx) => (
                  <button
                    key={pid}
                    type="button"
                    className={`ww-target-btn ${
                      pendingLynchId === pid ? 'selected danger' : ''
                    }`}
                    onClick={() =>
                      setPendingLynchId((prev) => (prev === pid ? null : pid))
                    }
                  >
                    <PlayerAvatarDot playerId={pid} players={players} name={nameOf(pid)} color={colorOf(pid, idx)} size={22} />
                    <span>
                      {nameOf(pid)}
                      {state.mayorId === pid ? ' 👑' : ''}
                    </span>
                  </button>
                ))}
              </div>

              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  disabled={!pendingLynchId || saving}
                  onClick={() => {
                    if (!pendingLynchId) return;
                    const target = pendingLynchId;
                    setPendingLynchId(null);
                    setTimerRunning(false);
                    const { nextState, deaths, summary } = resolveDayLynch(
                      state,
                      config,
                      target,
                      nameOf
                    );
                    const scores: Record<string, number> = {};
                    for (const pid of nextState.activePlayerIds) {
                      scores[pid] = nextState.aliveIds.includes(pid) ? 1 : 0;
                    }
                    const roundRec: RoundRecord<WerwolfRoundData> = {
                      id: createId(),
                      roundNumber: match.rounds.length + 1,
                      timestamp: Date.now(),
                      scores,
                      data: {
                        phase: 'day',
                        cycleNumber: state.dayNumber,
                        deaths,
                        summary,
                      },
                    };
                    void commitState(nextState, roundRec);
                  }}
                >
                  <Skull size={15} />
                  <span>
                    {pendingLynchId
                      ? `${nameOf(pendingLynchId)} lynchen`
                      : 'Person wählen'}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() => {
                    setPendingLynchId(null);
                    setTimerRunning(false);
                    const { nextState, deaths, summary } = resolveDayLynch(
                      state,
                      config,
                      null,
                      nameOf
                    );
                    const scores: Record<string, number> = {};
                    for (const pid of nextState.activePlayerIds) {
                      scores[pid] = nextState.aliveIds.includes(pid) ? 1 : 0;
                    }
                    const roundRec: RoundRecord<WerwolfRoundData> = {
                      id: createId(),
                      roundNumber: match.rounds.length + 1,
                      timestamp: Date.now(),
                      scores,
                      data: {
                        phase: 'day',
                        cycleNumber: state.dayNumber,
                        deaths,
                        summary,
                      },
                    };
                    void commitState(nextState, roundRec);
                  }}
                >
                  Niemand
                </button>
              </div>
            </div>
          ) : (
            <p className="muted-xs" style={{ margin: 0 }}>
              Diskutiert am Tisch – die Spielleitung trägt das Abstimmungsergebnis ein.
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  // =========================================================================
  // 5. NARRATOR CONSOLE (Mit Erzähler:in)
  // =========================================================================
  if (isNarratorView) {
    return (
      <div className="page-stack">
        {/* Top Bar */}
        <div className="top-bar">
          <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
            <ArrowLeft size={20} />
          </button>
          <div className="top-bar-title">
            <strong>Werwolf · Erzähler:in</strong>
            <span className="muted-xs">
              {state.phase === 'lobby'
                ? 'Rollen verteilt – Bereit für Nacht 1'
                : state.phase === 'night'
                ? `Nacht ${state.nightNumber} · Schritt ${state.nightStepIndex + 1}/${state.nightSteps.length}`
                : `Tag ${state.dayNumber} · ${state.aliveIds.length} lebend`}
            </span>
          </div>
          <button
            type="button"
            className={`icon-btn ${hostPrivacyVeil ? 'ww-veil-active' : ''}`}
            onClick={() => setHostPrivacyVeil((v) => !v)}
            aria-label="Sichtschutz umschalten"
            title="Sichtschutz (verdeckt alle geheimen Rollen)"
          >
            {hostPrivacyVeil ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>

        {/* Privacy Veil Mode */}
        {hostPrivacyVeil ? (
          <div className="surface-card ww-veil-card stack-md">
            <Moon size={36} />
            <h3 style={{ margin: 0 }}>Sichtschutz aktiv</h3>
            <p className="muted-xs" style={{ margin: 0 }}>
              Alle geheimen Rollen sind verdeckt, damit du das Handy kurz auf den Tisch legen kannst.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setHostPrivacyVeil(false)}
            >
              <Eye size={16} />
              <span>Erzähler:innen-Ansicht wieder anzeigen</span>
            </button>
          </div>
        ) : (
          <>
            {/* Lobby Phase: Wait for phones to check roles (or Pass-the-Phone) */}
            {state.phase === 'lobby' && (
              <div className="surface-card stack-md">
                <div className="section-row-head">
                  <h3 className="card-title">Rollen wurden ausgeteilt!</h3>
                  <span className="tag tag-live">Lobby</span>
                </div>
                <p className="muted-xs" style={{ margin: 0 }}>
                  Alle Mitspielenden öffnen diese Partie auf ihrem eigenen Handy und tippen auf ihren Namen, um geheim ihre Rolle zu sehen. (Offline? Unten per „Handy rumgeben“!)
                </p>

                <div className="inline-form">
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={saving || readOnly}
                    onClick={() =>
                      void commitState(startNextNight(state, config))
                    }
                  >
                    <Moon size={16} />
                    <span>Nacht 1 starten</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setPassPhonePlayerId(activePlayerIds[0] ?? null);
                      setPassPhoneRevealed(false);
                    }}
                  >
                    Handy rumgeben
                  </button>
                </div>
              </div>
            )}

            {/* Offline Pass-the-Phone Modal */}
            {passPhonePlayerId && (
              <div className="surface-card ww-pass-phone-card stack-md">
                <div className="section-row-head">
                  <strong>
                    Handy geben an: {nameOf(passPhonePlayerId)}
                  </strong>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => setPassPhonePlayerId(null)}
                  >
                    Schließen
                  </button>
                </div>

                {!passPhoneRevealed ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-full"
                    onClick={() => setPassPhoneRevealed(true)}
                  >
                    <Eye size={16} />
                    <span>Geheime Rolle aufdecken</span>
                  </button>
                ) : (() => {
                  const r = getRoleDef(
                    state.roles[passPhonePlayerId],
                    config.customRoles
                  );
                  const idx = activePlayerIds.indexOf(passPhonePlayerId);
                  const nextPid = activePlayerIds[idx + 1] ?? null;
                  return (
                    <div className="stack-sm">
                      <div className="ww-secret-card revealed">
                        <span
                          className={`ww-faction-pill ${getFactionBadgeClass(
                            r.faction
                          )}`}
                        >
                          {getFactionLabel(r.faction)}
                        </span>
                        <h2 style={{ margin: '6px 0 4px' }}>{r.name}</h2>
                        <p className="muted-xs" style={{ margin: 0 }}>
                          {r.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-full"
                        onClick={() => {
                          setPassPhoneRevealed(false);
                          setPassPhonePlayerId(nextPid);
                        }}
                      >
                        <EyeOff size={15} />
                        <span>
                          {nextPid
                            ? `Verdecken & weiter an ${nameOf(nextPid)}`
                            : 'Verdecken & fertig'}
                        </span>
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Guided Night Checklist for Narrator */}
            {state.phase === 'night' && currentNightStep && (
              <div className="surface-card ww-night-card stack-md">
                <div className="section-row-head">
                  <div className="player-ident">
                    <Moon size={20} color="#818cf8" />
                    <div>
                      <h3 className="card-title" style={{ margin: 0 }}>
                        Nacht {state.nightNumber}: {currentNightStep.title}
                      </h3>
                      <span className="muted-xs">
                        Schritt {state.nightStepIndex + 1} von {state.nightSteps.length}
                      </span>
                    </div>
                  </div>
                  {currentNightStep.isDecoy && (
                    <span className="tag tag-gold">Tot (Tarn-Aufruf)</span>
                  )}
                </div>

                <p className="muted-xs" style={{ margin: 0 }}>
                  {currentNightStep.subtitle}
                </p>

                {currentNightStep.isDecoy ? (
                  <div className="stack-sm">
                    <div className="ww-info-box">
                      Diese Rolle ist bereits ausgeschieden – ruf sie kurz zum Tarnen auf, warte 5–8 Sekunden und geh dann weiter!
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-full"
                      disabled={saving}
                      onClick={() =>
                        void advanceNightStep(state, state.currentNight)
                      }
                    >
                      <span>Weiter zum nächsten Schritt</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="ww-info-box">
                      <strong>Wacht jetzt auf:</strong>{' '}
                      {currentNightStep.actorIds
                        .map((pid) => nameOf(pid))
                        .join(', ')}
                    </div>
                    {renderNightActionControls(currentNightStep, 'narrator')}
                  </>
                )}
              </div>
            )}

            {/* Reactions & Day Phases */}
            {renderReactionPanel()}
            {renderDayPanel()}

            {/* Live Narrator Status Board (All Roles, Potions, Shield, Lovers, Goethe, Blinzelmädchen) */}
            <div className="surface-card stack-sm">
              <div className="section-row-head">
                <h3 className="card-title">
                  Spielleitungs-Übersicht ({state.aliveIds.length}/{activePlayerIds.length} lebend)
                </h3>
                <button
                  type="button"
                  className="text-btn"
                  onClick={handleResetIdentity}
                >
                  Ansicht wechseln
                </button>
              </div>

              {/* Quick Status Pills for Narrator */}
              <div className="chip-row">
                <span className="tag">
                  Heiltrank: {state.hexeHealUsed ? 'Verbraucht' : 'Bereit'}
                </span>
                <span className="tag">
                  Gifttrank: {state.hexePoisonUsed ? 'Verbraucht' : 'Bereit'}
                </span>
                {activePlayerIds.some((pid) => state.roles[pid] === 'baum') && (
                  <span className="tag">
                    Baum-Schild: {state.baumShieldUsed ? 'Verbraucht' : 'Aktiv'}
                  </span>
                )}
                {state.lovers && (
                  <span className="tag">
                    ❤️ {nameOf(state.lovers[0])} &amp; {nameOf(state.lovers[1])}
                  </span>
                )}
              </div>

              <div className="stack-xs">
                {activePlayerIds.map((pid, idx) => {
                  const role = getRoleDef(state.roles[pid], config.customRoles);
                  const alive = state.aliveIds.includes(pid);
                  const infected = state.infectedIds.includes(pid);
                  const enchanted = state.enchantedIds.includes(pid);
                  const isBlinzel = state.roles[pid] === 'blinzelmaedchen';
                  return (
                    <div
                      key={pid}
                      className={`ww-player-status-row ${alive ? '' : 'dead'}`}
                    >
                      <div className="player-ident">
                        <PlayerAvatarDot
                          playerId={pid}
                          players={players}
                          name={nameOf(pid)}
                          color={colorOf(pid, idx)}
                          size={26}
                        />
                        <div>
                          <div className="ww-role-title-line">
                            <StyledPlayerName
                              playerId={pid}
                              players={players}
                              name={nameOf(pid)}
                              as="strong"
                            />
                            {state.mayorId === pid && <Crown size={13} className="gold-icon" />}
                            {state.lovers?.includes(pid) && <Heart size={12} color="#ec4899" />}
                            {isBlinzel && alive && <span title="Blinzelmädchen (darf nur bei Wölfen blinzeln)">👀</span>}
                            {enchanted && <span title="Von Goethe verzaubert (Reime!)">✍️</span>}
                          </div>
                          <span className="muted-xs">
                            {alive ? 'Lebt' : 'Tot'}
                            {infected ? ' · Infiziert' : ''}
                            {enchanted ? ' · Reimzwang' : ''}
                            {state.lastBettmatratzeHostId &&
                            state.roles[pid] === 'bettmatratze'
                              ? ` · Zuletzt bei ${nameOf(state.lastBettmatratzeHostId)}`
                              : ''}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`ww-faction-pill ${getFactionBadgeClass(
                          infected ? 'werwolf' : role.faction
                        )}`}
                      >
                        {role.shortName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // =========================================================================
  // 6. PLAYER PHONE VIEW (Works for BOTH Mit-Host Players AND Ohne-Host Mode!)
  // =========================================================================
  const myRole = myPlayerId
    ? getRoleDef(state.roles[myPlayerId], config.customRoles)
    : getRoleDef('dorfbewohner', config.customRoles);
  const amIAlive = myPlayerId ? state.aliveIds.includes(myPlayerId) : false;
  const amIInfected = myPlayerId ? state.infectedIds.includes(myPlayerId) : false;
  const amIEnchanted = myPlayerId ? state.enchantedIds.includes(myPlayerId) : false;
  const myLoverPartnerId =
    myPlayerId && state.lovers?.includes(myPlayerId)
      ? state.lovers.find((id) => id !== myPlayerId) ?? null
      : null;
  const amIMayor = myPlayerId !== null && state.mayorId === myPlayerId;
  const amIBlinzel = myPlayerId !== null && state.roles[myPlayerId] === 'blinzelmaedchen';

  const isMyNightTurn =
    config.playMode === 'no_host' &&
    state.phase === 'night' &&
    Boolean(currentNightStep) &&
    !currentNightStep?.isDecoy &&
    Boolean(myPlayerId && currentNightStep?.actorIds.includes(myPlayerId));

  return (
    <div className="page-stack">
      {/* Top Bar */}
      <div className="top-bar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>
        <div className="top-bar-title">
          <strong>Werwolf · {myPlayerId ? nameOf(myPlayerId) : 'Spieler:in'}</strong>
          <span className="muted-xs">
            {state.phase === 'lobby'
              ? 'Bereit für Nacht 1'
              : state.phase === 'night'
              ? `Nacht ${state.nightNumber}`
              : `Tag ${state.dayNumber}`}
            {' · '}
            {amIAlive ? 'Lebendig' : 'Ausgeschieden'}
          </span>
        </div>

        <div className="row-actions" style={{ gap: 6 }}>
          {isVibrationSupported() && (
            <button
              type="button"
              className={`icon-btn ${vibrationEnabled ? 'ww-speech-on' : ''}`}
              onClick={() => {
                const next = !vibrationEnabled;
                setVibrationEnabled(next);
                saveWerwolfVibrationEnabled(next);
                if (next) triggerWerwolfVibration('wake_turn', true);
              }}
              aria-label={
                vibrationEnabled ? 'Vibration ausschalten' : 'Vibration einschalten'
              }
              title={
                vibrationEnabled
                  ? 'Handy-Vibration AN (Aufwachen, Amor, Goethe…)'
                  : 'Handy-Vibration AUS'
              }
            >
              {vibrationEnabled ? <Bell size={18} /> : <BellOff size={18} />}
            </button>
          )}
          {config.playMode === 'no_host' &&
          config.wakeMode === 'speech' &&
          isSpeechSupported() ? (
            <button
              type="button"
              className={`icon-btn ${speechEnabled ? 'ww-speech-on' : ''}`}
              onClick={() => {
                const next = !speechEnabled;
                setSpeechEnabled(next);
                if (!next) stopWerwolfSpeech();
                else speakWerwolfLine('Sprachausgabe auf diesem Handy aktiviert.');
              }}
              aria-label="Sprachausgabe umschalten"
              title={
                speechEnabled
                  ? 'Tisch-Sprachausgabe AN'
                  : 'Tisch-Sprachausgabe einschalten'
              }
            >
              {speechEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
          ) : (
            <button
              type="button"
              className="icon-btn"
              onClick={handleResetIdentity}
              aria-label="Spieler:in wechseln"
              title="Name / Ansicht wechseln"
            >
              <UserCheck size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Permanent Goethe Rhyme Banner (NEVER disappears once enchanted!) */}
      {amIEnchanted && (
        <div className="ww-rhyme-banner">
          <Sparkles size={18} />
          <div>
            <strong>Von Goethe verzaubert!</strong>
            <span className="block" style={{ fontSize: '0.8rem' }}>
              Du musst ab sofort <strong>für den Rest des Spiels in Reimen sprechen</strong>!
            </span>
          </div>
        </div>
      )}

      {/* Secret Role Card (Tap to Reveal / Hide — anti-peeking protection!) */}
      <button
        type="button"
        className={`surface-card ww-secret-card ${roleRevealed ? 'revealed' : 'hidden'}`}
        onClick={() => setRoleRevealed((r) => !r)}
      >
        {!roleRevealed ? (
          <div className="ww-secret-locked">
            <Eye size={24} />
            <strong>Deine geheime Rolle anzeigen</strong>
            <span className="muted-xs">
              Antippen zum Aufdecken · nochmal tippen zum Verstecken
            </span>
          </div>
        ) : (
          <div className="stack-xs" style={{ textAlign: 'left', width: '100%' }}>
            <div className="section-row-head">
              <span
                className={`ww-faction-pill ${getFactionBadgeClass(
                  amIInfected ? 'werwolf' : myRole.faction
                )}`}
              >
                {getFactionLabel(amIInfected ? 'werwolf' : myRole.faction)}
              </span>
              <span className="muted-xs">
                <EyeOff size={13} style={{ verticalAlign: '-2px' }} /> Verdecken
              </span>
            </div>

            <h2 style={{ margin: '2px 0' }}>{myRole.name}</h2>
            <p className="muted-xs" style={{ margin: 0 }}>
              {myRole.description}
            </p>

            {amIInfected && (
              <div className="inline-hint hint-warn" style={{ marginTop: 4 }}>
                🐺 <strong>Du wurdest vom Urwolf infiziert!</strong> Du gehörst ab jetzt heimlich zum Werwolf-Rudel und wachst nachts mit den Wölfen auf.
              </div>
            )}

            {myLoverPartnerId && (
              <div className="ww-lover-pill">
                <Heart size={14} color="#ec4899" />
                <span>
                  Verliebt mit <strong>{nameOf(myLoverPartnerId)}</strong>
                </span>
              </div>
            )}

            {amIMayor && (
              <div className="ww-lover-pill">
                <Crown size={14} className="gold-icon" />
                <span>Du bist Bürgermeister:in (Doppelstimme)</span>
              </div>
            )}

            {amIBlinzel && (
              <div className="muted-xs" style={{ marginTop: 2 }}>
                👀 Merke: Du darfst ausschließlich während der Werwolf-Phase blinzeln!
              </div>
            )}
          </div>
        )}
      </button>

      {/* Lobby Start Button in No-Host Mode */}
      {state.phase === 'lobby' && (
        <div className="surface-card stack-sm">
          <h3 className="card-title">Alle bereit?</h3>
          <p className="muted-xs" style={{ margin: 0 }}>
            {config.playMode === 'no_host'
              ? config.wakeMode === 'speech'
                ? 'Schaut euch kurz eure geheime Rolle an, legt ein Handy mit eingeschaltetem Ton auf den Tisch und startet Nacht 1!'
                : 'Schaut euch alle eure geheime Rolle an und startet dann gemeinsam Nacht 1!'
              : `Schau dir deine geheime Rolle an – ${narratorName} startet gleich Nacht 1.`}
          </p>
          {config.playMode === 'no_host' && !readOnly && (
            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={saving}
              onClick={() => void commitState(startNextNight(state, config))}
            >
              <Moon size={16} />
              <span>Nacht 1 starten</span>
            </button>
          )}
        </div>
      )}

      {/* NIGHT PHASE ON PLAYER PHONE */}
      {state.phase === 'night' && (
        <>
          {config.playMode === 'no_host' && currentNightStep ? (
            isMyNightTurn ? (
              <div className="surface-card ww-night-card ww-active-turn stack-md">
                <div className="section-row-head">
                  <div className="player-ident">
                    <Moon size={20} color="#818cf8" />
                    <div>
                      <h3 className="card-title" style={{ margin: 0 }}>
                        Du bist dran: {currentNightStep.title}
                      </h3>
                      <span className="muted-xs">
                        {currentNightStep.subtitle}
                      </span>
                    </div>
                  </div>
                  <span className="tag tag-live">Aktiv</span>
                </div>

                {renderNightActionControls(currentNightStep, 'player')}
              </div>
            ) : (
              <div className="surface-card ww-night-card stack-md">
                <div className="section-row-head">
                  <div className="player-ident">
                    <Moon size={20} color="#818cf8" />
                    <strong>Nacht {state.nightNumber} läuft…</strong>
                  </div>
                  {currentNightStep.isDecoy && decoySecondsLeft > 0 && isHostDevice && (
                    <span className="muted-xs mono">
                      Tarn-Pause {decoySecondsLeft}s
                    </span>
                  )}
                </div>

                {/* Silent-mode Blinzelmädchen optional peek ONLY during Wolf step! */}
                {config.wakeMode === 'silent' &&
                  amIAlive &&
                  amIBlinzel &&
                  currentNightStep.blinzelAllowed && (
                    <div className="ww-blinzel-box stack-xs">
                      <strong>👀 Werwölfe sind gerade wach!</strong>
                      {blinzelFlashWolfId ? (
                        <div className="inline-hint hint-warn">
                          Du erspähst im Dunkeln: <strong>{nameOf(blinzelFlashWolfId)}</strong> ist ein Werwolf!
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            const wolves = currentNightStep.actorIds;
                            if (wolves.length === 0) return;
                            const seen =
                              wolves[Math.floor(Math.random() * wolves.length)];
                            setBlinzelFlashWolfId(seen);
                            window.setTimeout(
                              () => setBlinzelFlashWolfId(null),
                              3200
                            );
                          }}
                        >
                          <Eye size={14} />
                          <span>Kurz blinzeln (3 Sek. erspähen)</span>
                        </button>
                      )}
                    </div>
                  )}

                {/* Interactive Moon Decoy Screen in Silent Mode vs Eyes-Closed hint in Speech Mode */}
                {config.wakeMode === 'silent' ? (
                  <button
                    type="button"
                    className="ww-moon-decoy-btn"
                    onClick={() => setMoonTaps((t) => t + 1)}
                  >
                    <Moon size={38} color="#93c5fd" />
                    <strong>Tarn-Modus aktiv</strong>
                    <span className="muted-xs">
                      Tippe ab und zu auf den Mond, damit niemand am Tippen merkt, wer gerade wirklich aktiv ist.
                    </span>
                    {moonTaps > 0 && (
                      <span className="tag">Mond-Impulse: {moonTaps}</span>
                    )}
                  </button>
                ) : (
                  <div className="ww-moon-decoy-btn" style={{ cursor: 'default' }}>
                    <Moon size={36} color="#93c5fd" />
                    <strong>Augen zu!</strong>
                    <span className="muted-xs">
                      Lausche der Stimme vom Tisch-Handy – dein Bildschirm meldet sich automatisch, sobald deine Rolle aufgerufen wird.
                    </span>
                  </div>
                )}

                {/* Safety manual skip on host device in case a player's phone is AFK */}
                {isHostDevice && !readOnly && (
                  <button
                    type="button"
                    className="text-btn"
                    style={{ alignSelf: 'center' }}
                    disabled={saving}
                    onClick={() =>
                      void advanceNightStep(state, state.currentNight)
                    }
                  >
                    Notfall-Weiter (falls jemand gerade nicht reagiert) →
                  </button>
                )}
              </div>
            )
          ) : (
            <div className="surface-card ww-night-card stack-sm" style={{ textAlign: 'center' }}>
              <Moon size={34} color="#818cf8" style={{ margin: '0 auto' }} />
              <h3 className="card-title">Nacht {state.nightNumber}</h3>
              <p className="muted-xs" style={{ margin: 0 }}>
                Augen schließen! {narratorName} führt durch die Nacht.
              </p>
            </div>
          )}
        </>
      )}

      {/* Reactions & Day Phases */}
      {renderReactionPanel()}
      {renderDayPanel()}

      {/* Public Village Status List (Spoiler-free!) */}
      <div className="surface-card stack-sm">
        <div className="section-row-head">
          <h3 className="card-title">
            Das Dorf ({state.aliveIds.length} lebend · {state.deadIds.length} tot)
          </h3>
          <button
            type="button"
            className="text-btn"
            onClick={handleResetIdentity}
          >
            Name wechseln
          </button>
        </div>

        <div className="stack-xs">
          {activePlayerIds.map((pid, idx) => {
            const alive = state.aliveIds.includes(pid);
            const revealedRole =
              !alive && config.revealRoleOnDeath
                ? getRoleDef(state.roles[pid], config.customRoles)
                : null;
            return (
              <div
                key={pid}
                className={`ww-player-status-row ${alive ? '' : 'dead'}`}
              >
                <div className="player-ident">
                  <PlayerAvatarDot
                    playerId={pid}
                    players={players}
                    name={nameOf(pid)}
                    color={colorOf(pid, idx)}
                    size={26}
                  />
                  <div>
                    <div className="ww-role-title-line">
                      <StyledPlayerName
                        playerId={pid}
                        players={players}
                        name={nameOf(pid)}
                        as="strong"
                      />
                      {pid === myPlayerId && (
                        <span className="muted-xs">(Du)</span>
                      )}
                      {state.mayorId === pid && (
                        <Crown size={13} className="gold-icon" />
                      )}
                    </div>
                    <span className="muted-xs">
                      {alive
                        ? 'Lebendig'
                        : revealedRole
                        ? `Tot · ${revealedRole.name}`
                        : 'Tot'}
                    </span>
                  </div>
                </div>
                {alive ? (
                  <span className="tag tag-live">Lebt</span>
                ) : (
                  <Skull size={15} className="muted-icon" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
