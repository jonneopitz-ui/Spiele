import React, { useState } from 'react';
import {
  Check,
  Clock,
  Eye,
  KeyRound,
  Lock,
  Monitor,
  Palette,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Unlock,
  UserCheck,
  UserCircle2,
  Users,
} from 'lucide-react';
import {
  getDesignStyleLabel,
  isIllustratedDesignStyle,
  type DesignStyle,
} from '../core/cozyTheme';
import {
  COZY_AVATARS,
  COZY_AVATAR_CATEGORIES,
  getPlayerCozyAvatarId,
  isAvatarUnlockedForPlayer,
  pickRandomCozyAvatarId,
  withPlayerCozyAvatar,
  type CozyAvatarCategory,
  type CozyAvatarId,
} from '../core/cozyAvatars';
import { formatCooldownMmSs } from '../core/designPreview';
import {
  clearProfilePinUnlockOnDevice,
  isProfilePinUnlockedOnDevice,
  markProfilePinUnlockedOnDevice,
} from '../core/profile';
import {
  AVATAR_FRAMES,
  NAME_COLORS,
  TOFU_DESIGNS,
  clearPlayerProfilePin,
  equipPlayerFrame,
  equipPlayerNameColor,
  getPlayerActiveFrame,
  getPlayerActiveNameColor,
  getPlayerTofuBalance,
  hasPlayerProfilePin,
  isFrameUnlockedForPlayer,
  isNameColorUnlockedForPlayer,
  isValidProfilePin,
  setPlayerProfilePin,
  verifyPlayerProfilePin,
  type AvatarFrameId,
  type NameColorId,
  type TofuDesignId,
} from '../core/tofuShop';
import type { Player, ThemePreference } from '../core/types';
import { CozyAvatar } from './CozyAvatar';
import { StyledPlayerName } from './StyledPlayerName';
import { BlackForestTofuIcon, TofuShopCard } from './TofuShopCard';

interface ProfileViewProps {
  players: Player[];
  myProfilePlayer: Player | undefined;
  onSelectMyProfile: (player: Player | null) => void;
  onSavePlayer: (player: Player) => Promise<void>;
  themePreference: ThemePreference;
  resolvedTheme: 'dark' | 'light';
  onChangeTheme: (pref: ThemePreference) => void;
  designStyle: DesignStyle;
  onChangeDesignStyle: (style: DesignStyle) => void;
  cozyLights: boolean;
  onToggleCozyLights: (enabled: boolean) => void;
  adminModeActive: boolean;
  unlockedDesigns: TofuDesignId[];
  onUnlockDeviceDesign: (designId: TofuDesignId) => Promise<void>;
  onRevokeDeviceDesign: (designId: TofuDesignId) => Promise<void>;
  onStartDesignPreview: (designId: TofuDesignId) => void;
  previewRemainingUses: number;
  previewCooldownRemainingMs: number;
  activePreviewDesignId: TofuDesignId | null;
  shopHighlightDesigns?: boolean;
  onClearShopHighlight?: () => void;
  onOpenPlayers: () => void;
}

