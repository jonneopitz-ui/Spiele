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
  exportBackup,
  importBackup,
  validateBackupPayload,
} from '../core/db';
import type { CloudSyncStatus } from '../core/sync';
import type { ThemePreference } from '../core/types';
import { CloudSyncCard } from './CloudSyncCard';
import { CozyAvatar } from './CozyAvatar';
import { GAME_ICON_SHOWCASE, GameIcon } from './GameIcon';
import { ShareAppCard } from './ShareAppCard';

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
  syncStatus: CloudSyncStatus;
  onManualSync: () => Promise<void>;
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
  syncStatus,
  onManualSync,
  onOpenPlayers,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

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

        {/* Live preview of the 5 custom game icons in the active style */}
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
              <span className="field-label">Cozy-Profilbilder (24 Stück)</span>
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
          Spieleblock v1.10 · Modularer Offline- &amp; Cloud-Punkteblock im Minimalistisch- &amp; Cozy-Design (Flip 7, Flip 7 echt fies, Der/Die Große Dalmuti, Skat &amp; Doppelkopf).
        </p>
      </div>
    </div>
  );
};
