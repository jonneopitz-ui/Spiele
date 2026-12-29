import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Lock,
  Shuffle,
  Sparkles,
  Store,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  COZY_AVATARS,
  COZY_AVATAR_CATEGORIES,
  COZY_AVATAR_MAP,
  getPlayerCozyAvatarId,
  isAvatarUnlockedForPlayer,
  pickRandomCozyAvatarId,
  withPlayerCozyAvatar,
  type CozyAvatarCategory,
  type CozyAvatarId,
} from '../core/cozyAvatars';
import { isIllustratedDesignStyle, type DesignStyle } from '../core/cozyTheme';
import { PLAYER_COLORS, createId, pickNextColor } from '../core/db';
import {
  enrichNewPlayerFromVault,
  getImportableVaultProfiles,
  type GlobalPlayerProfile,
} from '../core/playerVault';
import {
  AVATAR_FRAMES,
  NAME_COLORS,
  equipPlayerFrame,
  equipPlayerNameColor,
  getPlayerActiveFrame,
  getPlayerActiveNameColor,
  getPlayerColorSwatch,
  getPlayerEffectiveColor,
  getPlayerTofuBalance,
  isFrameUnlockedForPlayer,
  isNameColorUnlockedForPlayer,
  type AvatarFrameId,
  type NameColorId,
  type TofuDesignId,
} from '../core/tofuShop';
import type { Match, Player } from '../core/types';
import { CozyAvatar } from './CozyAvatar';
import { StyledPlayerName } from './StyledPlayerName';
import { BlackForestTofuIcon, TofuShopCard } from './TofuShopCard';

interface PlayersViewProps {
  players: Player[];
  matches: Match[];
  onSavePlayer: (player: Player) => Promise<void>;
  onDeletePlayer: (id: string) => Promise<void>;
  designStyle?: DesignStyle;
  resolvedTheme?: 'dark' | 'light';
  adminModeActive?: boolean;
  unlockedDesigns?: TofuDesignId[];
  onUnlockDeviceDesign?: (designId: TofuDesignId) => Promise<void>;
  onRevokeDeviceDesign?: (designId: TofuDesignId) => Promise<void>;
  onActivateDesign?: (designId: TofuDesignId) => void;
  onStartDesignPreview?: (designId: TofuDesignId) => void;
  previewRemainingUses?: number;
  previewCooldownRemainingMs?: number;
  activePreviewDesignId?: TofuDesignId | null;
  onOpenProfile?: () => void;
}

type CustomizeTab = 'avatar' | 'frame' | 'color';

