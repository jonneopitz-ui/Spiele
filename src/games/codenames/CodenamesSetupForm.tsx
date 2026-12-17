import React, { useState } from 'react';
import {
  Clock,
  Grid,
  Hash,
  Handshake,
  Plus,
  RefreshCw,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type { SetupFormProps } from '../../core/types';
import {
  generateFreshAntiRepeatSeed,
  normalizeSeedCode,
} from './engine';
import type { CodenamesConfig } from './types';
import {
  CODENAMES_GERMAN_WORDS,
  parseCustomWordsInput,
  saveCustomCodenamesWords,
} from './wordlist';

export const CodenamesSetupForm: React.FC<SetupFormProps<CodenamesConfig>> = ({
  config,
  onChange,
}) => {
  const [showCustomWords, setShowCustomWords] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const handleVariantChange = (variant: 'classic' | 'duet') => {
    const nextDuetTurns = config.boardSize === 5 ? 9 : 7;
    onChange({
      ...config,
      variant,
      duetTurnsTotal: nextDuetTurns,
    });
  };

  const handleBoardSizeChange = (boardSize: 5 | 4) => {
    const nextDuetTurns = boardSize === 5 ? 9 : 7;
    onChange({
      ...config,
      boardSize,
      duetTurnsTotal: nextDuetTurns,
    });
  };

  const handleRerollSeed = () => {
    onChange({
      ...config,
      offlineSeedCode: generateFreshAntiRepeatSeed(
        config.variant,
        config.boardSize,
        config.customWords
      ),
    });
  };

  const handleAddCustomWords = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCustomWordsInput(customInput);
    if (parsed.length === 0) return;
    const merged = Array.from(new Set([...config.customWords, ...parsed]));
    saveCustomCodenamesWords(merged);
    onChange({
      ...config,
      customWords: merged,
    });
    setCustomInput('');
  };

  const handleRemoveCustomWord = (word: string) => {
    const next = config.customWords.filter((w) => w !== word);
    saveCustomCodenamesWords(next);
    onChange({
      ...config,
      customWords: next,
    });
  };

  return (
    <div className="stack-md">
      {/* 1. Variant: Klassisch vs Duett */}
      <div className="field-group">
        <label className="field-label">Spielvariante</label>
        <div className="mode-cards-grid">
          <button
            type="button"
            className={`mode-choice-card ${
              config.variant === 'classic' ? 'selected' : ''
            }`}
            onClick={() => handleVariantChange('classic')}
          >
            <div className="mode-choice-head">
              <Users size={17} />
              <strong>Klassisch (Rot vs. Blau)</strong>
            </div>
            <p className="muted-xs">
              Zwei Teams gegeneinander: Erklärer:innen sehen die Schlüsselkarte, Ermittler:innen raten.
            </p>
          </button>

          <button
            type="button"
            className={`mode-choice-card ${
              config.variant === 'duet' ? 'selected' : ''
            }`}
            onClick={() => handleVariantChange('duet')}
          >
            <div className="mode-choice-head">
              <Handshake size={17} />
              <strong>Duett (Koop ab 2)</strong>
            </div>
            <p className="muted-xs">
              Gemeinsam alle grünen Begriffe finden! Seite A &amp; Seite B sehen jeweils ihre eigene Schlüsselkarte.
            </p>
          </button>
        </div>
      </div>

      {/* 2. Board Size: 5x5 vs 4x4 */}
      <div className="field-group">
        <label className="field-label">Spielfeld-Größe</label>
        <div className="segmented-control">
          <button
            type="button"
            className={config.boardSize === 5 ? 'active' : ''}
            onClick={() => handleBoardSizeChange(5)}
          >
            <Grid size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
            5×5 (25 Wörter)
          </button>
          <button
            type="button"
            className={config.boardSize === 4 ? 'active' : ''}
            onClick={() => handleBoardSizeChange(4)}
          >
            4×4 (16 · Extra-Groß)
          </button>
        </div>
      </div>

      {/* 3. Duet Time Tokens */}
      {config.variant === 'duet' && (
        <div className="field-group">
          <label className="field-label">Zeitmarker (Züge im Koop)</label>
          <div className="segmented-control">
            {[7, 9, 11].map((turns) => (
              <button
                key={turns}
                type="button"
                className={config.duetTurnsTotal === turns ? 'active' : ''}
                onClick={() => onChange({ ...config, duetTurnsTotal: turns })}
              >
                {turns} Züge
              </button>
            ))}
          </div>
          <span className="muted-xs">
            Standard: 9 Züge bei 5×5 (7 bei 4×4). Bei 0 Zügen startet Sudden Death!
          </span>
        </div>
      )}

      {/* 4. 4-Character Deterministic Offline Seed Code */}
      <div className="field-group">
        <div className="section-row-head">
          <label className="field-label" htmlFor="cn-offline-seed" style={{ marginBottom: 0 }}>
            <Hash size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />
            Offline-Spielcode (4 Zeichen)
          </label>
          <button
            type="button"
            className="text-btn"
            onClick={handleRerollSeed}
          >
            <RefreshCw size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Neu würfeln
          </button>
        </div>

        <div className="inline-form">
          <input
            id="cn-offline-seed"
            type="text"
            className="input-field mono cn-seed-input"
            value={config.offlineSeedCode}
            onChange={(e) =>
              onChange({
                ...config,
                offlineSeedCode: normalizeSeedCode(e.target.value),
              })
            }
            placeholder="z. B. K7M4"
            maxLength={4}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleRerollSeed}
            aria-label="Neuen Spielcode würfeln"
          >
            <RefreshCw size={16} />
          </button>
        </div>
        <span className="muted-xs">
          Kein Empfang im Zug? Gebt einfach auf beiden Handys denselben 4-Zeichen-Code (bei gleicher Variante &amp; Größe) ein – beide erzeugen exakt dasselbe Feld samt identischer Schlüsselkarte!
        </span>
      </div>

      {/* 5. Optional Grübel-Timer */}
      <div className="field-group">
        <label className="field-label">
          <Clock size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Optionaler Grübel-Timer
        </label>
        <div className="segmented-control">
          {(
            [
              [0, 'Aus'],
              [90, '90s'],
              [120, '2 Min.'],
              [180, '3 Min.'],
            ] as const
          ).map(([sec, label]) => (
            <button
              key={sec}
              type="button"
              className={config.timerSeconds === sec ? 'active' : ''}
              onClick={() => onChange({ ...config, timerSeconds: sec })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 6. Custom Group Words (Classic base pool + Own Insider Words, NO theme packs!) */}
      <div className="stack-xs">
        <div className="section-row-head">
          <span className="field-label" style={{ marginBottom: 0 }}>
            <Shield size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Wortschatz: {CODENAMES_GERMAN_WORDS.length} Klassik-Wörter
            {config.customWords.length > 0
              ? ` + ${config.customWords.length} eigene`
              : ''}
          </span>
          <button
            type="button"
            className="text-btn"
            onClick={() => setShowCustomWords((v) => !v)}
          >
            {showCustomWords ? 'Einklappen' : '+ Eigene Wörter'}
          </button>
        </div>

        {showCustomWords && (
          <div className="cn-custom-words-box stack-sm">
            <form className="inline-form" onSubmit={handleAddCustomWords}>
              <input
                type="text"
                className="input-field"
                placeholder="Wörter mit Komma trennen (z. B. Marburg, Lahn, Tofu…)"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!customInput.trim()}
              >
                <Plus size={15} />
                <span>Dazu</span>
              </button>
            </form>

            {config.customWords.length > 0 ? (
              <div className="chip-row">
                {config.customWords.map((w) => (
                  <span key={w} className="cn-custom-word-pill">
                    <span>{w}</span>
                    <button
                      type="button"
                      className="cn-word-del-btn"
                      onClick={() => handleRemoveCustomWord(w)}
                      aria-label={`${w} entfernen`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <span className="muted-xs">
                Eigene Insider-Wörter bleiben lokal gespeichert und werden automatisch ins Spielfeld gemischt.
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
