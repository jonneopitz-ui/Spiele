import React from 'react';
import { Award, Crown, Flag, Hash, Infinity as InfinityIcon } from 'lucide-react';
import { PlayModeSelector } from '../../core/cardEngine';
import type { SetupFormProps } from '../../core/types';
import type { DalmutiConfig } from './types';

const ROUND_PRESETS = [5, 10, 15, 20];
const SCORE_PRESETS = [20, 30, 50, 75];

export const DalmutiSetupForm: React.FC<SetupFormProps<DalmutiConfig>> = ({
  config,
  onChange,
}) => {
  const handleScoringChange = (mode: 'points' | 'ranks') => {
    const nextEndMode =
      mode === 'ranks' && config.endMode === 'target' ? 'open' : config.endMode;
    onChange({
      ...config,
      scoringMode: mode,
      endMode: nextEndMode,
    });
  };

  return (
    <div className="stack-md">
      <PlayModeSelector
        value={config.playMode ?? 'scoring'}
        onChange={(nextMode) => onChange({ ...config, playMode: nextMode })}
        scoringDescription="Mit echten Dalmuti-Karten spielen – Ausgeh-Reihenfolge antippen & Rollen tracken."
        digitalDescription="Komplett digital mit 80 Karten, verdecktem Handfächer, Revolution & Steuertausch."
      />

      {/* Scoring Mode */}
      <div className="field-group">
        <label className="field-label">Wertung</label>
        <div className="mode-cards-grid">
          <button
            type="button"
            className={`mode-choice-card ${
              config.scoringMode === 'points' ? 'selected' : ''
            }`}
            onClick={() => handleScoringChange('points')}
          >
            <div className="mode-choice-head">
              <Award size={18} />
              <strong>Punkte (Offiziell)</strong>
            </div>
            <p className="muted-xs">
              1 Punkt für jede Person, die nach dir fertig wird (z. B. 4–3–2–1–0 bei 5 Personen).
            </p>
          </button>

          <button
            type="button"
            className={`mode-choice-card ${
              config.scoringMode === 'ranks' ? 'selected' : ''
            }`}
            onClick={() => handleScoringChange('ranks')}
          >
            <div className="mode-choice-head">
              <Crown size={18} />
              <strong>Nur Ränge</strong>
            </div>
            <p className="muted-xs">
              Trackt nur Rollen, Ø-Platzierung und Regentschaften ohne Punkte.
            </p>
          </button>
        </div>
      </div>

      {/* End Condition */}
      <div className="field-group">
        <label className="field-label">Spielende</label>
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
            className={config.endMode === 'rounds' ? 'active' : ''}
            onClick={() => onChange({ ...config, endMode: 'rounds' })}
          >
            <Hash size={15} />
            <span>Runden</span>
          </button>
          {config.scoringMode === 'points' && (
            <button
              type="button"
              className={config.endMode === 'target' ? 'active' : ''}
              onClick={() => onChange({ ...config, endMode: 'target' })}
            >
              <Flag size={15} />
              <span>Zielpunkte</span>
            </button>
          )}
        </div>
        <p className="muted-xs" style={{ marginTop: 6 }}>
          {config.endMode === 'open'
            ? 'Ihr spielt einfach so lange ihr wollt und beendet die Partie jederzeit manuell.'
            : config.endMode === 'rounds'
            ? 'Die Partie endet nach der gewählten Rundenzahl (ihr könnt danach trotzdem noch weiterspielen).'
            : 'Die Partie endet, sobald jemand die Zielpunktzahl erreicht (Weiterspielen bleibt möglich).'}
        </p>
      </div>

      {/* Target Rounds Config */}
      {config.endMode === 'rounds' && (
        <div className="field-group">
          <label className="field-label" htmlFor="dalmuti-rounds-input">
            Anzahl Runden
          </label>
          <div className="chip-row">
            {ROUND_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`pill-btn ${config.targetRounds === preset ? 'active' : ''}`}
                onClick={() => onChange({ ...config, targetRounds: preset })}
              >
                {preset} Rd.
              </button>
            ))}
          </div>
          <div className="inline-input-row">
            <span className="muted-sm">Eigener Wert:</span>
            <input
              id="dalmuti-rounds-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              className="input-field compact-num"
              value={config.targetRounds}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                onChange({
                  ...config,
                  targetRounds: Number.isFinite(val) && val > 0 ? val : 10,
                });
              }}
            />
          </div>
        </div>
      )}

      {/* Target Score Config */}
      {config.endMode === 'target' && config.scoringMode === 'points' && (
        <div className="field-group">
          <label className="field-label" htmlFor="dalmuti-target-input">
            Zielpunktzahl
          </label>
          <div className="chip-row">
            {SCORE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`pill-btn ${config.targetScore === preset ? 'active' : ''}`}
                onClick={() => onChange({ ...config, targetScore: preset })}
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="inline-input-row">
            <span className="muted-sm">Eigener Wert:</span>
            <input
              id="dalmuti-target-input"
              type="number"
              inputMode="numeric"
              min={5}
              max={500}
              step={5}
              className="input-field compact-num"
              value={config.targetScore}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                onChange({
                  ...config,
                  targetScore: Number.isFinite(val) && val > 0 ? val : 30,
                });
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
