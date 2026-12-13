import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import {
  loginToCloudGroup,
  logoutFromCloudGroup,
  type CloudSyncStatus,
} from '../core/sync';

interface CloudSyncCardProps {
  syncStatus: CloudSyncStatus;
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
  syncStatus,
  onManualSync,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const isConnected =
    syncStatus.state === 'connected' || syncStatus.state === 'syncing';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await loginToCloudGroup(password);
      setPassword('');
      setFeedback({
        type: 'ok',
        text: 'Verbunden! Deine Spielstände und Statistiken werden jetzt live synchronisiert.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Verbindung zur Spielgruppe fehlgeschlagen.',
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
        text: 'Alle Spieler:innen, Partien und Statistiken sind auf dem neuesten Stand.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Abgleich fehlgeschlagen.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (
      !window.confirm(
        'Cloud-Sync auf diesem Gerät trennen? Deine bereits geladenen Daten bleiben lokal erhalten.'
      )
    ) {
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await logoutFromCloudGroup();
      setFeedback({
        type: 'ok',
        text: 'Cloud-Sync getrennt. Die App arbeitet jetzt wieder rein lokal.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="surface-card stack-md">
      <div className="section-row-head">
        <div className="player-ident">
          {isConnected ? <Cloud size={18} /> : <CloudOff size={18} />}
          <h3 className="card-title">Gemeinsame Spielgruppe (Cloud)</h3>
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
            ? 'Live-Sync aktiv'
            : syncStatus.state === 'syncing'
            ? 'Synchronisiert…'
            : syncStatus.state === 'error'
            ? 'Sync-Fehler'
            : 'Nur lokal'}
        </span>
      </div>

      {!isConnected ? (
        <>
          <p className="muted-xs">
            Ohne Anmeldung bleibt alles privat auf diesem Gerät. Mit eurem Gruppen-Passwort werden alle Partien, Spieler:innen und Statistiken automatisch in Echtzeit zwischen allen verbundenen Geräten synchronisiert.
          </p>

          <form onSubmit={handleLogin} className="stack-sm">
            <div className="inline-form">
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                style={{ flex: 1 }}
                placeholder="Gruppen-Passwort eingeben…"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={
                  showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'
                }
                title={showPassword ? 'Verbergen' : 'Anzeigen'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={!password.trim() || busy}
            >
              <Lock size={17} />
              <span>
                {busy ? 'Verbindet…' : 'Mit Spielgruppe verbinden'}
              </span>
            </button>
          </form>
        </>
      ) : (
        <>
          <p className="muted-xs">
            Verbunden als <strong>{syncStatus.connectedEmail}</strong> · Letzter Abgleich:{' '}
            <strong>{formatSyncTime(syncStatus.lastSyncedAt)}</strong>. Änderungen auf anderen Geräten erscheinen automatisch und aktualisieren die Gesamt-Statistik live.
          </p>

          <div className="inline-form">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              disabled={busy}
              onClick={handleManualSyncClick}
            >
              <RefreshCw size={16} />
              <span>{busy ? 'Gleicht ab…' : 'Jetzt abgleichen'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              disabled={busy}
              onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>Trennen</span>
            </button>
          </div>
        </>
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
