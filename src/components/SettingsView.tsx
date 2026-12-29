import React, { useRef, useState } from 'react';
import {
  Download,
  ShieldCheck,
  Upload,
  UserCircle2,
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
import { CardDeckShowcase } from '../core/cardEngine';
import { CloudSyncCard } from './CloudSyncCard';
import { GAME_ICON_SHOWCASE, GameIcon } from './GameIcon';
import { ShareAppCard } from './ShareAppCard';
import { SuperAdminCard } from './SuperAdminCard';

interface SettingsViewProps {
  resolvedTheme: 'dark' | 'light';
  designStyle: DesignStyle;
  onDataImported: () => Promise<void>;
  matchesCount: number;
  playersCount: number;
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
  onOpenProfile: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  resolvedTheme,
  designStyle,
  onDataImported,
  matchesCount,
  playersCount,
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
  onOpenProfile,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const activeGroup = savedGroups.find((g) => g.id === activeWorkspaceId);
  const isLocal = activeWorkspaceId === LOCAL_WORKSPACE_ID;

  const handleExport = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const payload = await exportBackup(activeWorkspaceId);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      const groupSlug = isLocal
        ? 'privat'
        : (activeGroup?.name ?? 'gruppe')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'gruppe';
      a.href = url;
      a.download = `spieleblock-${groupSlug}-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMessage({
        type: 'ok',
        text: `Backup (${isLocal ? 'Privat' : activeGroup?.name ?? 'Gruppe'}) exportiert (${payload.players.length} Spieler:innen, ${payload.matches.length} Partien).`,
      });
    } catch {
      setStatusMessage({ type: 'err', text: 'Export fehlgeschlagen.' });
    } finally {
      setBusy(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    setStatusMessage(null);
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!validateBackupPayload(parsed)) {
        setStatusMessage({
          type: 'err',
          text: 'Ungültige Backup-Datei. Bitte wähle eine Spieleblock-JSON-Datei.',
        });
        return;
      }

      const mode = window.confirm(
        `Backup enthält ${parsed.players.length} Spieler:innen und ${parsed.matches.length} Partien.\n\nOK = Zusammenführen (Merge)\nAbbrechen = Nur lokal abbrechen (nichts verändern)`
      );
      if (!mode) return;

      const result = await importBackup(parsed, 'merge', activeWorkspaceId);
      await onDataImported();
      setStatusMessage({
        type: 'ok',
        text: `Import erfolgreich: ${result.players} Spieler:innen & ${result.matches} Partien zusammengeführt.`,
      });
    } catch {
      setStatusMessage({
        type: 'err',
        text: 'Backup konnte nicht gelesen oder importiert werden.',
      });
    } finally {
      setBusy(false);
    }
  };

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  return (
    <div className="page-stack">
      <h1 className="page-title">Einstellungen</h1>

      <div className="surface-card">
        <div className="section-row-head">
          <div className="player-ident" style={{ gap: 9 }}>
            <UserCircle2 size={20} className="accent-icon" />
            <div>
              <strong>Profil, Design &amp; Tofu-Shop</strong>
              <span className="muted-xs block">
                Eigenes Profil, PIN-Schutz, App-Designs &amp; Shop findest du oben rechts unter „Profil“.
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenProfile}
          >
            Öffnen
          </button>
        </div>
      </div>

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

      <div className="surface-card stack-md">
        <div className="section-row-head">
          <h3 className="card-title">Backup &amp; Datensicherung</h3>
          <span className="tag">{isLocal ? 'Privat' : activeGroup?.name ?? 'Gruppe'}</span>
        </div>
        <p className="muted-sm">
          Exportiere oder importiere die Daten des aktuell gewählten Bereichs als JSON-Datei.
          Aktuell: <strong>{playersCount}</strong> Spieler:innen und{' '}
          <strong>{matchesCount}</strong> Partien.
        </p>

        <div className="inline-form">
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={busy}
            onClick={() => void handleExport()}
          >
            <Download size={16} />
            <span>Exportieren</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ flex: 1 }}
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} />
            <span>Importieren</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(e) => void handleFileSelected(e)}
          />
        </div>

        {statusMessage && (
          <div
            className={`inline-hint ${
              statusMessage.type === 'ok' ? 'hint-success' : 'hint-warn'
            }`}
          >
            <span>{statusMessage.text}</span>
          </div>
        )}
      </div>

      <ShareAppCard />

      {/* Admin-only Developer / Design Previews (Hidden for regular players!) */}
      {adminModeActive && (
        <div className="stack-md">
          <CardDeckShowcase />

          <div className="surface-card stack-xs">
            <div className="section-row-head">
              <span className="player-ident" style={{ gap: 6 }}>
                <ShieldCheck size={15} />
                <strong>Admin: Spiel-Symbole (Vorschau)</strong>
              </span>
              <span className="tag tag-gold">Admin</span>
            </div>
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
        </div>
      )}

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

      <div className="surface-card stack-xs">
        <div className="section-row-head">
          <h3 className="card-title">PWA-Status</h3>
          <span className={`tag ${isOnline ? 'tag-live' : 'tag-gold'}`}>
            {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
            {isOnline ? 'Online' : 'Offline-Betrieb'}
          </span>
        </div>
        <p className="muted-xs">
          Spieleblock v2.6.0 · Profil mit PIN-Schutz &amp; Tofu-Shop, Digitales Skat, Doppelkopf, Wizard, Dalmuti &amp; Flip 7, Activity, Codenames, Werwolf &amp; 7 Wonders.
        </p>
      </div>
    </div>
  );
};
