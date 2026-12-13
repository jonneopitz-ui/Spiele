import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Shuffle,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  COZY_AVATARS,
  COZY_AVATAR_CATEGORIES,
  COZY_AVATAR_MAP,
  getPlayerCozyAvatarId,
  pickRandomCozyAvatarId,
  withPlayerCozyAvatar,
  type CozyAvatarCategory,
  type CozyAvatarId,
} from '../core/cozyAvatars';
import type { DesignStyle } from '../core/cozyTheme';
import { PLAYER_COLORS, createId, pickNextColor } from '../core/db';
import type { Match, Player } from '../core/types';
import { CozyAvatar } from './CozyAvatar';

interface PlayersViewProps {
  players: Player[];
  matches: Match[];
  onSavePlayer: (player: Player) => Promise<void>;
  onDeletePlayer: (id: string) => Promise<void>;
  designStyle?: DesignStyle;
  resolvedTheme?: 'dark' | 'light';
}

export const PlayersView: React.FC<PlayersViewProps> = ({
  players,
  matches,
  onSavePlayer,
  onDeletePlayer,
  designStyle = 'minimal',
  resolvedTheme = 'dark',
}) => {
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(PLAYER_COLORS[0]);
  const [editAvatar, setEditAvatar] = useState<CozyAvatarId | undefined>(
    undefined
  );

  // Quick inline avatar picker state (Cozy mode only)
  const [avatarPickerId, setAvatarPickerId] = useState<string | null>(null);
  const [avatarCategory, setAvatarCategory] =
    useState<CozyAvatarCategory>('all');
  const [savingAvatar, setSavingAvatar] = useState(false);

  const isCozy = designStyle === 'cozy';

  const visibleAvatars =
    avatarCategory === 'all'
      ? COZY_AVATARS
      : COZY_AVATARS.filter((a) => a.category === avatarCategory);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const player: Player = {
      id: createId(),
      name: trimmed,
      color: pickNextColor(players),
      createdAt: Date.now(),
    };
    await onSavePlayer(player);
    setName('');
  };

  const startEdit = (p: Player) => {
    setAvatarPickerId(null);
    setEditingId(p.id);
    setEditName(p.name);
    setEditColor(p.color);
    setEditAvatar(getPlayerCozyAvatarId(p));
    setAvatarCategory('all');
  };

  const saveEdit = async (p: Player) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    const updatedBase: Player = { ...p, name: trimmed, color: editColor };
    const updated = withPlayerCozyAvatar(
      updatedBase,
      isCozy ? editAvatar : getPlayerCozyAvatarId(p)
    );
    await onSavePlayer(updated);
    setEditingId(null);
  };

  const handleQuickAssignAvatar = async (
    p: Player,
    avatarId: CozyAvatarId | undefined
  ) => {
    if (savingAvatar) return;
    setSavingAvatar(true);
    try {
      await onSavePlayer(withPlayerCozyAvatar(p, avatarId));
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleDelete = async (p: Player) => {
    if (
      !window.confirm(
        `„${p.name}“ aus dem Spieler:innen-Pool entfernen? (Vergangene Partien behalten den Namen als Snapshot.)`
      )
    ) {
      return;
    }
    if (avatarPickerId === p.id) setAvatarPickerId(null);
    if (editingId === p.id) setEditingId(null);
    await onDeletePlayer(p.id);
  };

  const renderAvatarPickerGrid = (
    currentAvatar: CozyAvatarId | undefined,
    onSelect: (avId: CozyAvatarId | undefined) => void,
    disabled = false
  ) => (
    <div className="stack-sm">
      <div className="cozy-avatar-cat-row">
        {COZY_AVATAR_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`cozy-avatar-cat-pill ${
              avatarCategory === cat.id ? 'active' : ''
            }`}
            onClick={() => setAvatarCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="inline-form">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ flex: 1 }}
          disabled={disabled}
          onClick={() => onSelect(pickRandomCozyAvatarId(currentAvatar))}
        >
          <Shuffle size={15} />
          <span>Zufälliges Bild</span>
        </button>

        {currentAvatar && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={disabled}
            onClick={() => onSelect(undefined)}
          >
            <span>Initialen</span>
          </button>
        )}
      </div>

      <div className="cozy-avatar-grid">
        {visibleAvatars.map((av) => {
          const isSelected = currentAvatar === av.id;
          return (
            <button
              key={av.id}
              type="button"
              disabled={disabled}
              className={`cozy-avatar-tile ${isSelected ? 'active' : ''}`}
              onClick={() => onSelect(av.id)}
            >
              <span className="cozy-avatar-tile-pic">
                <CozyAvatar
                  avatarId={av.id}
                  resolvedTheme={resolvedTheme}
                  size={44}
                />
                {isSelected && (
                  <span className="cozy-avatar-check" aria-hidden="true">
                    <Check size={11} />
                  </span>
                )}
              </span>
              <span className="cozy-avatar-tile-label">{av.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="page-stack">
      <h1 className="page-title">Spieler:innen-Pool</h1>

      <form className="surface-card inline-form" onSubmit={handleAdd}>
        <input
          type="text"
          className="input-field"
          placeholder="Neue:n Spieler:in anlegen…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={28}
        />
        <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
          <UserPlus size={18} />
          <span>Neu</span>
        </button>
      </form>

      {isCozy && players.length > 0 && (
        <div className="cozy-pool-tip">
          <Sparkles size={15} />
          <span>
            Tippe auf ein Profilbild, um aus 24 Cozy-Bildchen (Fliegenpilz, Mango, Kiwi, Birne, Stein, Otter &amp; mehr) zu wählen.
          </span>
        </div>
      )}

      {players.length === 0 ? (
        <div className="empty-box">
          Noch keine Spieler:innen im Pool. Lege oben Namen an, die ihr häufiger zusammen spielt.
        </div>
      ) : (
        <div className="stack-xs">
          {players.map((p) => {
            const count = matches.filter((m) => m.playerIds.includes(p.id)).length;
            const wins = matches.filter(
              (m) => m.status === 'finished' && m.winnerIds.includes(p.id)
            ).length;
            const currentAvatarId = getPlayerCozyAvatarId(p);
            const currentAvatarDef = currentAvatarId
              ? COZY_AVATAR_MAP.get(currentAvatarId)
              : undefined;

            if (editingId === p.id) {
              return (
                <div key={p.id} className="surface-card stack-sm">
                  <div className="inline-form">
                    {isCozy && (
                      <CozyAvatar
                        avatarId={editAvatar}
                        fallbackName={editName || p.name}
                        fallbackColor={editColor}
                        resolvedTheme={resolvedTheme}
                        size={38}
                      />
                    )}
                    <input
                      type="text"
                      className="input-field"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={28}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => saveEdit(p)}
                      aria-label="Speichern"
                    >
                      <Check size={18} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setEditingId(null)}
                      aria-label="Abbrechen"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="color-picker-row">
                    {PLAYER_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`color-swatch ${editColor === c ? 'selected' : ''}`}
                        style={{ backgroundColor: c }}
                        onClick={() => setEditColor(c)}
                        aria-label={`Farbe ${c}`}
                      />
                    ))}
                  </div>

                  {isCozy && (
                    <div className="cozy-avatar-picker-panel stack-sm">
                      <span className="field-label">Cozy-Profilbild</span>
                      {renderAvatarPickerGrid(editAvatar, (avId) =>
                        setEditAvatar(avId)
                      )}
                    </div>
                  )}
                </div>
              );
            }

            const isPickerOpen = isCozy && avatarPickerId === p.id;

            return (
              <div key={p.id} className="stack-xs">
                <div className="player-list-card">
                  <div className="player-ident">
                    {isCozy ? (
                      <button
                        type="button"
                        className={`cozy-avatar-trigger ${
                          isPickerOpen ? 'open' : ''
                        }`}
                        onClick={() => {
                          setEditingId(null);
                          setAvatarCategory('all');
                          setAvatarPickerId((prev) =>
                            prev === p.id ? null : p.id
                          );
                        }}
                        aria-label={`Cozy-Profilbild für ${p.name} wählen`}
                        title={
                          currentAvatarDef
                            ? `${currentAvatarDef.label} – tippen zum Ändern`
                            : 'Tippen, um ein Cozy-Profilbild zu wählen'
                        }
                      >
                        <CozyAvatar
                          avatarId={currentAvatarId}
                          fallbackName={p.name}
                          fallbackColor={p.color}
                          resolvedTheme={resolvedTheme}
                          size={44}
                        />
                        <span
                          className="cozy-avatar-edit-badge"
                          aria-hidden="true"
                        >
                          <Sparkles size={10} />
                        </span>
                      </button>
                    ) : (
                      <span
                        className="avatar-dot"
                        style={{ backgroundColor: p.color }}
                      >
                        {p.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <strong>{p.name}</strong>
                      <span className="muted-xs block">
                        {count} {count === 1 ? 'Partie' : 'Partien'} · {wins}{' '}
                        {wins === 1 ? 'Sieg' : 'Siege'}
                        {isCozy && currentAvatarDef
                          ? ` · ${currentAvatarDef.label}`
                          : ''}
                      </span>
                    </div>
                  </div>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={() => startEdit(p)}
                      aria-label="Bearbeiten"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button
                      type="button"
                      className="mini-icon-btn danger"
                      onClick={() => handleDelete(p)}
                      aria-label="Löschen"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {isPickerOpen && (
                  <div className="surface-card cozy-avatar-picker-panel stack-sm">
                    <div className="section-row-head">
                      <div className="player-ident">
                        <CozyAvatar
                          avatarId={currentAvatarId}
                          fallbackName={p.name}
                          fallbackColor={p.color}
                          resolvedTheme={resolvedTheme}
                          size={28}
                        />
                        <strong>Profilbild für {p.name}</strong>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setAvatarPickerId(null)}
                        aria-label="Auswahl schließen"
                        title="Schließen"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {renderAvatarPickerGrid(
                      currentAvatarId,
                      (avId) => void handleQuickAssignAvatar(p, avId),
                      savingAvatar
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
