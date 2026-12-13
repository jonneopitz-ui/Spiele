import React, { useState } from 'react';
import { Check, Shuffle, Sparkles, X } from 'lucide-react';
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
import type { Player } from '../core/types';
import { CozyAvatar } from './CozyAvatar';

interface CozyAvatarManagerCardProps {
  players: Player[];
  resolvedTheme: 'dark' | 'light';
  onSavePlayer: (player: Player) => Promise<void>;
}

export const CozyAvatarManagerCard: React.FC<CozyAvatarManagerCardProps> = ({
  players,
  resolvedTheme,
  onSavePlayer,
}) => {
  const activePlayers = players.filter((p) => !p.archived);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [category, setCategory] = useState<CozyAvatarCategory>('all');
  const [saving, setSaving] = useState(false);

  if (activePlayers.length === 0) return null;

  const selectedPlayer =
    activePlayers.find((p) => p.id === selectedPlayerId) ?? null;
  const selectedAvatarId = getPlayerCozyAvatarId(selectedPlayer ?? undefined);

  const visibleAvatars =
    category === 'all'
      ? COZY_AVATARS
      : COZY_AVATARS.filter((a) => a.category === category);

  const handleAssignAvatar = async (
    player: Player,
    avatarId: CozyAvatarId | undefined
  ) => {
    if (saving) return;
    setSaving(true);
    try {
      await onSavePlayer(withPlayerCozyAvatar(player, avatarId));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="surface-card stack-md cozy-avatar-manager">
      <div className="section-row-head">
        <div className="player-ident">
          <Sparkles size={18} />
          <h3 className="card-title">Cozy-Profilbilder</h3>
        </div>
        <span className="tag tag-gold">Nur Cozy</span>
      </div>

      <p className="muted-xs">
        Tippe auf eine:n Spieler:in, um ein handgezeichnetes Cozy-Bildchen auszuwählen. Die Auswahl wird über Cloud-Sync automatisch mit eurer Spielgruppe geteilt.
      </p>

      {/* Player chip selector */}
      <div className="cozy-player-avatar-strip">
        {activePlayers.map((p) => {
          const avId = getPlayerCozyAvatarId(p);
          const isPicked = selectedPlayer?.id === p.id;
          const avDef = avId ? COZY_AVATAR_MAP.get(avId) : undefined;
          return (
            <button
              key={p.id}
              type="button"
              className={`cozy-player-avatar-chip ${isPicked ? 'active' : ''}`}
              onClick={() =>
                setSelectedPlayerId((prev) => (prev === p.id ? null : p.id))
              }
            >
              <CozyAvatar
                avatarId={avId}
                fallbackName={p.name}
                fallbackColor={p.color}
                resolvedTheme={resolvedTheme}
                size={34}
              />
              <div className="cozy-player-avatar-meta">
                <strong>{p.name}</strong>
                <span className="muted-xs">
                  {avDef ? avDef.label : 'Bild wählen…'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Expanded 24-avatar picker for the chosen player */}
      {selectedPlayer && (
        <div className="cozy-avatar-picker-panel stack-sm">
          <div className="section-row-head">
            <div className="player-ident">
              <CozyAvatar
                avatarId={selectedAvatarId}
                fallbackName={selectedPlayer.name}
                fallbackColor={selectedPlayer.color}
                resolvedTheme={resolvedTheme}
                size={30}
              />
              <strong>Profilbild für {selectedPlayer.name}</strong>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSelectedPlayerId(null)}
              aria-label="Auswahl schließen"
              title="Schließen"
            >
              <X size={16} />
            </button>
          </div>

          {/* Category filter pills */}
          <div className="cozy-avatar-cat-row">
            {COZY_AVATAR_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`cozy-avatar-cat-pill ${category === cat.id ? 'active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Quick Random & Reset actions */}
          <div className="inline-form">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
              disabled={saving}
              onClick={() =>
                handleAssignAvatar(
                  selectedPlayer,
                  pickRandomCozyAvatarId(selectedAvatarId)
                )
              }
            >
              <Shuffle size={15} />
              <span>Zufälliges Bild</span>
            </button>

            {selectedAvatarId && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={saving}
                onClick={() => handleAssignAvatar(selectedPlayer, undefined)}
              >
                <span>Initialen</span>
              </button>
            )}
          </div>

          {/* 24 Cozy Avatars Grid */}
          <div className="cozy-avatar-grid">
            {visibleAvatars.map((av) => {
              const isSelected = selectedAvatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  disabled={saving}
                  className={`cozy-avatar-tile ${isSelected ? 'active' : ''}`}
                  onClick={() => handleAssignAvatar(selectedPlayer, av.id)}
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
      )}
    </div>
  );
};