export const PlayersView: React.FC<PlayersViewProps> = ({
  players,
  matches,
  onSavePlayer,
  onDeletePlayer,
  designStyle = 'minimal',
  resolvedTheme = 'dark',
  adminModeActive = false,
  unlockedDesigns = [],
  onUnlockDeviceDesign,
  onRevokeDeviceDesign,
  onActivateDesign,
  onStartDesignPreview,
  previewRemainingUses = 3,
  previewCooldownRemainingMs = 0,
  activePreviewDesignId = null,
  onOpenProfile,
}) => {
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(PLAYER_COLORS[0]);
  const [editAvatar, setEditAvatar] = useState<CozyAvatarId | undefined>(
    undefined
  );

  // Quick inline customizer (Avatar + Frame + Name Color)
  const [customizerPlayerId, setCustomizerPlayerId] = useState<string | null>(
    null
  );
  const [customizerTab, setCustomizerTab] = useState<CustomizeTab>('avatar');
  const [avatarCategory, setAvatarCategory] =
    useState<CozyAvatarCategory>('all');
  const [savingCosmetic, setSavingCosmetic] = useState(false);

  // Inline Black-Forest-Tofu-Shop drawer
  const [showShop, setShowShop] = useState(false);
  const [shopFocusPlayerId, setShopFocusPlayerId] = useState<string | null>(
    null
  );

  const isCozy = isIllustratedDesignStyle(designStyle);
  const importableProfiles = getImportableVaultProfiles(players);

  const handleImportVaultProfile = async (prof: GlobalPlayerProfile) => {
    const imported: Player = {
      id: createId(),
      name: prof.name,
      color: prof.color,
      createdAt: Date.now(),
      updatedAt: prof.updatedAt,
      ...(prof.cozyAvatar ? { cozyAvatar: prof.cozyAvatar } : {}),
      tofu: structuredClone(prof.tofu),
    };
    await onSavePlayer(imported);
  };

  const visibleAvatars =
    avatarCategory === 'all'
      ? COZY_AVATARS
      : COZY_AVATARS.filter((a) => a.category === avatarCategory);

  const openShopFor = (playerId?: string) => {
    if (!adminModeActive && onOpenProfile) {
      setCustomizerPlayerId(null);
      onOpenProfile();
      return;
    }
    setShopFocusPlayerId(playerId ?? null);
    setShowShop(true);
    setCustomizerPlayerId(null);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const player: Player = enrichNewPlayerFromVault({
      id: createId(),
      name: trimmed,
      color: pickNextColor(players),
      createdAt: Date.now(),
    });
    await onSavePlayer(player);
    setName('');
  };

  const startEdit = (p: Player) => {
    setCustomizerPlayerId(null);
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
    if (savingCosmetic) return;
    if (avatarId && !isAvatarUnlockedForPlayer(p, avatarId)) {
      openShopFor(p.id);
      return;
    }
    setSavingCosmetic(true);
    try {
      await onSavePlayer(withPlayerCozyAvatar(p, avatarId));
    } finally {
      setSavingCosmetic(false);
    }
  };

  const handleQuickAssignFrame = async (
    p: Player,
    frameId: AvatarFrameId | undefined
  ) => {
    if (savingCosmetic) return;
    if (frameId && !isFrameUnlockedForPlayer(p, frameId)) {
      openShopFor(p.id);
      return;
    }
    setSavingCosmetic(true);
    try {
      await onSavePlayer(equipPlayerFrame(p, frameId));
    } finally {
      setSavingCosmetic(false);
    }
  };

  const handleQuickAssignNameColor = async (
    p: Player,
    colorId: NameColorId | undefined
  ) => {
    if (savingCosmetic) return;
    if (colorId && !isNameColorUnlockedForPlayer(p, colorId)) {
      openShopFor(p.id);
      return;
    }
    setSavingCosmetic(true);
    try {
      await onSavePlayer(equipPlayerNameColor(p, colorId));
    } finally {
      setSavingCosmetic(false);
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
    if (customizerPlayerId === p.id) setCustomizerPlayerId(null);
    if (editingId === p.id) setEditingId(null);
    await onDeletePlayer(p.id);
  };

  const renderAvatarPickerGrid = (
    targetPlayer: Player,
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
          onClick={() =>
            onSelect(pickRandomCozyAvatarId(currentAvatar, targetPlayer))
          }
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
          const unlocked = isAvatarUnlockedForPlayer(targetPlayer, av.id);
          const isSelected = currentAvatar === av.id;
          return (
            <button
              key={av.id}
              type="button"
              disabled={disabled}
              className={`cozy-avatar-tile ${isSelected ? 'active' : ''} ${
                !unlocked ? 'locked' : ''
              }`}
              onClick={() => {
                if (!unlocked) {
                  openShopFor(targetPlayer.id);
                  return;
                }
                onSelect(av.id);
              }}
              title={
                unlocked
                  ? av.label
                  : `${av.label} – im Black-Forest-Tofu-Shop für ${av.tofuCost} Tofu`
              }
            >
              <span className="cozy-avatar-tile-pic">
                <CozyAvatar
                  avatarId={av.id}
                  resolvedTheme={resolvedTheme}
                  size={44}
                />
                {!unlocked && (
                  <span className="tofu-lock-dot" aria-hidden="true">
                    <Lock size={10} />
                  </span>
                )}
                {isSelected && (
                  <span className="cozy-avatar-check" aria-hidden="true">
                    <Check size={11} />
                  </span>
                )}
              </span>
              <span className="cozy-avatar-tile-label">
                {unlocked ? av.label : `${av.tofuCost} Tofu`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="page-stack">
      <div className="section-row-head">
        <h1 className="page-title" style={{ margin: 0 }}>
          Spieler:innen-Pool
        </h1>
        <button
          type="button"
          className={`btn btn-sm ${showShop ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            if (!adminModeActive && onOpenProfile) {
              onOpenProfile();
            } else {
              setShowShop((v) => !v);
            }
          }}
        >
          <BlackForestTofuIcon size={16} />
          <span>
            {adminModeActive
              ? showShop
                ? 'Shop schließen'
                : 'Admin-Shop'
              : 'Mein Shop'}
          </span>
        </button>
      </div>

      {showShop && onUnlockDeviceDesign && (
        <TofuShopCard
          players={players}
          resolvedTheme={resolvedTheme}
          adminModeActive={adminModeActive}
          unlockedDesigns={unlockedDesigns}
          initialPlayerId={shopFocusPlayerId}
          onSavePlayer={onSavePlayer}
          onUnlockDeviceDesign={onUnlockDeviceDesign}
          onRevokeDeviceDesign={onRevokeDeviceDesign}
          onActivateDesign={onActivateDesign}
          onStartDesignPreview={onStartDesignPreview}
          previewRemainingUses={previewRemainingUses}
          previewCooldownRemainingMs={previewCooldownRemainingMs}
          activePreviewDesignId={activePreviewDesignId}
        />
      )}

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

      {importableProfiles.length > 0 && (
        <div className="surface-card stack-xs">
          <div className="section-row-head">
            <span className="field-label" style={{ marginBottom: 0 }}>
              Aus anderen Gruppen übernehmen (inkl. Profilbild &amp; Tofu)
            </span>
            <span className="muted-xs">{importableProfiles.length}</span>
          </div>
          <div className="chip-row">
            {importableProfiles.map((prof) => {
              const previewPlayer: Player = {
                id: prof.key,
                name: prof.name,
                color: prof.color,
                createdAt: prof.updatedAt,
                ...(prof.cozyAvatar ? { cozyAvatar: prof.cozyAvatar } : {}),
                tofu: prof.tofu,
              };
              return (
                <button
                  key={prof.key}
                  type="button"
                  className={`player-chip ${isCozy ? 'cozy-avatar-chip' : ''}`}
                  onClick={() => void handleImportVaultProfile(prof)}
                  title="Mit Profilbild, Farbe, Rahmen & Tofu-Guthaben in diese Gruppe übernehmen"
                >
                  {isCozy ? (
                    <CozyAvatar
                      avatarId={getPlayerCozyAvatarId(previewPlayer)}
                      frameId={getPlayerActiveFrame(previewPlayer)}
                      fallbackName={prof.name}
                      fallbackColor={getPlayerEffectiveColor(
                        previewPlayer,
                        prof.color,
                        resolvedTheme
                      )}
                      resolvedTheme={resolvedTheme}
                      size={22}
                    />
                  ) : (
                    <span
                      className="dot"
                      style={{
                        background: getPlayerColorSwatch(
                          previewPlayer,
                          prof.color,
                          resolvedTheme
                        ),
                      }}
                    />
                  )}
                  <StyledPlayerName player={previewPlayer} name={prof.name} />
                  {prof.tofu.balance > 0 && (
                    <span className="muted-xs mono">({prof.tofu.balance} Tofu)</span>
                  )}
                  <UserPlus size={13} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {players.length > 0 && (
        <div className="cozy-pool-tip">
          <Sparkles size={15} />
          <span>
            {isCozy
              ? 'Tippe auf ein Profilbild für 24 Cozy-Avatare, Rahmen & Namenfarben – oder hol dir im Tofu-Shop Einhorn, Steampunk & Cyberpunk!'
              : 'Tippe auf ein Profilbild für Namenfarben & Rahmen aus dem Black-Forest-Tofu-Shop.'}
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
            const activeFrame = getPlayerActiveFrame(p);
            const activeNameColor = getPlayerActiveNameColor(p);
            const tofuBalance = getPlayerTofuBalance(p);

            if (editingId === p.id) {
              return (
                <div key={p.id} className="surface-card stack-sm">
                  <div className="inline-form">
                    {isCozy && (
                      <CozyAvatar
                        avatarId={editAvatar}
                        frameId={activeFrame}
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
                      <span className="field-label">Profilbild</span>
                      {renderAvatarPickerGrid(p, editAvatar, (avId) =>
                        setEditAvatar(avId)
                      )}
                    </div>
                  )}
                </div>
              );
            }

            const isCustomizerOpen = customizerPlayerId === p.id;

            return (
              <div key={p.id} className="stack-xs">
                <div className="player-list-card">
                  <div className="player-ident">
                    <button
                      type="button"
                      className={`cozy-avatar-trigger ${
                        isCustomizerOpen ? 'open' : ''
                      }`}
                      onClick={() => {
                        setEditingId(null);
                        setAvatarCategory('all');
                        setCustomizerTab(isCozy ? 'avatar' : 'color');
                        setCustomizerPlayerId((prev) =>
                          prev === p.id ? null : p.id
                        );
                      }}
                      aria-label={`Look für ${p.name} anpassen`}
                      title="Tippen zum Anpassen (Profilbild, Rahmen & Namenfarbe)"
                    >
                      {isCozy ? (
                        <CozyAvatar
                          avatarId={currentAvatarId}
                          frameId={activeFrame}
                          fallbackName={p.name}
                          fallbackColor={getPlayerEffectiveColor(p, p.color, resolvedTheme)}
                          resolvedTheme={resolvedTheme}
                          size={44}
                        />
                      ) : (
                        <span
                          className="avatar-dot"
                          style={{ background: getPlayerColorSwatch(p, p.color, resolvedTheme) }}
                        >
                          {p.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span
                        className="cozy-avatar-edit-badge"
                        aria-hidden="true"
                      >
                        <Sparkles size={10} />
                      </span>
                    </button>
                    <div>
                      <div className="player-ident" style={{ gap: 6 }}>
                        <StyledPlayerName player={p} name={p.name} as="strong" />
                        {(tofuBalance > 0 || adminModeActive) && (
                          <button
                            type="button"
                            className="tofu-inline-bal-btn"
                            onClick={() => openShopFor(p.id)}
                            title="Black-Forest-Tofu-Shop öffnen"
                          >
                            <BlackForestTofuIcon size={13} />
                            <span className="mono">{tofuBalance}</span>
                          </button>
                        )}
                      </div>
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

                {isCustomizerOpen && (
                  <div className="surface-card cozy-avatar-picker-panel stack-sm">
                    <div className="section-row-head">
                      <div className="player-ident">
                        {isCozy && (
                          <CozyAvatar
                            avatarId={currentAvatarId}
                            frameId={activeFrame}
                            fallbackName={p.name}
                            fallbackColor={p.color}
                            resolvedTheme={resolvedTheme}
                            size={28}
                          />
                        )}
                        <strong>
                          Look für <StyledPlayerName player={p} name={p.name} />
                        </strong>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setCustomizerPlayerId(null)}
                        aria-label="Auswahl schließen"
                        title="Schließen"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="segmented-control">
                      {isCozy && (
                        <button
                          type="button"
                          className={customizerTab === 'avatar' ? 'active' : ''}
                          onClick={() => setCustomizerTab('avatar')}
                        >
                          Bild
                        </button>
                      )}
                      <button
                        type="button"
                        className={customizerTab === 'frame' ? 'active' : ''}
                        onClick={() => setCustomizerTab('frame')}
                      >
                        Rahmen
                      </button>
                      <button
                        type="button"
                        className={customizerTab === 'color' ? 'active' : ''}
                        onClick={() => setCustomizerTab('color')}
                      >
                        Namenfarbe
                      </button>
                    </div>

                    {customizerTab === 'avatar' &&
                      isCozy &&
                      renderAvatarPickerGrid(
                        p,
                        currentAvatarId,
                        (avId) => void handleQuickAssignAvatar(p, avId),
                        savingCosmetic
                      )}

                    {customizerTab === 'frame' && (
                      <div className="stack-xs">
                        <div className="cozy-avatar-grid">
                          <button
                            type="button"
                            disabled={savingCosmetic}
                            className={`cozy-avatar-tile ${!activeFrame ? 'active' : ''}`}
                            onClick={() => void handleQuickAssignFrame(p, undefined)}
                          >
                            <CozyAvatar
                              avatarId={currentAvatarId}
                              fallbackName={p.name}
                              fallbackColor={p.color}
                              resolvedTheme={resolvedTheme}
                              size={44}
                            />
                            <span className="cozy-avatar-tile-label">Kein Rahmen</span>
                          </button>
                          {AVATAR_FRAMES.map((frame) => {
                            const unlocked = isFrameUnlockedForPlayer(p, frame.id);
                            const isSelected = activeFrame === frame.id;
                            return (
                              <button
                                key={frame.id}
                                type="button"
                                disabled={savingCosmetic}
                                className={`cozy-avatar-tile ${isSelected ? 'active' : ''} ${
                                  !unlocked ? 'locked' : ''
                                }`}
                                onClick={() =>
                                  void handleQuickAssignFrame(p, frame.id)
                                }
                              >
                                <span className="cozy-avatar-tile-pic">
                                  <CozyAvatar
                                    avatarId={currentAvatarId ?? 'fliegenpilz'}
                                    frameId={frame.id}
                                    fallbackName={p.name}
                                    fallbackColor={p.color}
                                    resolvedTheme={resolvedTheme}
                                    size={44}
                                  />
                                  {!unlocked && (
                                    <span className="tofu-lock-dot" aria-hidden="true">
                                      <Lock size={10} />
                                    </span>
                                  )}
                                  {isSelected && (
                                    <span className="cozy-avatar-check" aria-hidden="true">
                                      <Check size={11} />
                                    </span>
                                  )}
                                </span>
                                <span className="cozy-avatar-tile-label">
                                  {unlocked ? frame.label : `${frame.cost} Tofu`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm btn-full"
                          onClick={() => openShopFor(p.id)}
                        >
                          <Store size={14} />
                          <span>Im Black-Forest-Tofu-Shop freischalten</span>
                        </button>
                      </div>
                    )}

                    {customizerTab === 'color' && (
                      <div className="stack-xs">
                        <div className="tofu-color-list">
                          <button
                            type="button"
                            disabled={savingCosmetic}
                            className={`tofu-color-row owned ${
                              !activeNameColor ? 'equipped' : ''
                            }`}
                            onClick={() =>
                              void handleQuickAssignNameColor(p, undefined)
                            }
                          >
                            <div className="tofu-color-left">
                              <span
                                className="tofu-color-swatch"
                                style={{ background: p.color }}
                              />
                              <strong style={{ color: p.color }}>
                                {p.name} (Basis-Farbe)
                              </strong>
                            </div>
                            {!activeNameColor && <Check size={15} />}
                          </button>

                          {NAME_COLORS.map((cDef) => {
                            const unlocked = isNameColorUnlockedForPlayer(
                              p,
                              cDef.id
                            );
                            const isSelected = activeNameColor === cDef.id;
                            return (
                              <button
                                key={cDef.id}
                                type="button"
                                disabled={savingCosmetic}
                                className={`tofu-color-row ${
                                  unlocked ? 'owned' : 'locked'
                                } ${isSelected ? 'equipped' : ''}`}
                                onClick={() =>
                                  void handleQuickAssignNameColor(p, cDef.id)
                                }
                              >
                                <div className="tofu-color-left">
                                  <span
                                    className="tofu-color-swatch"
                                    style={{ background: cDef.swatch }}
                                  />
                                  <StyledPlayerName
                                    name={p.name}
                                    overrideColorId={cDef.id}
                                    as="strong"
                                  />
                                </div>
                                <span className="tofu-price-pill">
                                  {isSelected ? (
                                    <Check size={12} />
                                  ) : unlocked ? (
                                    'Wählen'
                                  ) : (
                                    <>
                                      <Lock size={10} /> {cDef.cost} Tofu
                                    </>
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm btn-full"
                          onClick={() => openShopFor(p.id)}
                        >
                          <Store size={14} />
                          <span>Im Black-Forest-Tofu-Shop freischalten</span>
                        </button>
                      </div>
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
