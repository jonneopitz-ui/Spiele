import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  Compass,
  Flag,
  Pencil,
  Plus,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { createId } from '../../core/db';
import type { SetupFormProps } from '../../core/types';
import type {
  ActivityConfig,
  ActivityCustomWord,
  ActivityDifficulty,
} from './types';
import {
  ACTIVITY_CLASSIC_COUNT,
  ACTIVITY_MODERN_COUNT,
  normalizeSingleActivityWord,
  saveCustomActivityWords,
} from './words';

export const ActivitySetupForm: React.FC<SetupFormProps<ActivityConfig>> = ({
  config,
  onChange,
  selectedPlayerIds = [],
}) => {
  const [showCustomBox, setShowCustomBox] = useState(false);
  const [customWordDraft, setCustomWordDraft] = useState('');
  const [customDiffDraft, setCustomDiffDraft] = useState<ActivityDifficulty>(4);

  const handleAddCustomWord = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeSingleActivityWord(customWordDraft);
    if (clean.length < 2) return;
    if (
      config.customWords.some(
        (cw) => cw.word.toLowerCase() === clean.toLowerCase()
      )
    ) {
      setCustomWordDraft('');
      return;
    }
    const created: ActivityCustomWord = {
      id: createId(),
      word: clean,
      difficulty: customDiffDraft,
    };
    const next = [...config.customWords, created];
    saveCustomActivityWords(next);
    onChange({ ...config, customWords: next });
    setCustomWordDraft('');
  };

  const handleDeleteCustomWord = (id: string) => {
    const next = config.customWords.filter((cw) => cw.id !== id);
    saveCustomActivityWords(next);
    onChange({ ...config, customWords: next });
  };

  return (
    <div className="stack-md">
      {/* 1. Mode: Team-Modus vs Jeder-gegen-jeden */}
      <div className="field-group">
        <label className="field-label">Spielmodus</label>
        <div className="mode-cards-grid">
          <button
            type="button"
            className={`mode-choice-card ${
              config.mode === 'teams' ? 'selected' : ''
            }`}
            onClick={() => onChange({ ...config, mode: 'teams' })}
          >
            <div className="mode-choice-head">
              <Users size={17} />
              <strong>Team-Modus</strong>
            </div>
            <p className="muted-xs">
              2–4 Teams laufen auf der Ziel-Leiste um die Wette (ab 4 Personen; Teams später flexibel anpassbar).
            </p>
          </button>

          <button
            type="button"
            className={`mode-choice-card ${
              config.mode === 'ffa' ? 'selected' : ''
            }`}
            onClick={() => onChange({ ...config, mode: 'ffa' })}
          >
            <div className="mode-choice-head">
              <User size={17} />
              <strong>Jeder gegen jeden</strong>
            </div>
            <p className="muted-xs">
              Perfekt ab 3 Personen: Wer darstellt und wer errät, bekommen jeweils die vollen Punkte!
            </p>
          </button>
        </div>
        {config.mode === 'teams' &&
          selectedPlayerIds.length > 0 &&
          selectedPlayerIds.length < 4 && (
            <span className="muted-xs" style={{ color: 'var(--gold, #f59e0b)' }}>
              Hinweis: Bei unter 4 Personen schaltet Activity automatisch in „Jeder gegen jeden“.
            </span>
          )}
      </div>

      {/* 2. Team Count (only in Teams mode) */}
      {config.mode === 'teams' && (
        <div className="field-group">
          <label className="field-label">Anzahl Teams</label>
          <div className="segmented-control">
            {([2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                className={config.teamCount === cnt ? 'active' : ''}
                onClick={() => onChange({ ...config, teamCount: cnt })}
              >
                {cnt} Teams
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3. Target Score & Timer Duration */}
      <div className="field-group">
        <label className="field-label">
          <Flag size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Ziel-Felder (Punkte zum Sieg)
        </label>
        <div className="segmented-control">
          {([30, 40, 50] as const).map((goal) => (
            <button
              key={goal}
              type="button"
              className={config.targetScore === goal ? 'active' : ''}
              onClick={() => onChange({ ...config, targetScore: goal })}
            >
              {goal} Pkt.
            </button>
          ))}
        </div>
      </div>

      <div className="field-group">
        <label className="field-label">
          <Clock size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Sanduhr-Zeit pro Zug
        </label>
        <div className="segmented-control">
          {([45, 60, 90] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              className={config.turnDurationSec === sec ? 'active' : ''}
              onClick={() => onChange({ ...config, turnDurationSec: sec })}
            >
              {sec} Sek.
            </button>
          ))}
        </div>
      </div>

      {/* 4. Discipline Selection: Board-prescribed (default) vs Free choice */}
      <div className="field-group">
        <label className="field-label">
          <Compass size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Disziplin-Auswahl (Erklären · Pantomime · Zeichnen)
        </label>
        <div className="segmented-control">
          <button
            type="button"
            className={config.disciplineSelection === 'board' ? 'active' : ''}
            onClick={() =>
              onChange({ ...config, disciplineSelection: 'board' })
            }
          >
            Spielfeld-Vorgabe
          </button>
          <button
            type="button"
            className={config.disciplineSelection === 'free' ? 'active' : ''}
            onClick={() =>
              onChange({ ...config, disciplineSelection: 'free' })
            }
          >
            Freie Wahl
          </button>
        </div>
        <span className="muted-xs">
          {config.disciplineSelection === 'board'
            ? 'Wie im Original gibt das aktuelle Feld die Disziplin vor.'
            : 'Vor jedem Zug darf die darstellende Person frei wählen (Erklären, Pantomime oder Zeichnen).'}
        </span>
      </div>

      {/* 5. Word Pool Filter: Mixed / Classic / Modern */}
      <div className="field-group">
        <label className="field-label">
          <BookOpen size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Wortschatz (familienfreundlich · immer 1 Wort)
        </label>
        <div className="segmented-control">
          <button
            type="button"
            className={config.wordPool === 'mixed' ? 'active' : ''}
            onClick={() => onChange({ ...config, wordPool: 'mixed' })}
          >
            Gemischt ({ACTIVITY_CLASSIC_COUNT + ACTIVITY_MODERN_COUNT})
          </button>
          <button
            type="button"
            className={config.wordPool === 'classic' ? 'active' : ''}
            onClick={() => onChange({ ...config, wordPool: 'classic' })}
          >
            Klassik ({ACTIVITY_CLASSIC_COUNT})
          </button>
          <button
            type="button"
            className={config.wordPool === 'modern' ? 'active' : ''}
            onClick={() => onChange({ ...config, wordPool: 'modern' })}
          >
            Modern ({ACTIVITY_MODERN_COUNT})
          </button>
        </div>
      </div>

      {/* 6. Feature Toggles: Live Canvas Sync & Offene Runden */}
      <div className="stack-xs">
        <div className="theme-toggle-row">
          <div className="player-ident">
            <Pencil size={16} />
            <div>
              <div className="theme-preset-title">Live-Zeichenbrett (Cloud)</div>
              <div className="theme-preset-sub">
                Zeichnungen erscheinen live auf allen Handys eurer Gruppe (spart Daten durch Strich-Bündelung)
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.liveCanvasSync}
            className={`theme-switch-btn ${config.liveCanvasSync ? 'on' : ''}`}
            onClick={() =>
              onChange({ ...config, liveCanvasSync: !config.liveCanvasSync })
            }
          >
            <span className="theme-switch-thumb" />
          </button>
        </div>

        <div className="theme-toggle-row">
          <div className="player-ident">
            <Sparkles size={16} />
            <div>
              <div className="theme-preset-title">Offene Runden aktiv</div>
              <div className="theme-preset-sub">
                Auf markierten Feldern dürfen alle Teams gleichzeitig mitraten und Punkte stehlen
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.openRoundsEnabled}
            className={`theme-switch-btn ${config.openRoundsEnabled ? 'on' : ''}`}
            onClick={() =>
              onChange({
                ...config,
                openRoundsEnabled: !config.openRoundsEnabled,
              })
            }
          >
            <span className="theme-switch-thumb" />
          </button>
        </div>
      </div>

      {/* 7. Own Custom Group Single Words */}
      <div className="stack-xs">
        <div className="section-row-head">
          <span className="field-label" style={{ marginBottom: 0 }}>
            Eigene Gruppen-Begriffe ({config.customWords.length})
          </span>
          <button
            type="button"
            className="text-btn"
            onClick={() => setShowCustomBox((v) => !v)}
          >
            {showCustomBox ? 'Einklappen' : '+ Eigenes Wort'}
          </button>
        </div>

        {showCustomBox && (
          <div className="act-custom-words-box stack-sm">
            <form className="stack-xs" onSubmit={handleAddCustomWord}>
              <div className="inline-form">
                <input
                  type="text"
                  className="input-field"
                  placeholder="Einzelwort eingeben (ohne Leerzeichen)…"
                  value={customWordDraft}
                  onChange={(e) => setCustomWordDraft(e.target.value)}
                  maxLength={28}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={normalizeSingleActivityWord(customWordDraft).length < 2}
                >
                  <Plus size={15} />
                  <span>Dazu</span>
                </button>
              </div>
              <div className="segmented-control">
                {([3, 4, 5] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={customDiffDraft === lvl ? 'active' : ''}
                    onClick={() => setCustomDiffDraft(lvl)}
                  >
                    Stufe {lvl} ({lvl === 3 ? 'Leicht' : lvl === 4 ? 'Mittel' : 'Schwer'})
                  </button>
                ))}
              </div>
            </form>

            {config.customWords.length > 0 ? (
              <div className="chip-row">
                {config.customWords.map((cw) => (
                  <span key={cw.id} className="act-custom-word-pill">
                    <span>{cw.word}</span>
                    <span className="muted-xs mono">({cw.difficulty})</span>
                    <button
                      type="button"
                      className="act-word-del-btn"
                      onClick={() => handleDeleteCustomWord(cw.id)}
                      aria-label={`${cw.word} entfernen`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <span className="muted-xs">
                Eigene Einzelwörter bleiben lokal gespeichert und werden automatisch in passende Stufen gemischt.
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
