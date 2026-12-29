import React from 'react';
import { Award, Hash, Infinity as InfinityIcon } from 'lucide-react';
import { PlayModeSelector } from '../../core/cardEngine';
import type { SetupFormProps } from '../../core/types';
import type { SkatConfig } from './types';

const GAME_COUNT_PRESETS = [12, 18, 24, 36, 48];

export const SkatSetupForm: React.FC<SetupFormProps<SkatConfig>> = ({
  config,
  onChange,
}) => {
  return (
    <div className="stack-md">
      <PlayModeSelector
        value={config.playMode ?? 'scoring'}
        onChange={(nextMode) => onChange({ ...config, playMode: nextMode })}
        scoringDescription="Mit echtem Skatblatt am Tisch spielen – die App führt die Liste & den Skat-Rechner."
        digitalDescription="Komplett digital mit Altenburger Blatt: Reizen, Skat drücken, Ramsch & automatische Abrechnung."
      />

      {/* Scoring Info Banner */}
      <div className="skat-rule-summary">
        <div className="mode-choice-head">
          <Award size={17} />
          <strong>Klassische Skat-Liste (inkl. Ramsch)</strong>
        </div>
        <p className="muted-xs">
          Gewonnen: <strong>+Spielwert</strong> · Verloren: <strong>−2× Spielwert</strong> · Eingepasst: <strong>Ramsch</strong>. Beliebig viele Spieler:innen am Tisch (überzählige Personen setzen reihum aus).
        </p>
      </div>

      {/* End Condition */}
      <div className="field-group">
        <label className="field-label">Spiellänge</label>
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
        <p className="muted-xs" style={{ marginTop: 6 }}>
          {config.endMode === 'open'
            ? 'Ihr spielt offen und beendet die Liste jederzeit manuell.'
            : 'Nach der gewählten Spielzahl wird abgerechnet – danach könnt ihr auf Wunsch trotzdem weiterspielen.'}
        </p>
      </div>

      {config.endMode === 'games' && (
        <div className="field-group">
          <label className="field-label" htmlFor="skat-games-input">
            Anzahl Spiele
          </label>
          <div className="chip-row">
            {GAME_COUNT_PRESETS.map((preset) => (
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
              id="skat-games-input"
              type="number"
              inputMode="numeric"
              min={3}
              max={300}
              step={3}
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
