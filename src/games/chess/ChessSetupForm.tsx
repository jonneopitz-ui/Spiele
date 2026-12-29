import React from 'react';
import { Crown, ShieldCheck, Shuffle, Sparkles } from 'lucide-react';
import { getPlayerName } from '../../core/stats';
import type { SetupFormProps } from '../../core/types';
import type { ChessColorAssignment, ChessConfig } from './types';

export const ChessSetupForm: React.FC<SetupFormProps<ChessConfig>> = ({
  config,
  onChange,
  players = [],
  selectedPlayerIds = [],
}) => {
  const p1Name = selectedPlayerIds[0]
    ? getPlayerName(selectedPlayerIds[0], players)
    : 'Person 1';
  const p2Name = selectedPlayerIds[1]
    ? getPlayerName(selectedPlayerIds[1], players)
    : 'Person 2';

  const setAssignment = (colorAssignment: ChessColorAssignment) => {
    onChange({ ...config, colorAssignment });
  };

  return (
    <div className="stack-md">
      <div className="skat-rule-summary">
        <div className="mode-choice-head">
          <Crown size={17} />
          <strong>Fernschach (2 Personen · Asynchron)</strong>
        </div>
        <p className="muted-xs" style={{ margin: '4px 0 0' }}>
          Perfekt für Partien über weite Distanzen: Du machst deinen Zug und teilst ihn per 1-Tipp – dein Gegenüber zieht später auf dem eigenen Handy. Vollständige Schachregeln inkl. Rochade, En Passant, Umwandlung &amp; Matt-Erkennung.
        </p>
      </div>

      <div className="field-group">
        <label className="field-label">Wer spielt Weiß?</label>
        <div className="segmented-control">
          <button
            type="button"
            className={config.colorAssignment === 'random' ? 'active' : ''}
            onClick={() => setAssignment('random')}
          >
            <Shuffle size={14} />
            <span>Zufällig</span>
          </button>
          <button
            type="button"
            className={config.colorAssignment === 'p1_white' ? 'active' : ''}
            onClick={() => setAssignment('p1_white')}
          >
            <span>{p1Name}</span>
          </button>
          <button
            type="button"
            className={config.colorAssignment === 'p2_white' ? 'active' : ''}
            onClick={() => setAssignment('p2_white')}
          >
            <span>{p2Name}</span>
          </button>
        </div>
      </div>

      <div className="theme-toggle-row">
        <div className="player-ident">
          <ShieldCheck size={16} />
          <div>
            <div className="theme-preset-title">Zug vorher bestätigen</div>
            <div className="theme-preset-sub">
              Verhindert Vertipper beim Fernschach (Zug erst kurz prüfen, dann absenden)
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={config.confirmMoves}
          className={`theme-switch-btn ${config.confirmMoves ? 'on' : ''}`}
          onClick={() =>
            onChange({ ...config, confirmMoves: !config.confirmMoves })
          }
        >
          <span className="theme-switch-thumb" />
        </button>
      </div>

      <div className="inline-hint">
        <Sparkles size={14} />
        <span>
          Tipp: Verknüpfe oben rechts dein <strong>Profil</strong> – dann siehst du direkt auf dem Startbildschirm ein <strong>„Du bist dran!“</strong>-Badge und das Brett dreht sich automatisch für dich.
        </span>
      </div>
    </div>
  );
};
