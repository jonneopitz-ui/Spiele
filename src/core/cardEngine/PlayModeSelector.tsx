import React from 'react';
import { ClipboardList, Smartphone } from 'lucide-react';
import type { GamePlayMode } from './types';

interface PlayModeSelectorProps {
  value: GamePlayMode;
  onChange: (mode: GamePlayMode) => void;
  scoringDescription?: string;
  digitalDescription?: string;
  digitalAvailable?: boolean;
}

export const PlayModeSelector: React.FC<PlayModeSelectorProps> = ({
  value,
  onChange,
  scoringDescription = 'Mit echten Karten am Tisch spielen – die App rechnet & speichert alle Statistiken.',
  digitalDescription = 'Komplett digital mit eigenen Handkarten auf jedem Handy (oder per Handy-Übergabe).',
  digitalAvailable = true,
}) => {
  return (
    <div className="field-group">
      <label className="field-label">Spielart</label>
      <div className="mode-cards-grid">
        <button
          type="button"
          className={`mode-choice-card ${value === 'scoring' ? 'selected' : ''}`}
          onClick={() => onChange('scoring')}
        >
          <div className="mode-choice-head">
            <ClipboardList size={17} />
            <strong>Auswertung</strong>
          </div>
          <p className="muted-xs">{scoringDescription}</p>
        </button>

        <button
          type="button"
          disabled={!digitalAvailable}
          className={`mode-choice-card ${value === 'digital' ? 'selected' : ''}`}
          onClick={() => {
            if (digitalAvailable) onChange('digital');
          }}
        >
          <div className="mode-choice-head">
            <Smartphone size={17} />
            <strong>Digital spielen</strong>
            {!digitalAvailable && (
              <span className="tag" style={{ fontSize: '0.64rem' }}>
                Bald
              </span>
            )}
          </div>
          <p className="muted-xs">{digitalDescription}</p>
        </button>
      </div>
    </div>
  );
};
