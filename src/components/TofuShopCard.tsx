import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Eye,
  Lock,
  Palette,
  ShieldCheck,
  Sparkles,
  Store,
  Unlock,
} from 'lucide-react';
import {
  PREMIUM_AVATARS,
  getPlayerCozyAvatarId,
  isAvatarUnlockedForPlayer,
  withPlayerCozyAvatar,
  type CozyAvatarDef,
} from '../core/cozyAvatars';
import {
  AVATAR_FRAMES,
  NAME_COLORS,
  TOFU_DESIGNS,
  adminSetPlayerItemUnlocked,
  equipPlayerFrame,
  equipPlayerNameColor,
  getPlayerActiveFrame,
  getPlayerActiveNameColor,
  getPlayerTofuBalance,
  grantPlayerTofu,
  isFrameUnlockedForPlayer,
  isNameColorUnlockedForPlayer,
  purchasePlayerAvatar,
  purchasePlayerFrame,
  purchasePlayerNameColor,
  spendPlayerTofuForDeviceDesign,
  type AvatarFrameDef,
  type NameColorDef,
  type TofuDesignDef,
  type TofuDesignId,
} from '../core/tofuShop';
import { formatCooldownMmSs } from '../core/designPreview';
import type { Player } from '../core/types';
import { CozyAvatar } from './CozyAvatar';
import { StyledPlayerName } from './StyledPlayerName';

interface TofuShopCardProps {
  players: Player[];
  resolvedTheme: 'dark' | 'light';
  adminModeActive: boolean;
  unlockedDesigns: TofuDesignId[];
  initialPlayerId?: string | null;
  /** When set (and !adminModeActive), locks the shop strictly to this own profile so nobody can spend another player's Tofu! */
  lockedPlayerId?: string | null;
  /** True when the locked profile has a 4-digit PIN that hasn't been unlocked on this device yet */
  pinLocked?: boolean;
  initialTab?: ShopTab;
  onSavePlayer: (player: Player) => Promise<void>;
  onUnlockDeviceDesign: (designId: TofuDesignId) => Promise<void>;
  onRevokeDeviceDesign?: (designId: TofuDesignId) => Promise<void>;
  onActivateDesign?: (designId: TofuDesignId) => void;
  onStartDesignPreview?: (designId: TofuDesignId) => void;
  previewRemainingUses?: number;
  previewCooldownRemainingMs?: number;
  activePreviewDesignId?: TofuDesignId | null;
}

type ShopTab = 'avatars' | 'frames' | 'colors' | 'designs';

