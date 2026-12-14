import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Monitor,
  Sparkles,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { DesignStyle } from '../core/cozyTheme';
import {
  LOCAL_WORKSPACE_ID,
  exportBackup,
  importBackup,
  validateBackupPayload,
} from '../core/db';
import type { CloudSyncStatus, SavedGroupEntry } from '../core/sync';
import type { TofuDesignId } from '../core/tofuShop';
import type { Player, ThemePreference } from '../core/types';
import { CloudSyncCard } from './CloudSyncCard';
import { CozyAvatar } from './CozyAvatar';
import { GAME_ICON_SHOWCASE, GameIcon } from './GameIcon';
import { ShareAppCard } from './ShareAppCard';
import { SuperAdminCard } from './SuperAdminCard';
import { TofuShopCard } from './TofuShopCard';

interface SettingsViewProps {
  themePreference: ThemePreference;
  resolvedTheme: 'dark' | 'light';
  onChangeTheme: (pref: ThemePreference) => void;
  designStyle: DesignStyle;
  onChangeDesignStyle: (style: DesignStyle) => void;
  cozyLights: boolean;
  onToggleCozyLights: (enabled: boolean) => void;
  onDataImported: () => Promise<void>;
  matchesCount: number;
  playersCount: number;
  players: Player[];
  onSavePlayer: (player: Player) => Promise<void>;
  unlockedDesigns: TofuDesignId[];
  onUnlockDeviceDesign: (designId: TofuDesignId) => Promise<void>;
  onRevokeDeviceDesign: (designId: TofuDesignId) => Promise<void>;
  activeWorkspaceId: string;
  savedGroups: SavedGroupEntry[];
  syncStatus: CloudSyncStatus;
  pendingJoinCode: string | null;
  onClearPendingJoinCode: () => void;
  onSelectWorkspace: (workspaceId: string) => Promise<void>;
  onCreateGroup: (groupName: string, displayName: string) => Promise<void>;
  onJoinGroup: (inviteCode: string, displayName: string) => Promise<void>;
  onLeaveGroup: (groupId: string) => Promise<void>;
  onManualSync: () => Promise<void>;
  isAdminAccount: boolean;
  adminModeActive: boolean;
  adminEmail: string | null;
  onAdminLoginSuccess: (email: string | null) => Promise<void>;
  onAdminModeActivated: () => void;
  onAdminModeDeactivated: () => void;
  onAdminLoggedOut: () => Promise<void>;
  onAdminOpenGroup: (group: SavedGroupEntry) => Promise<void>;
  onAdminGroupDeleted: (groupId: string) => Promise<void>;
  onAdminGroupUpdated: (
    groupId: string,
    patch: { name?: string; inviteCode?: string }
  ) => void;
  onOpenPlayers?: () => void;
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

export const SettingsView: React.FC<SettingsViewProps> = ({
  themePreference,
  resolvedTheme,
  onChangeTheme,
  designStyle,
  onChangeDesignStyle,
  cozyLights,
  onToggleCozyLights,
  onDataImported,
  matchesCount,
  playersCount,
  players,
  onSavePlayer,
  unlockedDesigns,
  onUnlockDeviceDesign,
  onRevokeDeviceDesign,
  activeWorkspaceId,
  savedGroups,
  syncStatus,
  pendingJoinCode,
  onClearPendingJoinCode,
  onSelectWorkspace,
  onCreateGroup,
  onJoinGroup,
  onLeaveGroup,
  onManualSync,
  isAdminAccount,
  adminModeActive,
  adminEmail,
  onAdminLoginSuccess,
  onAdminModeActivated,
  onAdminModeDeactivated,
  onAdminLoggedOut,
  onAdminOpenGroup,
  onAdminGroupDeleted,
  onAdminGroupUpdated,
  onOpenPlayers,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  const activeGroupName =
    activeWorkspaceId === LOCAL_WORKSPACE_ID
      ? 'Privat (nur lokal)'
      : savedGroups.find((g) => g.id === activeWorkspaceId)?.name ?? 'Aktive Gruppe';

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

  const handleExport = async () => {
    try {
      const payload = await exportBackup(activeWorkspaceId);
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      const slug = activeGroupName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      a.href = url;
      a.download = `spieleblock-${slug || 'backup'}-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'ok',
        text: `Backup für „${activeGroupName}“ exportiert (${payload.players.length} ${payload.players.length === 1 ? 'Spieler:in' : 'Spieler:innen'}, ${payload.matches.length} ${payload.matches.length === 1 ? 'Partie' : 'Partien'}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Export fehlgeschlagen.',
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const validated = validateBackupPayload(raw);

      if (
        importMode === 'replace' &&
        !window.confirm(
          `Alle bisherigen Daten in „${activeGroupName}“ werden durch das Backup ersetzt. Fortfahren?`
        )
      ) {
        return;
      }

      const res = await importBackup(validated, importMode, activeWorkspaceId);
      await onDataImported();
      setFeedback({
        type: 'ok',
        text: `Import in „${activeGroupName}“ erfolgreich (${res.playersCount} ${res.playersCount === 1 ? 'Spieler:in' : 'Spieler:innen'}, ${res.matchesCount} ${res.matchesCount === 1 ? 'Partie' : 'Partien'}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Import fehlgeschlagen.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="page-stack">
      <h1 className="page-title">Optionen</h1>

      {/* Multi-Group Switcher, Create, Join & Invite QR */}
      <CloudSyncCard
        activeWorkspaceId={activeWorkspaceId}
        savedGroups={savedGroups}
        syncStatus={syncStatus}
        pendingJoinCode={pendingJoinCode}
        onClearPendingJoinCode={onClearPendingJoinCode}
        onSelectWorkspace={onSelectWorkspace}
        onCreateGroup={onCreateGroup}
        onJoinGroup={onJoinGroup}
        onLeaveGroup={onLeaveGroup}
        onManualSync={onManualSync}
      />

      {/* Theme & Design Style */}
      <div className="surface-card stack-md">
        <div className="section-row-head">
          <h3 className="card-title">Erscheinungsbild</h3>
          <span className="muted-xs">
            {designStyle === 'cozy' ? 'Cozy' : 'Minimalistisch'} ·{' '}
            {resolvedTheme === 'dark' ? 'Dunkel' : 'Hell'}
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
          <span className="field-label">Spiel-Symbole im gewählten Stil</span>
          <div className="game-icon-showcase-row">
            {GAME_ICON_SHOWCASE.map((item) => (
              <div key={item.id} className="game-icon-showcase-item">
                <GameIcon
                  gameId={item.id}
                  designStyle={designStyle}
                  resolvedTheme={resolvedTheme}
                  size={34}
                />
                <span className="game-icon-showcase-label">{item.label}</span>
              </div>
            ))}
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

        {designStyle === 'cozy' && (
          <div className="cozy-settings-avatar-teaser stack-xs">
            <div className="section-row-head">
              <span className="field-label">Cozy- & Tofu-Shop-Profilbilder (35 Stück)</span>
              {onOpenPlayers && (
                <button
                  type="button"
                  className="text-btn"
                  onClick={onOpenPlayers}
                >
                  Zuweisen →
                </button>
              )}
            </div>
            <div className="cozy-teaser-avatars" aria-hidden="true">
              {(['fliegenpilz', 'mango', 'kiwi', 'birne', 'stein', 'otter'] as const).map(
                (avId) => (
                  <CozyAvatar
                    key={avId}
                    avatarId={avId}
                    resolvedTheme={resolvedTheme}
                    size={36}
                  />
                )
              )}
            </div>
          </div>
        )}

        {designStyle === 'cozy' && (
          <div className="theme-toggle-row">
            <div className="player-ident">
              <Sparkles size={16} />
              <div>
                <div className="theme-preset-title">Cozy-Deko &amp; Lichter</div>
                <div className="theme-preset-sub">
                  Lichterkette, Lampe &amp; Glühwürmchen im Dunkeln · Wolken, Pflanzen &amp; Funkeln im Hellen
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={cozyLights}
              aria-label="Cozy-Deko und Lichter ein- oder ausschalten"
              className={`theme-switch-btn ${cozyLights ? 'on' : ''}`}
              onClick={() => onToggleCozyLights(!cozyLights)}
            >
              <span className="theme-switch-thumb" />
            </button>
          </div>
        )}

        <p className="muted-xs">
          Tipp: Mit dem Mond-/Sonne-Symbol oben rechts wechselst du jederzeit schnell zwischen Hell und Dunkel innerhalb deines gewählten Stils.
        </p>
      </div>

      {/* Black-Forest-Tofu-Shop */}
      <TofuShopCard
        players={players}
        resolvedTheme={resolvedTheme}
        adminModeActive={adminModeActive}
        unlockedDesigns={unlockedDesigns}
        onSavePlayer={onSavePlayer}
        onUnlockDeviceDesign={onUnlockDeviceDesign}
        onRevokeDeviceDesign={onRevokeDeviceDesign}
      />

      {/* JSON Backup & Restore (scoped to active workspace) */}
      <div className="surface-card stack-md">
        <div>
          <h3 className="card-title">Backup &amp; Datensicherung</h3>
          <p className="muted-xs">
            Aktiver Bereich: <strong>{activeGroupName}</strong>. Alle Daten liegen offline in deinem Browser und werden in Cloud-Gruppen live synchronisiert.
          </p>
        </div>

        <div className="kpi-grid two-col">
          <div className="kpi-card">
            <span className="muted-xs">Gespeicherte Spieler:innen</span>
            <strong className="kpi-val mono">{playersCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted-xs">Gespeicherte Partien</span>
            <strong className="kpi-val mono">{matchesCount}</strong>
          </div>
        </div>

        <button type="button" className="btn btn-primary btn-full" onClick={handleExport}>
          <Download size={18} />
          <span>JSON-Backup herunterladen</span>
        </button>

        <hr className="divider" />

        <div className="stack-xs">
          <span className="field-label">Import-Modus</span>
          <div className="segmented-control">
            <button
              type="button"
              className={importMode === 'merge' ? 'active' : ''}
              onClick={() => setImportMode('merge')}
            >
              Zusammenführen
            </button>
            <button
              type="button"
              className={importMode === 'replace' ? 'active' : ''}
              onClick={() => setImportMode('replace')}
            >
              Alles ersetzen
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn btn-secondary btn-full"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={18} />
          <span>JSON-Backup importieren</span>
        </button>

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

      {/* Share App with neutral QR Code */}
      <ShareAppCard />

      {/* Super-Admin Panel (discreetly collapsed unless signed in as Super-Admin) */}
      <SuperAdminCard
        isAdminAccount={isAdminAccount}
        adminModeActive={adminModeActive}
        adminEmail={adminEmail}
        activeWorkspaceId={activeWorkspaceId}
        onAdminLoginSuccess={onAdminLoginSuccess}
        onAdminModeActivated={onAdminModeActivated}
        onAdminModeDeactivated={onAdminModeDeactivated}
        onAdminLoggedOut={onAdminLoggedOut}
        onAdminOpenGroup={onAdminOpenGroup}
        onAdminGroupDeleted={onAdminGroupDeleted}
        onAdminGroupUpdated={onAdminGroupUpdated}
      />

      {/* App Status */}
      <div className="surface-card stack-xs">
        <div className="section-row-head">
          <h3 className="card-title">PWA-Status</h3>
          <span className={`tag ${isOnline ? 'tag-live' : 'tag-gold'}`}>
            {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
            {isOnline ? 'Online' : 'Offline-Betrieb'}
          </span>
        </div>
        <p className="muted-xs">
          Spieleblock v2.0.2 · Black-Forest-Tofu-Shop, Rahmen, Namenfarben & Premium-Avatare &amp; Cozy-Design (Flip 7, Flip 7 echt fies, Der/Die Große Dalmuti, Skat &amp; Doppelkopf).
        </p>
      </div>
    </div>
  );
};
