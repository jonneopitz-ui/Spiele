import React, { useState } from 'react';
import { Check, Edit3, Trash2, UserPlus, X } from 'lucide-react';
import { PLAYER_COLORS, createId, pickNextColor } from '../core/db';
import type { Match, Player } from '../core/types';

interface PlayersViewProps {
  players: Player[];
  matches: Match[];
  onSavePlayer: (player: Player) => Promise<void>;
  onDeletePlayer: (id: string) => Promise<void>;
}

export const PlayersView: React.FC<PlayersViewProps> = ({
  players,
  matches,
  onSavePlayer,
  onDeletePlayer,
}) => {
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(PLAYER_COLORS[0]);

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
    setEditingId(p.id);
    setEditName(p.name);
    setEditColor(p.color);
  };

  const saveEdit = async (p: Player) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    await onSavePlayer({ ...p, name: trimmed, color: editColor });
    setEditingId(null);
  };

  const handleDelete = async (p: Player) => {
    if (
      !window.confirm(
        `„${p.name}“ aus dem Spieler:innen-Pool entfernen? (Vergangene Partien behalten den Namen als Snapshot.)`
      )
    ) {
      return;
    }
    await onDeletePlayer(p.id);
  };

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

            if (editingId === p.id) {
              return (
                <div key={p.id} className="surface-card stack-sm">
                  <div className="inline-form">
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
                </div>
              );
            }

            return (
              <div key={p.id} className="player-list-card">
                <div className="player-ident">
                  <span className="avatar-dot" style={{ backgroundColor: p.color }}>
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <strong>{p.name}</strong>
                    <span className="muted-xs block">
                      {count} {count === 1 ? 'Partie' : 'Partien'} · {wins}{' '}
                      {wins === 1 ? 'Sieg' : 'Siege'}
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
            );
          })}
        </div>
      )}
    </div>
  );
};
