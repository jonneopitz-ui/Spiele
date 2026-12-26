import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Lock,
  Play,
  UserPlus,
  X,
} from 'lucide-react';
import { getPlayerCozyAvatarId } from '../core/cozyAvatars';
import { isIllustratedDesignStyle, type DesignStyle } from '../core/cozyTheme';
import { createId, pickNextColor } from '../core/db';
import { enrichNewPlayerFromVault } from '../core/playerVault';
import { getGameModule } from '../core/registry';
import type { Match, Player } from '../core/types';
import { getPlayerActiveFrame, getPlayerColorSwatch, getPlayerEffectiveColor } from '../core/tofuShop';
import { CozyAvatar } from './CozyAvatar';
import { StyledPlayerName } from './StyledPlayerName';
import { GameIcon } from './GameIcon';

interface NewMatchViewProps {
  gameId: string;
  initialConfig?: unknown;
  initialPlayerIds?: string[];
  players: Player[];
  onAddPlayer: (player: Player) => Promise<void>;
  onCreateMatch: (match: Match) => Promise<void>;
  onCancel: () => void;
  designStyle?: DesignStyle;
  resolvedTheme?: 'dark' | 'light';
  isCloudWorkspace?: boolean;
  hostUid?: string | null;
  hostName?: string;
}

