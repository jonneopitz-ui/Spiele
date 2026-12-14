import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { LOCAL_WORKSPACE_ID } from '../core/db';
import { generateQrMatrix } from '../core/qrcode';
import {
  buildGroupInviteUrl,
  loadDeviceDisplayName,
  normalizeInviteCode,
  type CloudSyncStatus,
  type SavedGroupEntry,
} from '../core/sync';

interface CloudSyncCardProps {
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
}

function formatSyncTime(ts: number | null): string {
  if (!ts) return 'Noch nicht abgeglichen';
  return new Intl.DateTimeFormat('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(ts));
}

export const CloudSyncCard: React.FC<CloudSyncCardProps> = ({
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
}) => {
  const [panel, setPanel] = useState<'none' | 'join' | 'create' | 'invite'>('none');
  const [joinCode, setJoinCode] = useState('');
  const [groupName, setGroupName] = useState('');
  const [displayName, setDisplayName] = useState(() => loadDeviceDisplayName());
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const activeGroup = useMemo(
    () => savedGroups.find((g) => g.id === activeWorkspaceId) ?? null,
    [savedGroups, activeWorkspaceId]
  );

  // If user opened a #join=... QR/link, auto-open join panel with pre-filled code
  useEffect(() => {
    if (pendingJoinCode) {
      setJoinCode(pendingJoinCode);
      setPanel('join');
      setFeedback({
        type: 'ok',
        text: 'Gruppeneinladung erkannt! Gib kurz deinen Namen ein und tippe auf „Beitreten“.',
      });
    }
  }, [pendingJoinCode]);

  const inviteUrl = useMemo(
    () => (activeGroup?.inviteCode ? buildGroupInviteUrl(activeGroup.inviteCode) : ''),
    [activeGroup?.inviteCode]
  );

  const qrMatrix = useMemo(
    () => (inviteUrl && panel === 'invite' ? generateQrMatrix(inviteUrl) : null),
    [inviteUrl, panel]
  );

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyText = async (text: string, which: 'code' | 'link') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedKey(which);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      setFeedback({
        type: 'err',
        text: 'Konnte nicht automatisch kopiert werden – bitte manuell kopieren.',
      });
    }
  };

  const handleShareInvite = async () => {
    if (!activeGroup?.inviteCode || !inviteUrl) return;
    if (!canNativeShare) {
      await copyText(inviteUrl, 'link');
      return;
    }
    try {
      await navigator.share({
        title: `Spieleblock: ${activeGroup.name}`,
        text: `Tritt unserer Spielgruppe „${activeGroup.name}“ bei (Code: ${activeGroup.inviteCode}):`,
        url: inviteUrl,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      await copyText(inviteUrl, 'link');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !groupName.trim() || !displayName.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onCreateGroup(groupName, displayName);
      setGroupName('');
      setPanel('invite');
      setFeedback({
        type: 'ok',
        text: 'Neue Freundesgruppe erstellt! Teile einfach den Code oder QR-Code am Tisch.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gruppe konnte nicht erstellt werden.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !joinCode.trim() || !displayName.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onJoinGroup(joinCode, displayName);
      setJoinCode('');
      onClearPendingJoinCode();
      setPanel('none');
      setFeedback({
        type: 'ok',
        text: 'Beigetreten! Alle Partien, Spieler:innen und Statistiken der Gruppe werden jetzt live synchronisiert.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Beitritt fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleManualSyncClick = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onManualSync();
      setFeedback({
        type: 'ok',
        text: 'Gruppe ist auf dem neuesten Stand.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Abgleich fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveClick = async () => {
    if (!activeGroup || busy) return;
    if (
      !window.confirm(
        `Spielgruppe „${activeGroup.name}“ auf diesem Gerät verlassen? Deine anderen Gruppen und lokalen Daten bleiben unberührt.`
      )
    ) {
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onLeaveGroup(activeGroup.id);
      setPanel('none');
      setFeedback({
        type: 'ok',
        text: `Gruppe „${activeGroup.name}“ verlassen.`,
      });
    } finally {
      setBusy(false);
    }
  };

  const isLocal = activeWorkspaceId === LOCAL_WORKSPACE_ID;

  return (
    <div className="surface-card stack-md" id="spieleblock-groups-card">
      <div className="section-row-head">
        <div className="player-ident">
          {isLocal ? <CloudOff size={18} /> : <Cloud size={18} />}
          <h3 className="card-title">Spielgruppen &amp; Cloud-Sync</h3>
        </div>
        <span
          className={`tag ${
            syncStatus.state === 'connected'
              ? 'tag-live'
              : syncStatus.state === 'syncing'
              ? 'tag-gold'
              : syncStatus.state === 'error'
              ? 'tag-danger'
              : ''
          }`}
        >
          {syncStatus.state === 'connected'
            ? 'Live-Sync'
            : syncStatus.state === 'syncing'
            ? 'Synchronisiert…'
            : syncStatus.state === 'error'
            ? 'Sync-Fehler'
            : 'Nur lokal'}
        </span>
      </div>

      <p className="muted-xs">
        Wechsle jederzeit zwischen deinem privaten Bereich und verschiedenen Freundesgruppen – jede Gruppe hat komplett eigene Spieler:innen, Partien und Statistiken.
      </p>

      {/* Workspace Switcher List */}
      <div className="group-workspace-list">
        <button
          type="button"
          className={`group-workspace-item ${isLocal ? 'active' : ''}`}
          disabled={busy}
          onClick={() => {
            setPanel('none');
            void onSelectWorkspace(LOCAL_WORKSPACE_ID);
          }}
        >
          <div className="player-ident">
            <Lock size={16} />
            <div className="group-workspace-text">
              <strong>Privat (nur lokal)</strong>
              <span className="muted-xs">Bleibt nur auf diesem Gerät</span>
            </div>
          </div>
          {isLocal && <Check size={16} />}
        </button>

        {savedGroups.map((g) => {
          const isActive = activeWorkspaceId === g.id;
          return (
            <button
              key={g.id}
              type="button"
              className={`group-workspace-item ${isActive ? 'active' : ''}`}
              disabled={busy}
              onClick={() => {
                if (panel === 'invite') setPanel('none');
                void onSelectWorkspace(g.id);
              }}
            >
              <div className="player-ident">
                <Users size={16} />
                <div className="group-workspace-text">
                  <strong>{g.name}</strong>
                  <span className="muted-xs">
                    {isActive
                      ? `Aktiv · ${formatSyncTime(syncStatus.lastSyncedAt)}`
                      : 'Cloud-Freundesgruppe'}
                  </span>
                </div>
              </div>
              {isActive && <Check size={16} />}
            </button>
          );
        })}
      </div>

      {/* Actions for currently active Cloud Group */}
      {activeGroup && (
        <div className="group-active-actions stack-sm">
          <div className="inline-form">
            {activeGroup.inviteCode && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={() =>
                  setPanel((p) => (p === 'invite' ? 'none' : 'invite'))
                }
              >
                <QrCode size={15} />
                <span>{panel === 'invite' ? 'QR ausblenden' : 'Einladen (QR & Code)'}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busy}
              onClick={handleManualSyncClick}
              title="Jetzt abgleichen"
            >
              <RefreshCw size={15} />
              <span>Abgleich</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busy}
              onClick={handleLeaveClick}
              aria-label="Gruppe verlassen"
              title="Gruppe verlassen"
            >
              <LogOut size={15} />
            </button>
          </div>

          {panel === 'invite' && activeGroup.inviteCode && qrMatrix && (
            <div className="group-invite-box stack-sm">
              <div className="section-row-head">
                <span className="field-label" style={{ marginBottom: 0 }}>
                  Einladung für „{activeGroup.name}“
                </span>
                <button
                  type="button"
                  className="mini-icon-btn"
                  onClick={() => setPanel('none')}
                  aria-label="Schließen"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="group-qr-frame">
                <svg
                  viewBox={`0 0 ${qrMatrix.length + 8} ${qrMatrix.length + 8}`}
                  width="176"
                  height="176"
                  shapeRendering="crispEdges"
                  role="img"
                  aria-label={`Einladungs-QR-Code für ${activeGroup.name}`}
                  style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
                >
                  <rect
                    width={qrMatrix.length + 8}
                    height={qrMatrix.length + 8}
                    fill="#ffffff"
                  />
                  {qrMatrix.map((row, r) =>
                    row.map((dark, c) =>
                      dark ? (
                        <rect
                          key={`${r}-${c}`}
                          x={c + 4}
                          y={r + 4}
                          width={1}
                          height={1}
                          fill="#0f172a"
                        />
                      ) : null
                    )
                  )}
                </svg>
                <div className="group-code-pill mono">{activeGroup.inviteCode}</div>
              </div>

              <div className="inline-form">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => copyText(activeGroup.inviteCode!, 'code')}
                >
                  {copiedKey === 'code' ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copiedKey === 'code' ? 'Code kopiert!' : 'Code kopieren'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={handleShareInvite}
                >
                  {copiedKey === 'link' ? <Check size={15} /> : <Share2 size={15} />}
                  <span>
                    {copiedKey === 'link'
                      ? 'Link kopiert!'
                      : canNativeShare
                      ? 'Link teilen'
                      : 'Link kopieren'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Join or Create Buttons */}
      <div className="inline-form">
        <button
          type="button"
          className={`btn btn-sm ${panel === 'join' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ flex: 1 }}
          onClick={() => {
            setFeedback(null);
            setPanel((p) => (p === 'join' ? 'none' : 'join'));
          }}
        >
          <KeyRound size={15} />
          <span>Per Code beitreten</span>
        </button>

        <button
          type="button"
          className={`btn btn-sm ${panel === 'create' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ flex: 1 }}
          onClick={() => {
            setFeedback(null);
            setPanel((p) => (p === 'create' ? 'none' : 'create'));
          }}
        >
          <Plus size={15} />
          <span>Neue Gruppe</span>
        </button>
      </div>

      {/* Join Form */}
      {panel === 'join' && (
        <form className="group-subform stack-sm" onSubmit={handleJoinSubmit}>
          <div className="section-row-head">
            <strong>Einer Spielgruppe beitreten</strong>
            <button
              type="button"
              className="mini-icon-btn"
              onClick={() => {
                setPanel('none');
                onClearPendingJoinCode();
              }}
              aria-label="Schließen"
            >
              <X size={14} />
            </button>
          </div>
          <div className="stack-xs">
            <label className="field-label" htmlFor="join-group-code">
              Gruppen-Code
            </label>
            <input
              id="join-group-code"
              type="text"
              className="input-field mono"
              placeholder="z. B. K7M9-P4X2-R8Q3"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              onBlur={() => {
                if (joinCode.trim()) setJoinCode(normalizeInviteCode(joinCode));
              }}
              disabled={busy}
            />
          </div>
          <div className="stack-xs">
            <label className="field-label" htmlFor="join-display-name">
              Dein Name (für dieses Gerät)
            </label>
            <input
              id="join-display-name"
              type="text"
              className="input-field"
              placeholder="z. B. Jonas"
              maxLength={28}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={busy}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={busy || !joinCode.trim() || !displayName.trim()}
          >
            <Users size={16} />
            <span>{busy ? 'Tritt bei…' : 'Gruppe beitreten'}</span>
          </button>
        </form>
      )}

      {/* Create Group Form */}
      {panel === 'create' && (
        <form className="group-subform stack-sm" onSubmit={handleCreateSubmit}>
          <div className="section-row-head">
            <strong>Neue Freundesgruppe erstellen</strong>
            <button
              type="button"
              className="mini-icon-btn"
              onClick={() => setPanel('none')}
              aria-label="Schließen"
            >
              <X size={14} />
            </button>
          </div>
          <div className="stack-xs">
            <label className="field-label" htmlFor="create-group-name">
              Name der Gruppe
            </label>
            <input
              id="create-group-name"
              type="text"
              className="input-field"
              placeholder="z. B. WG-Spieleabend oder Skatrunde"
              maxLength={36}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              disabled={busy}
            />
          </div>
          <div className="stack-xs">
            <label className="field-label" htmlFor="create-display-name">
              Dein Name (für dieses Gerät)
            </label>
            <input
              id="create-display-name"
              type="text"
              className="input-field"
              placeholder="z. B. Peer"
              maxLength={28}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={busy}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={busy || !groupName.trim() || !displayName.trim()}
          >
            <Plus size={16} />
            <span>{busy ? 'Erstellt…' : 'Gruppe erstellen & Code anzeigen'}</span>
          </button>
        </form>
      )}

      {syncStatus.errorMessage && (
        <div className="inline-hint hint-warn">{syncStatus.errorMessage}</div>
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
