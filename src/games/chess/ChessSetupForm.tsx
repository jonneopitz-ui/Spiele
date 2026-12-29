import React, { useEffect } from 'react';
import {
  Crown,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { getPlayerName } from '../../core/stats';
import type { SetupFormProps } from '../../core/types';
import type {
  ChessColorAssignment,
  ChessConfig,
  MultiChessWinRule,
} from './types';

export const ChessSetupForm: React.FC<SetupFormProps<ChessConfig>> = ({
  config,
  onChange,
  players = [],
  selectedPlayerIds = [],
}) => {
  const count = selectedPlayerIds.length;
  const is3P = count === 3;
  const is4P = count === 4;

  // Keep config.variant automatically aligned with the number of selected players!
  useEffect(() => {
    if (count === 2 && config.variant !== 'classic2p') {
      onChange({ ...config, variant: 'classic2p' });
    } else if (count === 3 && config.variant !== 'ffa3p') {
      onChange({
        ...config,
        variant: 'ffa3p',
        multiWinRule: config.multiWinRule ?? 'points',
      });
    } else if (
      count === 4 &&
      config.variant !== 'ffa4p' &&
      config.variant !== 'teams4p'
    ) {
      onChange({
        ...config,
        variant: 'ffa4p',
        multiWinRule: config.multiWinRule ?? 'points',
      });
    }
  }, [count, config, onChange]);

  const p1Name = selectedPlayerIds[0]
    ? getPlayerName(selectedPlayerIds[0], players)
    : 'Person 1';
  const p2Name = selectedPlayerIds[1]
    ? getPlayerName(selectedPlayerIds[1], players)
    : 'Person 2';

  const setAssignment = (colorAssignment: ChessColorAssignment) => {
    onChange({ ...config, colorAssignment });
  };

  const setWinRule = (multiWinRule: MultiChessWinRule) => {
    onChange({ ...config, multiWinRule });
  };

  const winRule: MultiChessWinRule = config.multiWinRule ?? 'points';

  return (
    <div className="stack-md">
      {/* Dynamic Mode Summary Banner */}
      <div className="skat-rule-summary">
        <div className="mode-choice-head">
          <Crown size={17} />
          <strong>
            {is4P
              ? '4-Personen-Schach (Chess.com 14×14-Kreuzbrett)'
              : is3P
              ? '3-Personen-Schach (96-Felder-Sechseckbrett)'
              : 'Fernschach (2 Personen · Klassisch 8×8)'}
          </strong>
        </div>
        <p className="muted-xs" style={{ margin: '4px 0 0' }}>
          {is4P
            ? 'Originales 14×14-Kreuzbrett mit Rot, Blau, Gelb & Grün (im Uhrzeigersinn). Unterstützt Chess.com-FFA mit Schlagpunkten (+20 Matt) oder 2 vs. 2 Teams.'
            : is3P
            ? 'Symmetrisches 96-Felder-Sechseckbrett für Rot, Blau & Grün mit echtem 6-Wege-Zentrum, Rochade, En Passant & Umwandlung.'
            : 'Wähle 2 Personen für klassisches 8×8-Fernschach, 3 Personen für 3P-Sechseckschach oder 4 Personen für 4P-Kreuzbrett (Chess.com-Stil).'}
        </p>
      </div>

      {/* 2P Options */}
      {!is3P && !is4P && (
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
      )}

      {/* 4P Mode Switch: FFA vs 2v2 Teams */}
      {is4P && (
        <div className="field-group">
          <label className="field-label">4-Personen-Modus</label>
          <div className="mode-cards-grid">
            <button
              type="button"
              className={`mode-choice-card ${
                config.variant !== 'teams4p' ? 'selected' : ''
              }`}
              onClick={() => onChange({ ...config, variant: 'ffa4p' })}
            >
              <div className="mode-choice-head">
                <Swords size={16} />
                <strong>Jeder gegen Jeden</strong>
              </div>
              <p className="muted-xs">
                Alle 4 spielen für sich (Bauer +1, Springer +3, Läufer/Turm +5, Dame +9, Matt +20).
              </p>
            </button>

            <button
              type="button"
              className={`mode-choice-card ${
                config.variant === 'teams4p' ? 'selected' : ''
              }`}
              onClick={() => onChange({ ...config, variant: 'teams4p' })}
            >
              <div className="mode-choice-head">
                <Users size={16} />
                <strong>2 vs. 2 Teams</strong>
              </div>
              <p className="muted-xs">
                Rot &amp; Gelb gegen Blau &amp; Grün – erstes Schachmatt an einem Gegner-König gewinnt sofort!
              </p>
            </button>
          </div>
        </div>
      )}

      {/* 3P & 4P FFA Win Rule */}
      {(is3P || (is4P && config.variant !== 'teams4p')) && (
        <div className="field-group">
          <label className="field-label">Siegbedingung (FFA)</label>
          <div className="segmented-control">
            <button
              type="button"
              className={winRule === 'points' ? 'active' : ''}
              onClick={() => setWinRule('points')}
            >
              <Trophy size={14} />
              <span>Chess.com Punkte</span>
            </button>
            <button
              type="button"
              className={winRule === 'last_king' ? 'active' : ''}
              onClick={() => setWinRule('last_king')}
            >
              <Crown size={14} />
              <span>Letzter König</span>
            </button>
          </div>
        </div>
      )}

      {/* 3P & 4P Color Assignment */}
      {(is3P || is4P) && (
        <div className="field-group">
          <label className="field-label">Farbverteilung (Rot → Blau → {is4P ? 'Gelb → ' : ''}Grün)</label>
          <div className="segmented-control">
            <button
              type="button"
              className={config.colorAssignment === 'random' ? 'active' : ''}
              onClick={() => setAssignment('random')}
            >
              <Shuffle size={14} />
              <span>Zufällig losen</span>
            </button>
            <button
              type="button"
              className={config.colorAssignment !== 'random' ? 'active' : ''}
              onClick={() => setAssignment('p1_white')}
            >
              <span>Nach Auswahlfolge</span>
            </button>
          </div>
        </div>
      )}

      {/* Correspondence Move Confirmation */}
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
          Tipp: Verknüpfe oben rechts dein <strong>Profil</strong> – das Brett dreht sich automatisch auf deine Farbe und du siehst direkt auf der Startseite <strong>„Du bist dran!“</strong>.
        </span>
      </div>
    </div>
  );
};
