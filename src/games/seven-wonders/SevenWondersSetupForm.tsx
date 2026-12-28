import React from 'react';
import { Compass, Landmark, Shuffle, Sun } from 'lucide-react';
import type { SetupFormProps } from '../../core/types';
import type { SevenWondersConfig, WonderSidePolicy } from './types';

export const SevenWondersSetupForm: React.FC<
  SetupFormProps<SevenWondersConfig>
> = ({ config, onChange }) => {
  return (
    <div className="stack-md">
      <div className="field-group">
        <label className="field-label">
          <Landmark size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Edition
        </label>
        <div className="sw-edition-pill">
          <strong>7 Wonders – Grundspiel (2. Edition)</strong>
          <span className="muted-xs">
            Alle 7 Weltwunder (Tag &amp; Nacht), Wissenschafts-Optimierer &amp; Münz-Gleichstandsregel
          </span>
        </div>
      </div>

      {/* Wonder Side Policy */}
      <div className="field-group">
        <label className="field-label">
          <Sun size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Weltwunder-Seiten (Tag / Nacht)
        </label>
        <div className="segmented-control">
          {(
            [
              ['day_only', 'Alle Tag'],
              ['random', 'Zufällig'],
              ['free', 'Freie Wahl'],
            ] as readonly [WonderSidePolicy, string][]
          ).map(([pol, label]) => (
            <button
              key={pol}
              type="button"
              className={config.wonderSidePolicy === pol ? 'active' : ''}
              onClick={() => onChange({ ...config, wonderSidePolicy: pol })}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="muted-xs">
          Die Weltwunder lassen sich in der Partie jederzeit noch anpassen oder neu auslosen.
        </span>
      </div>

      {/* Auto-Assign Toggle */}
      <div className="theme-toggle-row">
        <div className="player-ident">
          <Shuffle size={16} />
          <div>
            <div className="theme-preset-title">
              Weltwunder beim Start direkt zulosen
            </div>
            <div className="theme-preset-sub">
              Verteilt beim Partiestart automatisch 7 eindeutige Weltwunder an alle am Tisch
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={config.autoAssignWonders}
          className={`theme-switch-btn ${config.autoAssignWonders ? 'on' : ''}`}
          onClick={() =>
            onChange({
              ...config,
              autoAssignWonders: !config.autoAssignWonders,
            })
          }
        >
          <span className="theme-switch-thumb" />
        </button>
      </div>

      <div className="inline-hint hint-success">
        <Compass size={15} />
        <span>
          <strong>Tipp:</strong> Nach Zeitalter III einfach Symbole für Wissenschaft (inkl. Joker) und Münzen antippen – die App berechnet das Maximum und löst Gleichstände nach Vermögen auf.
        </span>
      </div>
    </div>
  );
};
