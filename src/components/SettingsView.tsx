import React, { useRef, useState } from 'react';
import {
  Download,
  Monitor,
  Moon,
  Sun,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  exportBackup,
  importBackup,
  validateBackupPayload,
} from '../core/db';
import type { CloudSyncStatus } from '../core/sync';
import type { ThemePreference } from '../core/types';
import { CloudSyncCard } from './CloudSyncCard';
import { ShareAppCard } from './ShareAppCard';

interface SettingsViewProps {
  themePreference: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  onDataImported: () => Promise<void>;
  matchesCount: number;
  playersCount: number;
  syncStatus: CloudSyncStatus;
  onManualSync: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  themePreference,
  onChangeTheme,
  onDataImported,
  matchesCount,
  playersCount,
  syncStatus,
  onManualSync,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  const handleExport = async () => {
    try {
      const payload = await exportBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `spieleblock-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'ok',
        text: `Backup exportiert (${payload.players.length} ${payload.players.length === 1 ? 'Spieler:in' : 'Spieler:innen'}, ${payload.matches.length} ${payload.matches.length === 1 ? 'Partie' : 'Partien'}).`,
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
          'Alle bisherigen lokalen Daten werden durch das Backup ersetzt. Fortfahren?'
        )
      ) {
        return;
      }

      const res = await importBackup(validated, importMode);
      await onDataImported();
      setFeedback({
        type: 'ok',
        text: `Import erfolgreich (${res.playersCount} ${res.playersCount === 1 ? 'Spieler:in' : 'Spieler:innen'}, ${res.matchesCount} ${res.matchesCount === 1 ? 'Partie' : 'Partien'}).`,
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

      {/* Cloud Sync (Optional Group Password) */}
      <CloudSyncCard syncStatus={syncStatus} onManualSync={onManualSync} />

      {/* Theme */}
      <div className="surface-card stack-sm">
        <h3 className="card-title">Erscheinungsbild</h3>
        <div className="segmented-control">
          <button
            type="button"
            className={themePreference === 'dark' ? 'active' : ''}
            onClick={() => onChangeTheme('dark')}
          >
            <Moon size={16} />
            <span>Dunkel</span>
          </button>
          <button
            type="button"
            className={themePreference === 'light' ? 'active' : ''}
            onClick={() => onChangeTheme('light')}
          >
            <Sun size={16} />
            <span>Hell</span>
          </button>
          <button
            type="button"
            className={themePreference === 'system' ? 'active' : ''}
            onClick={() => onChangeTheme('system')}
          >
            <Monitor size={16} />
            <span>System</span>
          </button>
        </div>
      </div>

      {/* JSON Backup & Restore */}
      <div className="surface-card stack-md">
        <div>
          <h3 className="card-title">Backup &amp; Datensicherung</h3>
          <p className="muted-xs">
            Alle Daten liegen lokal in deinem Browser (IndexedDB) und werden bei aktivem Cloud-Sync zusätzlich in eurer Spielgruppe gespeichert.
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

      {/* Share App with QR Code */}
      <ShareAppCard />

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
          Spieleblock v1.4 · Modularer Offline- &amp; Cloud-Punkteblock (Flip 7, Flip 7 echt fies, Der/Die Große Dalmuti, Skat &amp; Doppelkopf).
        </p>
      </div>
    </div>
  );
};
