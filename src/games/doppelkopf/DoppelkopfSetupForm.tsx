import React from 'react';
import { Award, Hash, Infinity as InfinityIcon } from 'lucide-react';
import { PlayModeSelector } from '../../core/cardEngine';
import type { SetupFormProps } from '../../core/types';
import type { DokoConfig } from './types';

export const DOKO_GAME_PRESETS = [16, 20, 24, 32];

export const DoppelkopfSetupForm: React.FC<SetupFormProps<DokoConfig>> = ({
  config,
  onChange,
}) => {
  const playMode = config.playMode ?? 'scoring';
  const withNines = config.withNines !== false;

  return (
    <div className="stack-md">
      <PlayModeSelector
        value={playMode}
        onChange={(nextMode) => onChange({ ...config, playMode: nextMode })}
        scoringDescription="Mit echtem Doppelkopf-Blatt am Tisch spielen – die App zählt Turnierpunkte & Sonderpunkte."
        digitalDescription="Komplett digital mit Altenburger Blatt: Vorbehalte, Hochzeit, Soli, Ansagen & automatische Sonderpunkte."
      />

      {playMode === 'digital' && (
        <div className="field-group">
          <label className="field-label">Blattgröße (Digital)</label>
          <div className="segmented-control">
            <button
              type="button"
              className={withNines ? 'active' : ''}
              onClick={() => onChange({ ...config, withNines: true })}
            >
              Mit Neunen (48 K.)
            </button>
            <button
              type="button"
              className={!withNines ? 'active' : ''}
              onClick={() => onChange({ ...config, withNines: false })}
            >
              Ohne Neunen (40 K.)
            </button>
          </div>
        </div>
      )}

      <div className="skat-rule-summary">
        <div className="mode-choice-head">
          <Award size={17} />
          <strong>Doppelkopf Turnier-Wertung (Nullsummenspiel)</strong>
        </div>
        <p className="muted-xs">
          Normalspiel (2 vs. 2): <strong>+Spielwert / −Spielwert</strong> · Solo (1 vs. 3): <strong>+3× / −3×</strong> für Alleinspieler:in. Jede Ansage, Gewinnstufe &amp; Sonderpunkt zählt <strong>+1</strong>. Beliebig viele Spieler:innen am Tisch (überzählige Personen setzen aus).
        </p>
      </div>

      <div className="field-group">
        <label className="field-label">Spiellänge (jederzeit nachträglich änderbar)</label>
        <div className="segmented-control">
          <button
            type="button"
            className={config.endMode === 'open' ? 'active' : ''}
            onClick={() => onChange({ ...config, endMode: 'open' })}
          >
            <InfinityIcon size={15} />
            <span>Offen</span>
          </button>
          <button
            type="button"
            className={config.endMode === 'games' ? 'active' : ''}
            onClick={() => onChange({ ...config, endMode: 'games' })}
          >
            <Hash size={15} />
            <span>Feste Spielzahl</span>
          </button>
        </div>
      </div>

      {config.endMode === 'games' && (
        <div className="field-group">
          <label className="field-label" htmlFor="doko-games-input">
            Anzahl Spiele
          </label>
          <div className="chip-row">
            {DOKO_GAME_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`pill-btn ${config.targetGames === preset ? 'active' : ''}`}
                onClick={() => onChange({ ...config, targetGames: preset })}
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="inline-input-row">
            <span className="muted-sm">Eigener Wert:</span>
            <input
              id="doko-games-input"
              type="number"
              inputMode="numeric"
              min={4}
              max={400}
              step={4}
              className="input-field compact-num"
              value={config.targetGames}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                onChange({
                  ...config,
                  targetGames: Number.isFinite(val) && val > 0 ? val : 24,
                });
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
