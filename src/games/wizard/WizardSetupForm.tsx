import React from 'react';
import {
  Ban,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { PlayModeSelector } from '../../core/cardEngine';
import type { SetupFormProps } from '../../core/types';
import {
  ALL_WIZARD_SPECIAL_IDS,
  WIZARD_SPECIAL_CARDS,
  getStandardTotalRounds,
} from './scoring';
import type { WizardConfig, WizardSpecialCardId } from './types';

export const WizardSetupForm: React.FC<SetupFormProps<WizardConfig>> = ({
  config,
  onChange,
  selectedPlayerIds = [],
}) => {
  const playerCount = Math.max(3, Math.min(6, selectedPlayerIds.length || 4));
  const stdRounds = getStandardTotalRounds(playerCount);

  const toggleSpecialCard = (id: WizardSpecialCardId) => {
    const exists = config.specialCards.includes(id);
    const next = exists
      ? config.specialCards.filter((x) => x !== id)
      : [...config.specialCards, id];
    onChange({ ...config, specialCards: next });
  };

  return (
    <div className="stack-md">
      <PlayModeSelector
        value={config.playMode ?? 'scoring'}
        onChange={(nextMode) => onChange({ ...config, playMode: nextMode })}
        scoringDescription="Mit echten Wizard-Karten spielen – die App führt den Wahrheitsblock & alle Statistiken."
        digitalDescription="Komplett digital am Spieltisch inkl. Stich-Engine, Bedienzwang & allen 9 Sonderkarten."
      />

      {/* 1. Edition: Grundspiel vs Jubiläumsausgabe */}
      <div className="field-group">
        <label className="field-label">Ausgabe</label>
        <div className="mode-cards-grid">
          <button
            type="button"
            className={`mode-choice-card ${
              config.edition === 'basic' ? 'selected' : ''
            }`}
            onClick={() => onChange({ ...config, edition: 'basic' })}
          >
            <div className="mode-choice-head">
              <Wand2 size={17} />
              <strong>Grundspiel</strong>
            </div>
            <p className="muted-xs">
              Klassische 60 Charakterkarten (4 Farben 1–13, 4 Wizards, 4 Narren).
            </p>
          </button>

          <button
            type="button"
            className={`mode-choice-card ${
              config.edition === 'anniversary' ? 'selected' : ''
            }`}
            onClick={() =>
              onChange({
                ...config,
                edition: 'anniversary',
                specialCards:
                  config.specialCards.length > 0
                    ? config.specialCards
                    : [...ALL_WIZARD_SPECIAL_IDS],
              })
            }
          >
            <div className="mode-choice-head">
              <Sparkles size={17} />
              <strong>Jubiläumsausgabe</strong>
            </div>
            <p className="muted-xs">
              Mit bis zu 9 Sonderkarten (inkl. Bombe, Wolke ±1, Drache, Fee, Hexe &amp; Vampir).
            </p>
          </button>
        </div>
      </div>

      {/* Special Cards Selection (only in Anniversary Edition) */}
      {config.edition === 'anniversary' && (
        <div className="wiz-special-box stack-sm">
          <div className="section-row-head">
            <span className="field-label" style={{ marginBottom: 0 }}>
              Aktive Sonderkarten ({config.specialCards.length}/9)
            </span>
            <div className="row-actions" style={{ gap: 6 }}>
              <button
                type="button"
                className="text-btn"
                onClick={() =>
                  onChange({
                    ...config,
                    specialCards: [...ALL_WIZARD_SPECIAL_IDS],
                  })
                }
              >
                Alle 9
              </button>
              <button
                type="button"
                className="text-btn"
                onClick={() =>
                  onChange({
                    ...config,
                    specialCards: WIZARD_SPECIAL_CARDS.filter(
                      (c) => c.group === 'classic6'
                    ).map((c) => c.id),
                  })
                }
              >
                Ohne Hexe/Vampir
              </button>
            </div>
          </div>

          <div className="chip-row">
            {WIZARD_SPECIAL_CARDS.map((card) => {
              const active = config.specialCards.includes(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  className={`pill-btn ${active ? 'active' : ''}`}
                  onClick={() => toggleSpecialCard(card.id)}
                  title={card.shortRule}
                >
                  {card.name}
                </button>
              );
            })}
          </div>

          <span className="muted-xs">
            Tipp: Bei aktiver <strong>Bombe</strong> und <strong>Wolke</strong> blendet der Block direkt die passenden Schalter (1 Stich weniger bzw. ±1 Vorhersage) ein.
          </span>
        </div>
      )}

      {/* 2. Bidding Rules (Plus/Minus Eins default ON!) */}
      <div className="stack-xs">
        <span className="field-label">Vorhersage-Regeln</span>

        <div className="theme-toggle-row">
          <div className="player-ident">
            <Ban size={16} />
            <div>
              <div className="theme-preset-title">
                Stichzahl darf nicht aufgehen
              </div>
              <div className="theme-preset-sub">
                Plus/Minus Eins: Die letzte Person darf die Zahl, bei der alle Tipps genau aufgehen, nicht ansagen (Standard)
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.forbidEqualBids}
            className={`theme-switch-btn ${config.forbidEqualBids ? 'on' : ''}`}
            onClick={() =>
              onChange({
                ...config,
                forbidEqualBids: !config.forbidEqualBids,
              })
            }
          >
            <span className="theme-switch-thumb" />
          </button>
        </div>

        <div className="theme-toggle-row">
          <div className="player-ident">
            <Eye size={16} />
            <div>
              <div className="theme-preset-title">
                Stirn-Runde in Runde 1 (Hellsehen)
              </div>
              <div className="theme-preset-sub">
                In der ersten Runde siehst du deine eigene Karte nicht – alle anderen sehen sie offen (wie an der Stirn gehalten)
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.blindRound1 !== false}
            className={`theme-switch-btn ${config.blindRound1 !== false ? 'on' : ''}`}
            onClick={() =>
              onChange({
                ...config,
                blindRound1: config.blindRound1 === false,
              })
            }
          >
            <span className="theme-switch-thumb" />
          </button>
        </div>

        <div className="theme-toggle-row">
          <div className="player-ident">
            <EyeOff size={16} />
            <div>
              <div className="theme-preset-title">Verdeckter Tipp</div>
              <div className="theme-preset-sub">
                Alle geben ihre Stichvorhersage geheim ein – danach werden alle Tipps gleichzeitig enthüllt
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.hiddenBids}
            className={`theme-switch-btn ${config.hiddenBids ? 'on' : ''}`}
            onClick={() =>
              onChange({
                ...config,
                hiddenBids: !config.hiddenBids,
              })
            }
          >
            <span className="theme-switch-thumb" />
          </button>
        </div>
      </div>

      {/* 3. Round Structure / Variant */}
      <div className="field-group">
        <label className="field-label">
          <Layers size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Runden-Modus
        </label>
        <div className="segmented-control">
          <button
            type="button"
            className={config.variant === 'standard' ? 'active' : ''}
            onClick={() => onChange({ ...config, variant: 'standard' })}
          >
            Standard ({stdRounds} Rd.)
          </button>
          <button
            type="button"
            className={config.variant === 'maximus' ? 'active' : ''}
            onClick={() => onChange({ ...config, variant: 'maximus' })}
          >
            <Flame size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} />
            Maximus (5 Rd.)
          </button>
          <button
            type="button"
            className={config.variant === 'custom' ? 'active' : ''}
            onClick={() =>
              onChange({
                ...config,
                variant: 'custom',
                customTotalRounds: config.customTotalRounds || Math.min(10, stdRounds),
              })
            }
          >
            Kurz / Eigen
          </button>
        </div>

        {config.variant === 'maximus' && (
          <span className="muted-xs">
            Wizard Maximus: 5 Runden mit jeweils allen Karten (Trumpf: Blau → Rot → Grün → Gelb → Ohne).
          </span>
        )}

        {config.variant === 'custom' && (
          <div className="inline-input-row" style={{ marginTop: 6 }}>
            <span className="muted-sm">Rundenanzahl:</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={stdRounds}
              className="input-field compact-num"
              value={config.customTotalRounds ?? Math.min(10, stdRounds)}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                onChange({
                  ...config,
                  customTotalRounds: Number.isFinite(v)
                    ? Math.max(1, Math.min(stdRounds, v))
                    : 10,
                });
              }}
            />
            <span className="muted-xs">(max. {stdRounds})</span>
          </div>
        )}
      </div>
    </div>
  );
};