/** Cute little smoked Black Forest Tofu icon */
export const BlackForestTofuIcon: React.FC<{ size?: number }> = ({
  size = 18,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    aria-hidden="true"
    style={{ flexShrink: 0 }}
  >
    {/* Smoked dark crust block */}
    <rect
      x="3"
      y="7"
      width="22"
      height="16"
      rx="4.5"
      fill="#7c4a28"
      stroke="#3b1f12"
      strokeWidth="2"
    />
    {/* Pale creamy tofu inside top bevel */}
    <rect
      x="5.5"
      y="9.2"
      width="17"
      height="10.5"
      rx="2.8"
      fill="#f5e6cc"
      stroke="#5a321a"
      strokeWidth="1.2"
    />
    {/* Tiny Black Forest pine tree sprig on top */}
    <path
      d="M21 3 L24 7.5 H18 Z"
      fill="#22c55e"
      stroke="#14532d"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    {/* Cute happy tofu face */}
    <circle cx="11.2" cy="14.2" r="1.15" fill="#3b1f12" />
    <circle cx="16.8" cy="14.2" r="1.15" fill="#3b1f12" />
    <path
      d="M12.6 16.5 Q14 17.8 15.4 16.5"
      stroke="#3b1f12"
      strokeWidth="1.3"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export const TofuShopCard: React.FC<TofuShopCardProps> = ({
  players,
  resolvedTheme,
  adminModeActive,
  unlockedDesigns,
  initialPlayerId = null,
  lockedPlayerId,
  pinLocked = false,
  initialTab,
  onSavePlayer,
  onUnlockDeviceDesign,
  onRevokeDeviceDesign,
  onActivateDesign,
  onStartDesignPreview,
  previewRemainingUses = 3,
  previewCooldownRemainingMs = 0,
  activePreviewDesignId = null,
}) => {
  const activePlayers = players.filter((p) => !p.archived);
  const isLockedToOwnProfile = !adminModeActive && lockedPlayerId !== undefined;
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(() =>
    isLockedToOwnProfile
      ? lockedPlayerId ?? ''
      : initialPlayerId ?? activePlayers[0]?.id ?? ''
  );
  const [tab, setTab] = useState<ShopTab>(initialTab ?? 'avatars');

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
    }
  }, [initialTab]);
  const [adminDirectUnlock, setAdminDirectUnlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (isLockedToOwnProfile) {
      setSelectedPlayerId(lockedPlayerId ?? '');
      return;
    }
    if (initialPlayerId && activePlayers.some((p) => p.id === initialPlayerId)) {
      setSelectedPlayerId(initialPlayerId);
    } else if (
      activePlayers.length > 0 &&
      !activePlayers.some((p) => p.id === selectedPlayerId)
    ) {
      setSelectedPlayerId(activePlayers[0].id);
    }
  }, [isLockedToOwnProfile, lockedPlayerId, initialPlayerId, activePlayers, selectedPlayerId]);

  // Reset admin direct mode when leaving Admin Mode
  useEffect(() => {
    if (!adminModeActive && adminDirectUnlock) {
      setAdminDirectUnlock(false);
    }
  }, [adminModeActive, adminDirectUnlock]);

  const selectedPlayer = isLockedToOwnProfile
    ? activePlayers.find((p) => p.id === lockedPlayerId)
    : activePlayers.find((p) => p.id === selectedPlayerId) ?? activePlayers[0];
  const isSpendingBlockedByPin = !adminModeActive && pinLocked;
  const balance = getPlayerTofuBalance(selectedPlayer);
  const currentAvatarId = getPlayerCozyAvatarId(selectedPlayer);
  const currentFrameId = getPlayerActiveFrame(selectedPlayer);
  const currentNameColorId = getPlayerActiveNameColor(selectedPlayer);

  const runAction = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await fn();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Aktion fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleGrantTofu = (delta: number) => {
    if (!selectedPlayer || !adminModeActive) return;
    void runAction(async () => {
      const updated = grantPlayerTofu(selectedPlayer, delta);
      await onSavePlayer(updated);
      const nextBal = getPlayerTofuBalance(updated);
      setFeedback({
        type: 'ok',
        text:
          delta > 0
            ? `+${delta} Black Forest Tofu an ${selectedPlayer.name} gutgeschrieben (Stand: ${nextBal}).`
            : `${delta} Black Forest Tofu bei ${selectedPlayer.name} abgezogen (Stand: ${nextBal}).`,
      });
    });
  };

  const handleAvatarTileClick = (av: CozyAvatarDef) => {
    if (!selectedPlayer) return;
    const unlocked = isAvatarUnlockedForPlayer(selectedPlayer, av.id);

    void runAction(async () => {
      if (adminModeActive && adminDirectUnlock) {
        const updated = adminSetPlayerItemUnlocked(
          selectedPlayer,
          'avatar',
          av.id,
          !unlocked
        );
        await onSavePlayer(updated);
        setFeedback({
          type: 'ok',
          text: !unlocked
            ? `Admin: „${av.label}“ direkt für ${selectedPlayer.name} freigeschaltet & ausgerüstet.`
            : `Admin: „${av.label}“ für ${selectedPlayer.name} wieder gesperrt.`,
        });
        return;
      }

      if (isSpendingBlockedByPin) {
        setFeedback({
          type: 'err',
          text: 'Entsperre zuerst oben deine 4-stellige Profil-PIN, um dein Profil oder Tofu zu nutzen.',
        });
        return;
      }

      if (unlocked) {
        await onSavePlayer(withPlayerCozyAvatar(selectedPlayer, av.id));
        setFeedback({
          type: 'ok',
          text: `„${av.label}“ für ${selectedPlayer.name} ausgerüstet!`,
        });
        return;
      }

      if (balance < av.tofuCost) {
        const missing = av.tofuCost - balance;
        setFeedback({
          type: 'err',
          text: `Noch ${missing} Black Forest Tofu nötig für „${av.label}“ – bring dem Admin echten Black Forest Tofu vorbei!`,
        });
        return;
      }

      if (
        !window.confirm(
          `„${av.label}“ für ${av.tofuCost} Black Forest Tofu auf das Profil von ${selectedPlayer.name} freischalten?`
        )
      ) {
        return;
      }

      const updated = purchasePlayerAvatar(selectedPlayer, av.id, av.tofuCost);
      await onSavePlayer(updated);
      setFeedback({
        type: 'ok',
        text: `Geschafft! „${av.label}“ gehört jetzt ${selectedPlayer.name} und ist direkt aktiv.`,
      });
    });
  };

  const handleFrameTileClick = (frame: AvatarFrameDef) => {
    if (!selectedPlayer) return;
    const unlocked = isFrameUnlockedForPlayer(selectedPlayer, frame.id);
    const isEquipped = currentFrameId === frame.id;

    void runAction(async () => {
      if (adminModeActive && adminDirectUnlock) {
        const updated = adminSetPlayerItemUnlocked(
          selectedPlayer,
          'frame',
          frame.id,
          !unlocked
        );
        await onSavePlayer(updated);
        setFeedback({
          type: 'ok',
          text: !unlocked
            ? `Admin: Rahmen „${frame.label}“ direkt für ${selectedPlayer.name} freigeschaltet.`
            : `Admin: Rahmen „${frame.label}“ für ${selectedPlayer.name} wieder gesperrt.`,
        });
        return;
      }

      if (isSpendingBlockedByPin) {
        setFeedback({
          type: 'err',
          text: 'Entsperre zuerst oben deine 4-stellige Profil-PIN, um dein Profil oder Tofu zu nutzen.',
        });
        return;
      }

      if (unlocked) {
        await onSavePlayer(
          equipPlayerFrame(selectedPlayer, isEquipped ? undefined : frame.id)
        );
        setFeedback({
          type: 'ok',
          text: isEquipped
            ? `Rahmen bei ${selectedPlayer.name} abgelegt.`
            : `Rahmen „${frame.label}“ bei ${selectedPlayer.name} ausgerüstet!`,
        });
        return;
      }

      if (balance < frame.cost) {
        const missing = frame.cost - balance;
        setFeedback({
          type: 'err',
          text: `Noch ${missing} Black Forest Tofu nötig für Rahmen „${frame.label}“ – der Admin nimmt Tofu-Spenden entgegen!`,
        });
        return;
      }

      if (
        !window.confirm(
          `Rahmen „${frame.label}“ für ${frame.cost} Black Forest Tofu für ${selectedPlayer.name} freischalten?`
        )
      ) {
        return;
      }

      const updated = purchasePlayerFrame(selectedPlayer, frame.id, frame.cost);
      await onSavePlayer(updated);
      setFeedback({
        type: 'ok',
        text: `Rahmen „${frame.label}“ für ${selectedPlayer.name} freigeschaltet & ausgerüstet!`,
      });
    });
  };

  const handleColorTileClick = (colorDef: NameColorDef) => {
    if (!selectedPlayer) return;
    const unlocked = isNameColorUnlockedForPlayer(selectedPlayer, colorDef.id);
    const isEquipped = currentNameColorId === colorDef.id;

    void runAction(async () => {
      if (adminModeActive && adminDirectUnlock) {
        const updated = adminSetPlayerItemUnlocked(
          selectedPlayer,
          'nameColor',
          colorDef.id,
          !unlocked
        );
        await onSavePlayer(updated);
        setFeedback({
          type: 'ok',
          text: !unlocked
            ? `Admin: Namenfarbe „${colorDef.label}“ direkt für ${selectedPlayer.name} freigeschaltet.`
            : `Admin: Namenfarbe „${colorDef.label}“ bei ${selectedPlayer.name} wieder gesperrt.`,
        });
        return;
      }

      if (isSpendingBlockedByPin) {
        setFeedback({
          type: 'err',
          text: 'Entsperre zuerst oben deine 4-stellige Profil-PIN, um dein Profil oder Tofu zu nutzen.',
        });
        return;
      }

      if (unlocked) {
        await onSavePlayer(
          equipPlayerNameColor(
            selectedPlayer,
            isEquipped ? undefined : colorDef.id
          )
        );
        setFeedback({
          type: 'ok',
          text: isEquipped
            ? `Standard-Namenfarbe bei ${selectedPlayer.name} wiederhergestellt.`
            : `Namenfarbe „${colorDef.label}“ für ${selectedPlayer.name} aktiviert!`,
        });
        return;
      }

      if (balance < colorDef.cost) {
        const missing = colorDef.cost - balance;
        setFeedback({
          type: 'err',
          text: `Noch ${missing} Black Forest Tofu nötig für „${colorDef.label}“ – Black Forest Tofu beim Admin abgeben!`,
        });
        return;
      }

      if (
        !window.confirm(
          `Namenfarbe „${colorDef.label}“ für ${colorDef.cost} Black Forest Tofu für ${selectedPlayer.name} freischalten?`
        )
      ) {
        return;
      }

      const updated = purchasePlayerNameColor(
        selectedPlayer,
        colorDef.id,
        colorDef.cost
      );
      await onSavePlayer(updated);
      setFeedback({
        type: 'ok',
        text: `Namenfarbe „${colorDef.label}“ für ${selectedPlayer.name} freigeschaltet & aktiviert!`,
      });
    });
  };

  const handleDesignClick = (design: TofuDesignDef) => {
    const unlocked = unlockedDesigns.includes(design.id);

    void runAction(async () => {
      if (adminModeActive && adminDirectUnlock) {
        if (unlocked && onRevokeDeviceDesign) {
          await onRevokeDeviceDesign(design.id);
          setFeedback({
            type: 'ok',
            text: `Admin: „${design.label}“ auf diesem Gerät wieder gesperrt.`,
          });
        } else if (!unlocked) {
          await onUnlockDeviceDesign(design.id);
          if (onActivateDesign) onActivateDesign(design.id);
          setFeedback({
            type: 'ok',
            text: `Admin: „${design.label}“ freigeschaltet & direkt aktiviert!`,
          });
        }
        return;
      }

      if (unlocked) {
        if (onActivateDesign) {
          onActivateDesign(design.id);
          setFeedback({
            type: 'ok',
            text: `„${design.label}“ wurde aktiviert!`,
          });
        }
        return;
      }

      if (!selectedPlayer) {
        setFeedback({
          type: 'err',
          text: 'Verknüpfe zuerst oben dein eigenes Profil, um Designs mit deinem Black Forest Tofu freizuschalten.',
        });
        return;
      }

      if (isSpendingBlockedByPin) {
        setFeedback({
          type: 'err',
          text: 'Entsperre zuerst oben deine 4-stellige Profil-PIN, um dein Tofu auszugeben.',
        });
        return;
      }

      if (balance < design.cost) {
        const missing = design.cost - balance;
        setFeedback({
          type: 'err',
          text: `Noch ${missing} Black Forest Tofu nötig für „${design.label}“ – bring dem Admin ein Paket Black Forest Tofu mit!`,
        });
        return;
      }

      if (
        !window.confirm(
          `„${design.label}“ für ${design.cost} Black Forest Tofu (vom Guthaben von ${selectedPlayer.name}) auf diesem Gerät dauerhaft freischalten?`
        )
      ) {
        return;
      }

      const updated = spendPlayerTofuForDeviceDesign(selectedPlayer, design.cost);
      await onSavePlayer(updated);
      await onUnlockDeviceDesign(design.id);
      if (onActivateDesign) onActivateDesign(design.id);
      setFeedback({
        type: 'ok',
        text: `„${design.label}“ dauerhaft auf diesem Gerät freigeschaltet & direkt aktiviert!`,
      });
    });
  };

  return (
    <div className="surface-card stack-md tofu-shop-card" id="spieleblock-tofu-shop">
      <div className="section-row-head">
        <div className="player-ident">
          <BlackForestTofuIcon size={22} />
          <div>
            <h3 className="card-title">Black-Forest-Tofu-Shop</h3>
            <span className="muted-xs block">
              Echter Black Forest Tofu beim Admin → exklusive Extras
            </span>
          </div>
        </div>
        <span className="tag tag-gold">
          <Store size={11} /> Shop
        </span>
      </div>

      {/* Selected Player Profile & Tofu Balance */}
      {activePlayers.length === 0 ? (
        <div className="empty-box">
          Lege zuerst im Reiter <strong>Spieler:innen</strong> mindestens eine Person an, um Profilbilder, Rahmen &amp; Namenfarben freizuschalten.
        </div>
      ) : isLockedToOwnProfile && !selectedPlayer ? (
        <div className="empty-box">
          Wähle oben zuerst unter <strong>Mein Profil</strong> deinen eigenen Namen aus, um deinen persönlichen Tofu-Shop zu nutzen. (Fremdes Tofu ist geschützt!)
        </div>
      ) : (
        <>
          {!isLockedToOwnProfile && (
            <div className="stack-xs">
              <span className="field-label">Admin: Profil auswählen</span>
              <div className="tofu-player-strip">
              {activePlayers.map((p) => {
                const isSelected = selectedPlayer?.id === p.id;
                const pBal = getPlayerTofuBalance(p);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`tofu-player-pill ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedPlayerId(p.id);
                      setFeedback(null);
                    }}
                  >
                    <CozyAvatar
                      avatarId={getPlayerCozyAvatarId(p)}
                      frameId={getPlayerActiveFrame(p)}
                      fallbackName={p.name}
                      fallbackColor={p.color}
                      resolvedTheme={resolvedTheme}
                      size={24}
                    />
                    <StyledPlayerName player={p} name={p.name} />
                    <span className="tofu-mini-bal mono">{pBal}</span>
                  </button>
                );
              })}
              </div>
            </div>
          )}

          {isSpendingBlockedByPin && selectedPlayer && (
            <div className="inline-hint hint-warn">
              <Lock size={14} />
              <span>
                <strong>PIN-Schutz aktiv:</strong> Entsperre dein Profil oben mit deiner 4-stelligen PIN, um dein Tofu auszugeben.
              </span>
            </div>
          )}

          {selectedPlayer && (
            <div className="tofu-wallet-banner">
              <div className="player-ident">
                <CozyAvatar
                  avatarId={currentAvatarId}
                  frameId={currentFrameId}
                  fallbackName={selectedPlayer.name}
                  fallbackColor={selectedPlayer.color}
                  resolvedTheme={resolvedTheme}
                  size={44}
                />
                <div className="tofu-wallet-info">
                  <StyledPlayerName
                    player={selectedPlayer}
                    name={selectedPlayer.name}
                    as="strong"
                  />
                  <span className="muted-xs">
                    Guthaben:{' '}
                    <strong className="mono">{balance}</strong> Black Forest Tofu
                  </span>
                </div>
              </div>
              <div className="tofu-balance-badge">
                <BlackForestTofuIcon size={18} />
                <strong className="mono">{balance}</strong>
              </div>
            </div>
          )}

          {/* Admin-only Tofu Kasse (only visible when Admin Mode is unlocked via password!) */}
          {adminModeActive && selectedPlayer && (
            <div className="tofu-admin-bar stack-xs">
              <div className="section-row-head">
                <div className="player-ident">
                  <ShieldCheck size={15} />
                  <strong>Admin-Tofu-Kasse ({selectedPlayer.name})</strong>
                </div>
                <span className="tag tag-gold">Admin</span>
              </div>
              <div className="tofu-admin-btn-row">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() => handleGrantTofu(1)}
                >
                  +1 Tofu
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() => handleGrantTofu(3)}
                >
                  +3 Tofu
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy || balance <= 0}
                  onClick={() => handleGrantTofu(-1)}
                >
                  −1 Tofu
                </button>
              </div>
              <label className="admin-checkbox-row">
                <input
                  type="checkbox"
                  checked={adminDirectUnlock}
                  onChange={(e) => setAdminDirectUnlock(e.target.checked)}
                />
                <span className="muted-xs">
                  Direkt-Freischaltung aktiv (Tippen schaltet Items sofort frei/sperrt sie ohne Tofu-Abzug)
                </span>
              </label>
            </div>
          )}
        </>
      )}

      {/* Shop Category Tabs */}
      <div className="segmented-control tofu-tabs">
        <button
          type="button"
          className={tab === 'avatars' ? 'active' : ''}
          onClick={() => setTab('avatars')}
        >
          Bilder ({PREMIUM_AVATARS.length})
        </button>
        <button
          type="button"
          className={tab === 'frames' ? 'active' : ''}
          onClick={() => setTab('frames')}
        >
          Rahmen ({AVATAR_FRAMES.length})
        </button>
        <button
          type="button"
          className={tab === 'colors' ? 'active' : ''}
          onClick={() => setTab('colors')}
        >
          Farben ({NAME_COLORS.length})
        </button>
        <button
          type="button"
          className={tab === 'designs' ? 'active' : ''}
          onClick={() => setTab('designs')}
        >
          Designs ({TOFU_DESIGNS.length})
        </button>
      </div>

      {/* TAB 1: PREMIUM AVATARS (Einhorn 3 Tofu + 5 Steampunk + 5 Cyberpunk) */}
      {tab === 'avatars' && (
        <div className="tofu-item-grid">
          {PREMIUM_AVATARS.map((av) => {
            const unlocked = isAvatarUnlockedForPlayer(selectedPlayer, av.id);
            const isActive = currentAvatarId === av.id;
            const isHero = av.id === 'einhorn';

            return (
              <button
                key={av.id}
                type="button"
                disabled={busy || !selectedPlayer}
                className={`tofu-item-tile ${isHero ? 'hero-item' : ''} ${
                  unlocked ? 'owned' : 'locked'
                } ${isActive ? 'equipped' : ''}`}
                onClick={() => handleAvatarTileClick(av)}
              >
                {av.badge && (
                  <span className="tofu-item-corner-badge">{av.badge}</span>
                )}
                <div className="tofu-item-preview">
                  <CozyAvatar
                    avatarId={av.id}
                    frameId={isActive ? currentFrameId : undefined}
                    resolvedTheme={resolvedTheme}
                    size={isHero ? 56 : 48}
                  />
                  {!unlocked && (
                    <span className="tofu-lock-dot" aria-hidden="true">
                      <Lock size={11} />
                    </span>
                  )}
                  {isActive && (
                    <span className="cozy-avatar-check" aria-hidden="true">
                      <Check size={11} />
                    </span>
                  )}
                </div>
                <strong className="tofu-item-title">{av.label}</strong>
                <span className="tofu-price-pill">
                  {adminModeActive && adminDirectUnlock ? (
                    <>
                      <Unlock size={11} />
                      <span>{unlocked ? 'Sperren' : 'Freigeben'}</span>
                    </>
                  ) : isActive ? (
                    <>
                      <Check size={11} />
                      <span>Aktiv</span>
                    </>
                  ) : unlocked ? (
                    <span>Ausrüsten</span>
                  ) : (
                    <>
                      <BlackForestTofuIcon size={13} />
                      <span>{av.tofuCost} Tofu</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 2: AVATAR FRAMES */}
      {tab === 'frames' && (
        <div className="tofu-item-grid">
          {AVATAR_FRAMES.map((frame) => {
            const unlocked = isFrameUnlockedForPlayer(selectedPlayer, frame.id);
            const isActive = currentFrameId === frame.id;

            return (
              <button
                key={frame.id}
                type="button"
                disabled={busy || !selectedPlayer}
                className={`tofu-item-tile ${unlocked ? 'owned' : 'locked'} ${
                  isActive ? 'equipped' : ''
                }`}
                onClick={() => handleFrameTileClick(frame)}
                title={frame.description}
              >
                {frame.badge && (
                  <span className="tofu-item-corner-badge">{frame.badge}</span>
                )}
                <div className="tofu-item-preview">
                  <CozyAvatar
                    avatarId={currentAvatarId ?? 'fliegenpilz'}
                    frameId={frame.id}
                    fallbackName={selectedPlayer?.name ?? 'A'}
                    fallbackColor={selectedPlayer?.color ?? '#0ea5e9'}
                    resolvedTheme={resolvedTheme}
                    size={50}
                  />
                  {!unlocked && (
                    <span className="tofu-lock-dot" aria-hidden="true">
                      <Lock size={11} />
                    </span>
                  )}
                  {isActive && (
                    <span className="cozy-avatar-check" aria-hidden="true">
                      <Check size={11} />
                    </span>
                  )}
                </div>
                <strong className="tofu-item-title">{frame.label}</strong>
                <span className="tofu-price-pill">
                  {adminModeActive && adminDirectUnlock ? (
                    <>
                      <Unlock size={11} />
                      <span>{unlocked ? 'Sperren' : 'Freigeben'}</span>
                    </>
                  ) : isActive ? (
                    <>
                      <Check size={11} />
                      <span>Aktiv (ablegen)</span>
                    </>
                  ) : unlocked ? (
                    <span>Ausrüsten</span>
                  ) : (
                    <>
                      <BlackForestTofuIcon size={13} />
                      <span>{frame.cost} Tofu</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 3: NAME COLORS */}
      {tab === 'colors' && (
        <div className="tofu-color-list">
          {NAME_COLORS.map((colorDef) => {
            const unlocked = isNameColorUnlockedForPlayer(
              selectedPlayer,
              colorDef.id
            );
            const isActive = currentNameColorId === colorDef.id;

            return (
              <button
                key={colorDef.id}
                type="button"
                disabled={busy || !selectedPlayer}
                className={`tofu-color-row ${unlocked ? 'owned' : 'locked'} ${
                  isActive ? 'equipped' : ''
                }`}
                onClick={() => handleColorTileClick(colorDef)}
              >
                <div className="tofu-color-left">
                  <span
                    className="tofu-color-swatch"
                    style={{ background: colorDef.swatch }}
                    aria-hidden="true"
                  />
                  <div className="tofu-color-text">
                    <div className="tofu-color-preview-line">
                      <StyledPlayerName
                        name={selectedPlayer?.name || colorDef.label}
                        overrideColorId={colorDef.id}
                        as="strong"
                      />
                      {colorDef.badge && (
                        <span className="tofu-inline-badge">
                          {colorDef.badge}
                        </span>
                      )}
                    </div>
                    <span className="muted-xs">{colorDef.label}</span>
                  </div>
                </div>

                <span className="tofu-price-pill">
                  {adminModeActive && adminDirectUnlock ? (
                    <>
                      <Unlock size={11} />
                      <span>{unlocked ? 'Sperren' : 'Freigeben'}</span>
                    </>
                  ) : isActive ? (
                    <>
                      <Check size={11} />
                      <span>Aktiv</span>
                    </>
                  ) : unlocked ? (
                    <span>Wählen</span>
                  ) : (
                    <>
                      <BlackForestTofuIcon size={13} />
                      <span>{colorDef.cost} Tofu</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 4: FULL DESIGNS (Steampunk 2 Tofu & Cyberpunk 3 Tofu + 10s Live Preview!) */}
      {tab === 'designs' && (
        <div className="stack-sm">
          <p className="muted-xs">
            Designs gelten dauerhaft auf deinem Gerät (inkl. eigener Schrift, Deko &amp; Spiel-Symbole). Gesperrte Designs kannst du bis zu <strong>3× für 10 Sekunden</strong> live testen (danach 20 Min. Pause).
          </p>

          {TOFU_DESIGNS.map((design) => {
            const unlocked = unlockedDesigns.includes(design.id);
            const isPreviewingThis = activePreviewDesignId === design.id;
            const inCooldown = previewCooldownRemainingMs > 0;
            const canPreview =
              !unlocked &&
              Boolean(onStartDesignPreview) &&
              !activePreviewDesignId &&
              !inCooldown &&
              previewRemainingUses > 0;

            return (
              <div
                key={design.id}
                className={`tofu-design-card ${unlocked ? 'owned' : ''}`}
              >
                <div
                  className="tofu-design-banner"
                  style={{ background: design.previewGradient }}
                >
                  <div className="player-ident">
                    <Palette size={17} color="#ffffff" />
                    <strong style={{ color: '#ffffff' }}>{design.label}</strong>
                  </div>
                  <span className="tag tag-gold">
                    {unlocked ? (
                      <>
                        <Crown size={11} /> Freigeschaltet
                      </>
                    ) : (
                      <>
                        <Sparkles size={11} /> {design.cost} Tofu
                      </>
                    )}
                  </span>
                </div>

                <div className="tofu-design-body stack-xs">
                  <strong>{design.subtitle}</strong>
                  <p className="muted-xs" style={{ margin: 0 }}>
                    {design.description}
                  </p>

                  <div className="inline-form">
                    {!unlocked && onStartDesignPreview && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={!canPreview}
                        onClick={() => onStartDesignPreview(design.id)}
                      >
                        {inCooldown ? (
                          <>
                            <Clock size={14} />
                            <span>{formatCooldownMmSs(previewCooldownRemainingMs)}</span>
                          </>
                        ) : isPreviewingThis ? (
                          <>
                            <Eye size={14} />
                            <span>Läuft…</span>
                          </>
                        ) : (
                          <>
                            <Eye size={14} />
                            <span>10s Vorschau ({previewRemainingUses}/3)</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      disabled={busy}
                      onClick={() => handleDesignClick(design)}
                    >
                      {adminModeActive && adminDirectUnlock ? (
                        unlocked ? (
                          <>
                            <Lock size={14} />
                            <span>Admin: Sperren</span>
                          </>
                        ) : (
                          <>
                            <Unlock size={14} />
                            <span>Admin: Freischalten</span>
                          </>
                        )
                      ) : unlocked ? (
                        <>
                          <Check size={14} />
                          <span>Jetzt aktivieren</span>
                        </>
                      ) : (
                        <>
                          <BlackForestTofuIcon size={15} />
                          <span>{design.cost} Tofu</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {feedback && (
        <div
          className={`inline-hint ${
            feedback.type === 'ok' ? 'hint-success' : 'hint-warn'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
};