const THEME_PRESETS: readonly {
  id: string;
  style: DesignStyle;
  mode: 'light' | 'dark';
  title: string;
  subtitle: string;
  previewClass: string;
  showBulbs?: boolean;
}[] = [
  {
    id: 'minimal-light',
    style: 'minimal',
    mode: 'light',
    title: 'Minimalistisch',
    subtitle: 'Hell & klar',
    previewClass: 'preview-minimal-light',
  },
  {
    id: 'minimal-dark',
    style: 'minimal',
    mode: 'dark',
    title: 'Minimalistisch',
    subtitle: 'Dunkel & modern',
    previewClass: 'preview-minimal-dark',
  },
  {
    id: 'cozy-light',
    style: 'cozy',
    mode: 'light',
    title: 'Cozy Hell',
    subtitle: 'Pastell & Pflanzen',
    previewClass: 'preview-cozy-light',
  },
  {
    id: 'cozy-dark',
    style: 'cozy',
    mode: 'dark',
    title: 'Cozy Dunkel',
    subtitle: 'Abend & Lichter',
    previewClass: 'preview-cozy-dark',
    showBulbs: true,
  },
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  players,
  myProfilePlayer,
  onSelectMyProfile,
  onSavePlayer,
  themePreference,
  resolvedTheme,
  onChangeTheme,
  designStyle,
  onChangeDesignStyle,
  cozyLights,
  onToggleCozyLights,
  adminModeActive,
  unlockedDesigns,
  onUnlockDeviceDesign,
  onRevokeDeviceDesign,
  onStartDesignPreview,
  previewRemainingUses,
  previewCooldownRemainingMs,
  activePreviewDesignId,
  shopHighlightDesigns = false,
  onClearShopHighlight,
  onOpenPlayers,
}) => {
  const activePlayers = players.filter((p) => !p.archived);
  const [pickingProfile, setPickingProfile] = useState(!myProfilePlayer);
  const [pendingSwitchPlayer, setPendingSwitchPlayer] = useState<Player | null>(
    null
  );
  const [switchPinInput, setSwitchPinInput] = useState('');
  const [switchPinError, setSwitchPinError] = useState<string | null>(null);

  const [pinUnlockInput, setPinUnlockInput] = useState('');
  const [pinUnlockTick, setPinUnlockTick] = useState(0);
  const [showPinEditor, setShowPinEditor] = useState(false);
  const [newPinDraft, setNewPinDraft] = useState('');
  const [confirmPinDraft, setConfirmPinDraft] = useState('');
  const [pinMsg, setPinMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [savingPin, setSavingPin] = useState(false);

  const [shopJumpTab, setShopJumpTab] = useState<
    'avatars' | 'frames' | 'colors' | 'designs' | undefined
  >(undefined);
  const [lookOpen, setLookOpen] = useState(false);
  const [lookTab, setLookTab] = useState<'avatar' | 'frame' | 'color'>('avatar');
  const [avatarCategory, setAvatarCategory] = useState<CozyAvatarCategory>('all');
  const [savingLook, setSavingLook] = useState(false);

  void pinUnlockTick;
  const profileHasPin = hasPlayerProfilePin(myProfilePlayer);
  const profilePinUnlocked =
    adminModeActive || isProfilePinUnlockedOnDevice(myProfilePlayer);
  const isProfilePinLocked = Boolean(
    myProfilePlayer && profileHasPin && !profilePinUnlocked
  );

  const handleSelectPreset = (style: DesignStyle, mode: 'light' | 'dark') => {
    onChangeDesignStyle(style);
    onChangeTheme(mode);
  };

  const handleToggleSystemMode = () => {
    if (themePreference === 'system') {
      onChangeTheme(resolvedTheme);
    } else {
      onChangeTheme('system');
    }
  };

  const jumpToShopTab = (
    targetTab: 'avatars' | 'frames' | 'colors' | 'designs'
  ) => {
    setShopJumpTab(targetTab);
    if (onClearShopHighlight) onClearShopHighlight();
    window.setTimeout(() => {
      document
        .getElementById('spieleblock-tofu-shop')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleJumpToShopDesigns = () => jumpToShopTab('designs');

  const handleEquipMyAvatar = async (avId: CozyAvatarId | undefined) => {
    if (!myProfilePlayer || savingLook || isProfilePinLocked) return;
    setSavingLook(true);
    try {
      await onSavePlayer(withPlayerCozyAvatar(myProfilePlayer, avId));
    } finally {
      setSavingLook(false);
    }
  };

  const handleEquipMyFrame = async (frameId: AvatarFrameId | undefined) => {
    if (!myProfilePlayer || savingLook || isProfilePinLocked) return;
    if (frameId && !isFrameUnlockedForPlayer(myProfilePlayer, frameId)) {
      jumpToShopTab('frames');
      return;
    }
    setSavingLook(true);
    try {
      await onSavePlayer(equipPlayerFrame(myProfilePlayer, frameId));
    } finally {
      setSavingLook(false);
    }
  };

  const handleEquipMyNameColor = async (colorId: NameColorId | undefined) => {
    if (!myProfilePlayer || savingLook || isProfilePinLocked) return;
    if (colorId && !isNameColorUnlockedForPlayer(myProfilePlayer, colorId)) {
      jumpToShopTab('colors');
      return;
    }
    setSavingLook(true);
    try {
      await onSavePlayer(equipPlayerNameColor(myProfilePlayer, colorId));
    } finally {
      setSavingLook(false);
    }
  };

  const handlePickCandidateProfile = (candidate: Player) => {
    setSwitchPinError(null);
    setSwitchPinInput('');
    if (
      !adminModeActive &&
      hasPlayerProfilePin(candidate) &&
      !isProfilePinUnlockedOnDevice(candidate)
    ) {
      setPendingSwitchPlayer(candidate);
      return;
    }
    onSelectMyProfile(candidate);
    setPendingSwitchPlayer(null);
    setPickingProfile(false);
    setPinMsg(null);
  };

  const handleVerifySwitchPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingSwitchPlayer) return;
    if (!verifyPlayerProfilePin(pendingSwitchPlayer, switchPinInput)) {
      setSwitchPinError('Falsche 4-stellige PIN.');
      return;
    }
    markProfilePinUnlockedOnDevice(pendingSwitchPlayer);
    setPinUnlockTick((t) => t + 1);
    onSelectMyProfile(pendingSwitchPlayer);
    setPendingSwitchPlayer(null);
    setSwitchPinInput('');
    setSwitchPinError(null);
    setPickingProfile(false);
  };

  const handleUnlockCurrentPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfilePlayer) return;
    if (!verifyPlayerProfilePin(myProfilePlayer, pinUnlockInput)) {
      setPinMsg({ type: 'err', text: 'Falsche 4-stellige PIN.' });
      return;
    }
    markProfilePinUnlockedOnDevice(myProfilePlayer);
    setPinUnlockInput('');
    setPinUnlockTick((t) => t + 1);
    setPinMsg({
      type: 'ok',
      text: 'Profil auf diesem Gerät entsperrt!',
    });
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfilePlayer || savingPin) return;
    const p1 = newPinDraft.trim();
    const p2 = confirmPinDraft.trim();
    if (!isValidProfilePin(p1)) {
      setPinMsg({ type: 'err', text: 'Bitte genau 4 Ziffern (0–9) eingeben.' });
      return;
    }
    if (p1 !== p2) {
      setPinMsg({ type: 'err', text: 'Die beiden PIN-Eingaben stimmen nicht überein.' });
      return;
    }
    setSavingPin(true);
    setPinMsg(null);
    try {
      const updated = setPlayerProfilePin(myProfilePlayer, p1);
      await onSavePlayer(updated);
      markProfilePinUnlockedOnDevice(updated);
      setPinUnlockTick((t) => t + 1);
      setNewPinDraft('');
      setConfirmPinDraft('');
      setShowPinEditor(false);
      setPinMsg({
        type: 'ok',
        text: '4-stellige Profil-PIN aktiviert! Andere Geräte müssen jetzt deine PIN eingeben.',
      });
    } catch (err) {
      setPinMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'PIN konnte nicht gespeichert werden.',
      });
    } finally {
      setSavingPin(false);
    }
  };

  const handleRemovePin = async () => {
    if (!myProfilePlayer || savingPin) return;
    if (
      !window.confirm(
        `Profil-PIN für ${myProfilePlayer.name} wirklich entfernen?`
      )
    ) {
      return;
    }
    setSavingPin(true);
    setPinMsg(null);
    try {
      const updated = clearPlayerProfilePin(myProfilePlayer);
      await onSavePlayer(updated);
      clearProfilePinUnlockOnDevice(updated);
      setPinUnlockTick((t) => t + 1);
      setShowPinEditor(false);
      setPinMsg({ type: 'ok', text: 'Profil-PIN wurde entfernt.' });
    } finally {
      setSavingPin(false);
    }
  };

  const myBalance = getPlayerTofuBalance(myProfilePlayer);

  return (
    <div className="page-stack">
      <div className="section-row-head">
        <h1 className="page-title" style={{ margin: 0 }}>
          Mein Profil
        </h1>
        {myProfilePlayer && (
          <div className="tofu-balance-badge">
            <BlackForestTofuIcon size={17} />
            <strong className="mono">{myBalance}</strong>
          </div>
        )}
      </div>

      {/* 1. OWN PROFILE IDENTITY & 4-DIGIT PIN PROTECTION */}
      <div className="surface-card stack-md">
        {myProfilePlayer && !pickingProfile ? (
          <>
            <div className="section-row-head">
              <div className="player-ident" style={{ gap: 12 }}>
                <CozyAvatar
                  avatarId={getPlayerCozyAvatarId(myProfilePlayer)}
                  frameId={getPlayerActiveFrame(myProfilePlayer)}
                  fallbackName={myProfilePlayer.name}
                  fallbackColor={myProfilePlayer.color}
                  resolvedTheme={resolvedTheme}
                  size={52}
                />
                <div>
                  <StyledPlayerName
                    player={myProfilePlayer}
                    name={myProfilePlayer.name}
                    as="strong"
                  />
                  <span className="muted-xs block">
                    Guthaben: <strong className="mono">{myBalance}</strong> Black Forest Tofu
                    {profileHasPin ? ' · PIN-geschützt' : ''}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setPickingProfile(true);
                  setPendingSwitchPlayer(null);
                  setSwitchPinError(null);
                }}
              >
                <UserCheck size={14} />
                <span>Wechseln</span>
              </button>
            </div>

            {isProfilePinLocked && (
              <form
                className="stack-xs"
                onSubmit={handleUnlockCurrentPin}
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1.5px solid var(--gold, #f59e0b)',
                  background: 'rgba(245, 158, 11, 0.08)',
                }}
              >
                <div className="player-ident" style={{ gap: 6 }}>
                  <Lock size={15} className="gold-icon" />
                  <strong>Profil-PIN entsperren</strong>
                </div>
                <span className="muted-xs">
                  Gib deine 4-stellige PIN ein, um auf diesem Gerät dein Tofu im Shop zu nutzen.
                </span>
                <div className="inline-form">
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4}"
                    maxLength={4}
                    placeholder="4-stellige PIN"
                    className="input-field mono"
                    value={pinUnlockInput}
                    onChange={(e) =>
                      setPinUnlockInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={pinUnlockInput.length !== 4}
                  >
                    <Unlock size={14} />
                    <span>Entsperren</span>
                  </button>
                </div>
              </form>
            )}

            {!isProfilePinLocked && (
              <div className="stack-xs">
                <div className="theme-toggle-row">
                  <div className="player-ident">
                    <KeyRound size={16} />
                    <div>
                      <div className="theme-preset-title">
                        Profil-PIN (Tofu-Schutz)
                      </div>
                      <div className="theme-preset-sub">
                        {profileHasPin
                          ? '4-stellige PIN aktiv – fremde Handys können dein Tofu nicht ausgeben'
                          : 'Optional: Schütze dein Profil & Tofu mit einer 4-stelligen PIN'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setShowPinEditor((v) => !v);
                      setPinMsg(null);
                      setNewPinDraft('');
                      setConfirmPinDraft('');
                    }}
                  >
                    {showPinEditor
                      ? 'Abbrechen'
                      : profileHasPin
                      ? 'Ändern'
                      : 'Einrichten'}
                  </button>
                </div>

                {showPinEditor && (
                  <form className="stack-xs" onSubmit={(e) => void handleSaveNewPin(e)}>
                    <div className="inline-form">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="Neue PIN (4 Ziffern)"
                        className="input-field mono"
                        value={newPinDraft}
                        onChange={(e) =>
                          setNewPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="Wiederholen"
                        className="input-field mono"
                        value={confirmPinDraft}
                        onChange={(e) =>
                          setConfirmPinDraft(
                            e.target.value.replace(/\D/g, '').slice(0, 4)
                          )
                        }
                      />
                    </div>
                    <div className="inline-form">
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        disabled={
                          savingPin ||
                          newPinDraft.length !== 4 ||
                          confirmPinDraft.length !== 4
                        }
                      >
                        <Check size={14} />
                        <span>PIN speichern</span>
                      </button>
                      {profileHasPin && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={savingPin}
                          onClick={() => void handleRemovePin()}
                        >
                          PIN entfernen
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>
            )}

            {pinMsg && (
              <div
                className={`inline-hint ${
                  pinMsg.type === 'ok' ? 'hint-success' : 'hint-warn'
                }`}
              >
                <span>{pinMsg.text}</span>
              </div>
            )}
          </>
        ) : (
          <div className="stack-sm">
            <div className="section-row-head">
              <div className="player-ident" style={{ gap: 7 }}>
                <UserCircle2 size={18} />
                <strong>Wer bist du auf diesem Gerät?</strong>
              </div>
              {myProfilePlayer && (
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    setPickingProfile(false);
                    setPendingSwitchPlayer(null);
                  }}
                >
                  Abbrechen
                </button>
              )}
            </div>

            <p className="muted-xs" style={{ margin: 0 }}>
              Wähle dein eigenes Profil – es wird oben rechts angezeigt und automatisch über alle Gruppen wiedererkannt. Im Tofu-Shop kannst du damit nur dein eigenes Guthaben ausgeben.
            </p>

            {activePlayers.length === 0 ? (
              <div className="empty-box stack-xs">
                <span>Noch keine Spieler:innen in dieser Gruppe vorhanden.</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onOpenPlayers}
                >
                  <Users size={14} />
                  <span>Spieler:in anlegen</span>
                </button>
              </div>
            ) : pendingSwitchPlayer ? (
              <form className="stack-sm" onSubmit={handleVerifySwitchPin}>
                <div className="player-ident" style={{ gap: 8 }}>
                  <Lock size={16} className="gold-icon" />
                  <span>
                    <strong>{pendingSwitchPlayer.name}</strong> ist PIN-geschützt:
                  </span>
                </div>
                <div className="inline-form">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    autoFocus
                    placeholder="4-stellige PIN"
                    className="input-field mono"
                    value={switchPinInput}
                    onChange={(e) => {
                      setSwitchPinInput(
                        e.target.value.replace(/\D/g, '').slice(0, 4)
                      );
                      setSwitchPinError(null);
                    }}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={switchPinInput.length !== 4}
                  >
                    <Unlock size={14} />
                    <span>Öffnen</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setPendingSwitchPlayer(null)}
                  >
                    Zurück
                  </button>
                </div>
                {switchPinError && (
                  <span className="muted-xs neg-text">{switchPinError}</span>
                )}
              </form>
            ) : (
              <div className="tofu-player-strip">
                {activePlayers.map((p) => {
                  const isCurrent = myProfilePlayer?.id === p.id;
                  const locked =
                    !adminModeActive &&
                    hasPlayerProfilePin(p) &&
                    !isProfilePinUnlockedOnDevice(p);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`tofu-player-pill ${isCurrent ? 'active' : ''}`}
                      onClick={() => handlePickCandidateProfile(p)}
                    >
                      <CozyAvatar
                        avatarId={getPlayerCozyAvatarId(p)}
                        frameId={getPlayerActiveFrame(p)}
                        fallbackName={p.name}
                        fallbackColor={p.color}
                        resolvedTheme={resolvedTheme}
                        size={26}
                      />
                      <StyledPlayerName player={p} name={p.name} />
                      {locked && <Lock size={12} style={{ opacity: 0.78 }} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 1b. MEIN LOOK: ALL 24 FREE PROFILE PICTURES + UNLOCKED FRAMES & COLORS */}
      {myProfilePlayer && !pickingProfile && !isProfilePinLocked && (() => {
        const myAvatarId = getPlayerCozyAvatarId(myProfilePlayer);
        const myFrameId = getPlayerActiveFrame(myProfilePlayer);
        const myNameColorId = getPlayerActiveNameColor(myProfilePlayer);
        const visibleAvatars =
          avatarCategory === 'all'
            ? COZY_AVATARS
            : COZY_AVATARS.filter((a) => a.category === avatarCategory);

        return (
          <div className="surface-card stack-sm">
            <div className="section-row-head">
              <div className="player-ident" style={{ gap: 8 }}>
                <Palette size={17} className="accent-icon" />
                <div>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    Profilbild, Rahmen &amp; Farbe
                  </h3>
                  <span className="muted-xs block">
                    24 kostenlose Profilbilder + deine freigeschalteten Extras
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${lookOpen ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setLookOpen((v) => !v)}
              >
                <span>{lookOpen ? 'Fertig' : 'Ändern'}</span>
              </button>
            </div>

            {lookOpen && (
              <div className="stack-sm">
                <div className="segmented-control">
                  <button
                    type="button"
                    className={lookTab === 'avatar' ? 'active' : ''}
                    onClick={() => setLookTab('avatar')}
                  >
                    Bild ({COZY_AVATARS.length})
                  </button>
                  <button
                    type="button"
                    className={lookTab === 'frame' ? 'active' : ''}
                    onClick={() => setLookTab('frame')}
                  >
                    Rahmen
                  </button>
                  <button
                    type="button"
                    className={lookTab === 'color' ? 'active' : ''}
                    onClick={() => setLookTab('color')}
                  >
                    Namenfarbe
                  </button>
                </div>

                {lookTab === 'avatar' && (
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
                        disabled={savingLook}
                        onClick={() =>
                          void handleEquipMyAvatar(
                            pickRandomCozyAvatarId(myAvatarId, myProfilePlayer)
                          )
                        }
                      >
                        <Shuffle size={15} />
                        <span>Zufälliges Bild</span>
                      </button>

                      {myAvatarId && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={savingLook}
                          onClick={() => void handleEquipMyAvatar(undefined)}
                        >
                          <span>Initialen</span>
                        </button>
                      )}
                    </div>

                    <div className="cozy-avatar-grid">
                      {visibleAvatars.map((av) => {
                        const unlocked = isAvatarUnlockedForPlayer(
                          myProfilePlayer,
                          av.id
                        );
                        const isSelected = myAvatarId === av.id;
                        return (
                          <button
                            key={av.id}
                            type="button"
                            disabled={savingLook}
                            className={`cozy-avatar-tile ${
                              isSelected ? 'active' : ''
                            } ${!unlocked ? 'locked' : ''}`}
                            onClick={() => {
                              if (!unlocked) {
                                jumpToShopTab('avatars');
                                return;
                              }
                              void handleEquipMyAvatar(av.id);
                            }}
                            title={
                              unlocked
                                ? av.label
                                : `${av.label} – im Tofu-Shop für ${av.tofuCost} Tofu`
                            }
                          >
                            <span className="cozy-avatar-tile-pic">
                              <CozyAvatar
                                avatarId={av.id}
                                frameId={isSelected ? myFrameId : undefined}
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
                )}

                {lookTab === 'frame' && (
                  <div className="cozy-avatar-grid">
                    <button
                      type="button"
                      disabled={savingLook}
                      className={`cozy-avatar-tile ${!myFrameId ? 'active' : ''}`}
                      onClick={() => void handleEquipMyFrame(undefined)}
                    >
                      <CozyAvatar
                        avatarId={myAvatarId}
                        fallbackName={myProfilePlayer.name}
                        fallbackColor={myProfilePlayer.color}
                        resolvedTheme={resolvedTheme}
                        size={44}
                      />
                      <span className="cozy-avatar-tile-label">Kein Rahmen</span>
                    </button>
                    {AVATAR_FRAMES.map((frame) => {
                      const unlocked = isFrameUnlockedForPlayer(
                        myProfilePlayer,
                        frame.id
                      );
                      const isSelected = myFrameId === frame.id;
                      return (
                        <button
                          key={frame.id}
                          type="button"
                          disabled={savingLook}
                          className={`cozy-avatar-tile ${
                            isSelected ? 'active' : ''
                          } ${!unlocked ? 'locked' : ''}`}
                          onClick={() => void handleEquipMyFrame(frame.id)}
                        >
                          <span className="cozy-avatar-tile-pic">
                            <CozyAvatar
                              avatarId={myAvatarId ?? 'frosch'}
                              frameId={frame.id}
                              fallbackName={myProfilePlayer.name}
                              fallbackColor={myProfilePlayer.color}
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
                )}

                {lookTab === 'color' && (
                  <div className="tofu-color-list">
                    <button
                      type="button"
                      disabled={savingLook}
                      className={`tofu-color-row owned ${
                        !myNameColorId ? 'equipped' : ''
                      }`}
                      onClick={() => void handleEquipMyNameColor(undefined)}
                    >
                      <div className="tofu-color-left">
                        <span
                          className="tofu-color-swatch"
                          style={{ background: myProfilePlayer.color }}
                        />
                        <strong style={{ color: myProfilePlayer.color }}>
                          {myProfilePlayer.name} (Basis-Farbe)
                        </strong>
                      </div>
                      {!myNameColorId && <Check size={15} />}
                    </button>

                    {NAME_COLORS.map((cDef) => {
                      const unlocked = isNameColorUnlockedForPlayer(
                        myProfilePlayer,
                        cDef.id
                      );
                      const isSelected = myNameColorId === cDef.id;
                      return (
                        <button
                          key={cDef.id}
                          type="button"
                          disabled={savingLook}
                          className={`tofu-color-row ${
                            unlocked ? 'owned' : 'locked'
                          } ${isSelected ? 'equipped' : ''}`}
                          onClick={() => void handleEquipMyNameColor(cDef.id)}
                        >
                          <div className="tofu-color-left">
                            <span
                              className="tofu-color-swatch"
                              style={{ background: cDef.swatch }}
                            />
                            <StyledPlayerName
                              name={myProfilePlayer.name}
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
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* 2. APP-DESIGN & ERSCHEINUNGSBILD */}
      <div className="surface-card stack-md">
        <div className="section-row-head">
          <h3 className="card-title">Erscheinungsbild &amp; Design</h3>
          <span className="muted-xs">
            {getDesignStyleLabel(designStyle)} ·{' '}
            {designStyle === 'steampunk'
              ? resolvedTheme === 'dark'
                ? 'Werkstatt'
                : 'Hextech'
              : designStyle === 'cyberpunk'
              ? resolvedTheme === 'dark'
                ? 'Night-City'
                : 'Daylight-HUD'
              : resolvedTheme === 'dark'
              ? 'Dunkel'
              : 'Hell'}
          </span>
        </div>

        <div className="theme-preset-grid">
          {THEME_PRESETS.map((preset) => {
            const isSelected =
              designStyle === preset.style &&
              (themePreference === preset.mode ||
                (themePreference === 'system' && resolvedTheme === preset.mode));
            return (
              <button
                key={preset.id}
                type="button"
                className={`theme-preset-card ${isSelected ? 'active' : ''}`}
                onClick={() => handleSelectPreset(preset.style, preset.mode)}
              >
                <div className={`theme-preset-preview ${preset.previewClass}`}>
                  {preset.showBulbs && (
                    <div className="preview-cozy-bulbs" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                  )}
                  <div className="theme-preset-mini-bar" />
                  <div className="theme-preset-mini-row">
                    <div className="theme-preset-mini-pill" />
                    <div className="theme-preset-mini-dot" />
                  </div>
                </div>
                <div className="theme-preset-meta">
                  <div>
                    <div className="theme-preset-title">{preset.title}</div>
                    <div className="theme-preset-sub">{preset.subtitle}</div>
                  </div>
                  {isSelected && <Check size={16} />}
                </div>
              </button>
            );
          })}
        </div>

        <div className="stack-xs">
          <div className="section-row-head">
            <span className="field-label" style={{ marginBottom: 0 }}>
              Spezial-Designs (Black-Forest-Tofu-Shop)
            </span>
            {previewCooldownRemainingMs > 0 ? (
              <span className="muted-xs mono">
                Vorschau in {formatCooldownMmSs(previewCooldownRemainingMs)}
              </span>
            ) : (
              <span className="muted-xs">
                10s-Vorschau: {previewRemainingUses}/3 frei
              </span>
            )}
          </div>

          <div className="theme-preset-grid">
            {TOFU_DESIGNS.map((design) => {
              const unlocked = unlockedDesigns.includes(design.id);
              const isSelected = designStyle === design.id;
              const isPreviewing = activePreviewDesignId === design.id;
              const inCooldown = previewCooldownRemainingMs > 0;
              const canPreview =
                !unlocked &&
                !activePreviewDesignId &&
                !inCooldown &&
                previewRemainingUses > 0;

              return (
                <div
                  key={design.id}
                  className={`theme-preset-card premium-preset-card ${
                    isSelected ? 'active' : ''
                  } ${!unlocked ? 'locked' : ''}`}
                >
                  <button
                    type="button"
                    className="premium-preset-click-area"
                    onClick={() => {
                      if (unlocked) {
                        handleSelectPreset(design.id, 'dark');
                      } else if (canPreview) {
                        onStartDesignPreview(design.id);
                      } else {
                        handleJumpToShopDesigns();
                      }
                    }}
                  >
                    <div
                      className={`theme-preset-preview preview-${design.id}`}
                    >
                      {design.id === 'steampunk' ? (
                        <div className="preview-sp-gears" aria-hidden="true">
                          <span />
                          <span />
                        </div>
                      ) : (
                        <div className="preview-cp-neon" aria-hidden="true" />
                      )}
                      <div className="theme-preset-mini-bar" />
                      <div className="theme-preset-mini-row">
                        <div className="theme-preset-mini-pill" />
                        <div className="theme-preset-mini-dot" />
                      </div>
                    </div>

                    <div className="theme-preset-meta">
                      <div>
                        <div className="theme-preset-title">
                          {design.id === 'steampunk' ? 'Steampunk' : 'Cyberpunk'}
                        </div>
                        <div className="theme-preset-sub">
                          {unlocked
                            ? design.id === 'steampunk'
                              ? 'Werkstatt & Hextech'
                              : 'Night-City & Daylight-HUD'
                            : `${design.cost} Black Forest Tofu`}
                        </div>
                      </div>
                      {isSelected ? (
                        <Check size={16} />
                      ) : !unlocked ? (
                        <Lock size={14} className="muted-icon" />
                      ) : null}
                    </div>
                  </button>

                  {!unlocked && (
                    <div className="premium-preset-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1, minHeight: 30, padding: '4px 6px', fontSize: '0.72rem' }}
                        disabled={!canPreview}
                        onClick={() => onStartDesignPreview(design.id)}
                      >
                        {inCooldown ? (
                          <>
                            <Clock size={12} />
                            <span>{formatCooldownMmSs(previewCooldownRemainingMs)}</span>
                          </>
                        ) : isPreviewing ? (
                          <>
                            <Eye size={12} />
                            <span>Läuft…</span>
                          </>
                        ) : (
                          <>
                            <Eye size={12} />
                            <span>10s Test</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ minHeight: 30, padding: '4px 8px', fontSize: '0.72rem' }}
                        onClick={handleJumpToShopDesigns}
                      >
                        <span>Shop</span>
                      </button>
                    </div>
                  )}

                  {unlocked && (
                    <div className="premium-preset-actions">
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          isSelected && resolvedTheme === 'dark'
                            ? 'btn-primary'
                            : 'btn-secondary'
                        }`}
                        style={{ flex: 1, minHeight: 28, padding: '3px 5px', fontSize: '0.69rem' }}
                        onClick={() => handleSelectPreset(design.id, 'dark')}
                      >
                        <span>
                          {design.id === 'steampunk' ? 'Werkstatt' : 'Night-City'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          isSelected && resolvedTheme === 'light'
                            ? 'btn-primary'
                            : 'btn-secondary'
                        }`}
                        style={{ flex: 1, minHeight: 28, padding: '3px 5px', fontSize: '0.69rem' }}
                        onClick={() => handleSelectPreset(design.id, 'light')}
                      >
                        <span>
                          {design.id === 'steampunk' ? 'Hextech' : 'Daylight'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="theme-toggle-row">
          <div className="player-ident">
            <Monitor size={16} />
            <div>
              <div className="theme-preset-title">Automatisch (System)</div>
              <div className="theme-preset-sub">
                Wechselt im gewählten Stil mit deinem Gerät zwischen Hell &amp; Dunkel
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={themePreference === 'system'}
            aria-label="Automatisch nach Systemeinstellung wechseln"
            className={`theme-switch-btn ${themePreference === 'system' ? 'on' : ''}`}
            onClick={handleToggleSystemMode}
          >
            <span className="theme-switch-thumb" />
          </button>
        </div>

        {isIllustratedDesignStyle(designStyle) && (
          <div className="theme-toggle-row">
            <div className="player-ident">
              <Sparkles size={16} />
              <div>
                <div className="theme-preset-title">Theme-Deko &amp; Effekte</div>
                <div className="theme-preset-sub">
                  {designStyle === 'steampunk'
                    ? 'Werkstatt-Zahnräder & Hextech-Kristalle, klickbare Ecken & Besucher'
                    : designStyle === 'cyberpunk'
                    ? 'Neon-HUD & Daylight-Telemetrie, klickbare Ecken, Drohnen & Cyber-Katze'
                    : 'Lichterkette, Lampe & Glühwürmchen im Dunkeln · Wolken & Pflanzen im Hellen'}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={cozyLights}
              aria-label="Theme-Deko ein- oder ausschalten"
              className={`theme-switch-btn ${cozyLights ? 'on' : ''}`}
              onClick={() => onToggleCozyLights(!cozyLights)}
            >
              <span className="theme-switch-thumb" />
            </button>
          </div>
        )}
      </div>

      {/* 3. INTEGRATED BLACK-FOREST-TOFU-SHOP (Locked to own profile unless Admin Mode!) */}
      <TofuShopCard
        players={players}
        resolvedTheme={resolvedTheme}
        adminModeActive={adminModeActive}
        unlockedDesigns={unlockedDesigns}
        lockedPlayerId={adminModeActive ? undefined : myProfilePlayer?.id ?? null}
        pinLocked={isProfilePinLocked}
        initialPlayerId={myProfilePlayer?.id ?? null}
        initialTab={shopHighlightDesigns ? 'designs' : shopJumpTab}
        onSavePlayer={onSavePlayer}
        onUnlockDeviceDesign={onUnlockDeviceDesign}
        onRevokeDeviceDesign={onRevokeDeviceDesign}
        onActivateDesign={(designId) => handleSelectPreset(designId, 'dark')}
        onStartDesignPreview={onStartDesignPreview}
        previewRemainingUses={previewRemainingUses}
        previewCooldownRemainingMs={previewCooldownRemainingMs}
        activePreviewDesignId={activePreviewDesignId}
      />

      {/* Admin-only quick PIN reset helper */}
      {adminModeActive && activePlayers.some((p) => hasPlayerProfilePin(p)) && (
        <div className="surface-card stack-xs">
          <div className="player-ident" style={{ gap: 6 }}>
            <ShieldCheck size={15} />
            <strong>Admin: Profil-PINs zurücksetzen</strong>
          </div>
          <div className="chip-row">
            {activePlayers
              .filter((p) => hasPlayerProfilePin(p))
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    if (
                      window.confirm(`Profil-PIN von ${p.name} als Admin entfernen?`)
                    ) {
                      const updated = clearPlayerProfilePin(p);
                      await onSavePlayer(updated);
                      clearProfilePinUnlockOnDevice(updated);
                      setPinUnlockTick((t) => t + 1);
                    }
                  }}
                >
                  <Unlock size={12} />
                  <span>{p.name} entsperren</span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
