import React from 'react';
import { Flame, Shield } from 'lucide-react';
import type { SetupFormProps } from '../../core/types';
import type { Flip7Config } from './types';

const TARGET_PRESETS = [100, 150, 200, 300];

export const Flip7SetupForm: React.FC<SetupFormProps<Flip7Config>> = ({
  config,
  onChange,
}) => {
  const isVengeance = config.edition === 'vengeance';

  return (
    <div className="stack-md">
      {isVengeance && (
        <div className="field-group">
          <label className="field-label">Schwierigkeitsmodus</label>
          <div className="mode-cards-grid">
            <button
              type="button"
              className={`mode-choice-card ${config.difficulty === 'normal' ? 'selected' : ''}`}
              onClick={() => onChange({ ...config, difficulty: 'normal' })}
            >
              <div className="mode-choice-head">
                <Shield size={18} />
                <strong>Normal</strong>
              </div>
              <p className="muted-xs">
                Mind. 0 Punkte pro Runde. Verzockt = 0. Flip 7 gibt +15.
              </p>
            </button>

            <button
              type="button"
              className={`mode-choice-card danger-choice ${config.difficulty === 'hard' ? 'selected' : ''}`}
              onClick={() => onChange({ ...config, difficulty: 'hard' })}
            >
              <div className="mode-choice-head">
                <Flame size={18} />
                <strong>Schwer</strong>
              </div>
              <p className="muted-xs">
                Minuspunkte immer aktiv (auch bei Verzockt &amp; 0). Flip 7: +15 selbst oder −15 für andere.
              </p>
            </button>
          </div>
        </div>
      )}

      <div className="field-group">
        <label className="field-label" htmlFor="target-score-input">
          Zielpunktzahl
        </label>
        <div className="chip-row">
          {TARGET_PRESETS.map((preset) => (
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
            id="target-score-input"
            type="number"
            inputMode="numeric"
            min={20}
            max={2000}
            step={10}
            className="input-field compact-num"
            value={config.targetScore}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              onChange({
                ...config,
                targetScore: Number.isFinite(val) && val > 0 ? val : 200,
              });
            }}
          />
        </div>
      </div>
    </div>
  );
};