export const NewMatchView: React.FC<NewMatchViewProps> = ({
  gameId,
  initialConfig,
  initialPlayerIds,
  players,
  onAddPlayer,
  onCreateMatch,
  onCancel,
  designStyle = 'minimal',
  resolvedTheme = 'dark',
  isCloudWorkspace = false,
  hostUid = null,
  hostName = '',
}) => {
  const mod = getGameModule(gameId);
  const [config, setConfig] = useState<unknown>(() =>
    initialConfig ? structuredClone(initialConfig) : mod?.defaultConfig()
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialPlayerIds ? [...initialPlayerIds] : []
  );
  const [newName, setNewName] = useState('');
  const [writeProtected, setWriteProtected] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isCozy = isIllustratedDesignStyle(designStyle);

  if (!mod) {
    return (
      <div className="page-stack">
        <p>Spielmodul nicht gefunden.</p>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Zurück
        </button>
      </div>
    );
  }

  const SetupForm = mod.SetupForm;

  const togglePlayer = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const movePlayer = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleQuickAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const existing = players.find(
      (p) => p.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      if (!selectedIds.includes(existing.id)) {
        setSelectedIds((prev) => [...prev, existing.id]);
      }
      setNewName('');
      return;
    }
    const created: Player = enrichNewPlayerFromVault({
      id: createId(),
      name: trimmed,
      color: pickNextColor(players),
      createdAt: Date.now(),
    });
    await onAddPlayer(created);
    setSelectedIds((prev) => [...prev, created.id]);
    setNewName('');
  };

  const canStart =
    selectedIds.length >= mod.minPlayers && selectedIds.length <= mod.maxPlayers;

  const handleStart = async () => {
    if (!canStart || submitting) return;
    setSubmitting(true);
    try {
      const snapshot: Record<string, string> = {};
      for (const pid of selectedIds) {
        const p = players.find((x) => x.id === pid);
        snapshot[pid] = p?.name ?? 'Spieler:in';
      }
      const now = Date.now();
      const match: Match = {
        id: createId(),
        gameId: mod.id,
        status: 'active',
        createdAt: now,
        updatedAt: now,
        playerIds: selectedIds,
        playerNamesSnapshot: snapshot,
        config,
        rounds: [],
        winnerIds: [],
        ...(isCloudWorkspace && hostUid
          ? {
              hostUid,
              hostName: hostName || 'Host',
              writeProtected,
            }
          : {}),
      };
      await onCreateMatch(match);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="top-bar">
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>
        <div className="top-bar-title">
          <div className="top-bar-title-row">
            <GameIcon
              gameId={mod.id}
              gameName={mod.name}
              designStyle={designStyle}
              resolvedTheme={resolvedTheme}
              size={24}
            />
            <strong>Neue Partie: {mod.name}</strong>
          </div>
          <span className="muted-xs">Regeln &amp; Spieler:innen festlegen</span>
        </div>
        <div style={{ width: 40 }} />
      </div>

      {/* Game-specific setup options */}
      <div className="surface-card">
        <SetupForm
          config={config}
          onChange={setConfig}
          players={players}
          selectedPlayerIds={selectedIds}
        />
      </div>

      {/* Player Selection */}
      <div className="surface-card stack-md">
        <div className="section-row-head">
          <h3 className="card-title">
            Spieler:innen auswählen ({selectedIds.length})
          </h3>
          <span className="muted-xs">Min. {mod.minPlayers}</span>
        </div>

        {/* Quick-add new player */}
        <form className="inline-form" onSubmit={handleQuickAddPlayer}>
          <input
            type="text"
            className="input-field"
            placeholder="Neuer Name (auch Gäste)…"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={28}
          />
          <button
            type="submit"
            className="btn btn-secondary"
            disabled={!newName.trim()}
          >
            <UserPlus size={18} />
            <span>Dazu</span>
          </button>
        </form>

        {/* Saved player pool chips */}
        {players.length > 0 ? (
          <div className="chip-row">
            {players.map((p) => {
              const selected = selectedIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`player-chip ${selected ? 'selected' : ''} ${
                    isCozy ? 'cozy-avatar-chip' : ''
                  }`}
                  onClick={() => togglePlayer(p.id)}
                >
                  {isCozy ? (
                    <CozyAvatar
                      avatarId={getPlayerCozyAvatarId(p)}
                      frameId={getPlayerActiveFrame(p)}
                      fallbackName={p.name}
                      fallbackColor={getPlayerEffectiveColor(p, p.color, resolvedTheme)}
                      resolvedTheme={resolvedTheme}
                      size={24}
                    />
                  ) : (
                    <span className="dot" style={{ background: getPlayerColorSwatch(p, p.color, resolvedTheme) }} />
                  )}
                  <StyledPlayerName player={p} name={p.name} />
                  {selected && <Check size={14} />}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="muted-xs">
            Noch keine Spieler:innen gespeichert – füge oben einfach die ersten Namen hinzu.
          </p>
        )}

        {/* Turn order list */}
        {selectedIds.length > 0 && (
          <div className="stack-xs">
            <span className="field-label">Reihenfolge am Tisch</span>
            <div className="order-list">
              {selectedIds.map((pid, idx) => {
                const p = players.find((x) => x.id === pid);
                const pName = p?.name ?? 'Spieler:in';
                return (
                  <div key={pid} className="order-row">
                    <div className="player-ident">
                      <span className="muted-xs mono">{idx + 1}.</span>
                      {isCozy ? (
                        <CozyAvatar
                          avatarId={getPlayerCozyAvatarId(p)}
                          frameId={getPlayerActiveFrame(p)}
                          fallbackName={pName}
                          fallbackColor={getPlayerEffectiveColor(p, p?.color ?? '#0ea5e9', resolvedTheme)}
                          resolvedTheme={resolvedTheme}
                          size={26}
                        />
                      ) : (
                        <span
                          className="dot"
                          style={{ background: getPlayerColorSwatch(p, p?.color ?? '#0ea5e9', resolvedTheme) }}
                        />
                      )}
                      <StyledPlayerName player={p} name={pName} as="strong" />
                    </div>
                    <div className="order-actions">
                      <button
                        type="button"
                        className="mini-icon-btn"
                        disabled={idx === 0}
                        onClick={() => movePlayer(idx, -1)}
                        aria-label="Nach oben"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        className="mini-icon-btn"
                        disabled={idx === selectedIds.length - 1}
                        onClick={() => movePlayer(idx, 1)}
                        aria-label="Nach unten"
                      >
                        <ArrowDown size={15} />
                      </button>
                      <button
                        type="button"
                        className="mini-icon-btn danger"
                        onClick={() => togglePlayer(pid)}
                        aria-label="Entfernen"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {isCloudWorkspace && (
        <div className="surface-card">
          <div className="theme-toggle-row" style={{ border: 'none', background: 'transparent', padding: 0 }}>
            <div className="player-ident">
              <Lock size={16} />
              <div>
                <div className="theme-preset-title">Schreibschutz (Spiel-Host)</div>
                <div className="theme-preset-sub">
                  Nur du kannst Punkte eintragen – alle anderen sehen live zu (jederzeit umschaltbar)
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={writeProtected}
              aria-label="Schreibschutz direkt aktivieren"
              className={`theme-switch-btn ${writeProtected ? 'on' : ''}`}
              onClick={() => setWriteProtected((v) => !v)}
            >
              <span className="theme-switch-thumb" />
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className="btn btn-primary btn-full btn-lg"
        disabled={!canStart || submitting}
        onClick={handleStart}
      >
        <Play size={20} />
        <span>
          {canStart
            ? 'Partie starten'
            : `Mindestens ${mod.minPlayers} Spieler:innen wählen`}
        </span>
      </button>
    </div>
  );
};
