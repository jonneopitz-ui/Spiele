import React, { useState } from 'react';
import {
  BookOpen,
  Crown,
  Eye,
  Minus,
  Moon,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  Wand2,
} from 'lucide-react';
import { createId } from '../../core/db';
import type { SetupFormProps } from '../../core/types';
import {
  BUILTIN_WERWOLF_ROLES,
  buildPresetRoleCounts,
  getAllRoles,
  getFactionBadgeClass,
  getFactionLabel,
  saveCustomWerwolfRoles,
} from './roles';
import type {
  CustomRoleActionType,
  CustomRoleWakeFrequency,
  CustomWerwolfRoleDef,
  WerwolfConfig,
  WerwolfFaction,
} from './types';

export const WerwolfSetupForm: React.FC<SetupFormProps<WerwolfConfig>> = ({
  config,
  onChange,
  players = [],
  selectedPlayerIds = [],
}) => {
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customFaction, setCustomFaction] = useState<WerwolfFaction>('dorf');
  const [customDesc, setCustomDesc] = useState('');
  const [customWake, setCustomWake] = useState<CustomRoleWakeFrequency>('every_night');
  const [customAction, setCustomAction] = useState<CustomRoleActionType>('pick_player');

  const activePlayerCount =
    config.playMode === 'host' &&
    config.narratorPlayerId &&
    selectedPlayerIds.includes(config.narratorPlayerId)
      ? Math.max(0, selectedPlayerIds.length - 1)
      : selectedPlayerIds.length;

  const allRoles = getAllRoles(config.customRoles);
  const totalSelectedRoles = Object.values(config.roleCounts).reduce(
    (acc, n) => acc + Math.max(0, n),
    0
  );
  const wolfRolesCount = allRoles.reduce((acc, r) => {
    const cnt = config.roleCounts[r.id] ?? 0;
    if (
      r.faction === 'werwolf' ||
      r.id === 'weisser_werwolf'
    ) {
      return acc + cnt;
    }
    return acc;
  }, 0);

  const setRoleCount = (roleId: string, nextCount: number) => {
    const safe = Math.max(0, nextCount);
    const nextCounts = { ...config.roleCounts };
    if (safe === 0) {
      delete nextCounts[roleId];
    } else {
      nextCounts[roleId] = safe;
    }
    onChange({ ...config, roleCounts: nextCounts });
  };

  const applyPreset = (preset: 'klassik' | 'erweitert' | 'chaos') => {
    const targetCount = Math.max(4, activePlayerCount || 8);
    onChange({
      ...config,
      roleCounts: buildPresetRoleCounts(preset, targetCount),
    });
  };

  const autoFillVillagers = () => {
    if (activePlayerCount <= 0) return;
    const diff = activePlayerCount - totalSelectedRoles;
    if (diff > 0) {
      const currentVillagers = config.roleCounts.dorfbewohner ?? 0;
      setRoleCount('dorfbewohner', currentVillagers + diff);
    } else if (diff < 0) {
      const currentVillagers = config.roleCounts.dorfbewohner ?? 0;
      setRoleCount('dorfbewohner', Math.max(0, currentVillagers + diff));
    }
  };

  const handleAddCustomRole = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const created: CustomWerwolfRoleDef = {
      id: `custom_${createId()}`,
      name: trimmed,
      faction: customFaction,
      description: customDesc.trim() || 'Eigene Sonderrolle eurer Gruppe.',
      wakeFrequency: customWake,
      actionType: customWake === 'never' ? 'none' : customAction,
    };
    const nextCustomRoles = [...config.customRoles, created];
    saveCustomWerwolfRoles(nextCustomRoles);
    onChange({
      ...config,
      customRoles: nextCustomRoles,
      roleCounts: {
        ...config.roleCounts,
        [created.id]: 1,
      },
    });
    setCustomName('');
    setCustomDesc('');
    setShowCustomForm(false);
  };

  const handleDeleteCustomRole = (roleId: string) => {
    const nextCustomRoles = config.customRoles.filter((r) => r.id !== roleId);
    saveCustomWerwolfRoles(nextCustomRoles);
    const nextCounts = { ...config.roleCounts };
    delete nextCounts[roleId];
    onChange({
      ...config,
      customRoles: nextCustomRoles,
      roleCounts: nextCounts,
    });
  };

  const renderRoleSection = (
    title: string,
    rolesList: ReturnType<typeof getAllRoles>
  ) => (
    <div className="stack-xs">
      <span className="field-label" style={{ marginBottom: 2 }}>
        {title}
      </span>
      <div className="ww-role-picker-list">
        {rolesList.map((role) => {
          const count = config.roleCounts[role.id] ?? 0;
          const maxForRole = role.unique ? 1 : 16;
          return (
            <div
              key={role.id}
              className={`ww-role-picker-row ${count > 0 ? 'active' : ''}`}
            >
              <div className="ww-role-picker-info">
                <div className="ww-role-title-line">
                  <strong>{role.name}</strong>
                  <span className={`ww-faction-pill ${getFactionBadgeClass(role.faction)}`}>
                    {getFactionLabel(role.faction)}
                  </span>
                </div>
                <span className="muted-xs">{role.nightHint}</span>
              </div>

              <div className="ww-role-stepper">
                {role.isCustom && (
                  <button
                    type="button"
                    className="mini-icon-btn danger"
                    onClick={() => handleDeleteCustomRole(role.id)}
                    aria-label={`${role.name} löschen`}
                    title="Eigene Rolle löschen"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className="mini-icon-btn"
                  disabled={count <= 0}
                  onClick={() => setRoleCount(role.id, count - 1)}
                  aria-label={`${role.name} verringern`}
                >
                  <Minus size={14} />
                </button>
                <span className="mono ww-role-count">{count}</span>
                <button
                  type="button"
                  className="mini-icon-btn"
                  disabled={count >= maxForRole}
                  onClick={() => setRoleCount(role.id, count + 1)}
                  aria-label={`${role.name} erhöhen`}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="stack-md">
      {/* 1. Play Mode: Mit Erzähler:in vs Ohne Erzähler:in */}
      <div className="field-group">
        <label className="field-label">Spielmodus</label>
        <div className="mode-cards-grid">
          <button
            type="button"
            className={`mode-choice-card ${
              config.playMode === 'host' ? 'selected' : ''
            }`}
            onClick={() => onChange({ ...config, playMode: 'host' })}
          >
            <div className="mode-choice-head">
              <BookOpen size={17} />
              <strong>Mit Erzähler:in</strong>
            </div>
            <p className="muted-xs">
              Eine Person leitet mit praktischer Nacht-Checkliste; alle anderen sehen ihre geheime Rolle auf dem eigenen Handy.
            </p>
          </button>

          <button
            type="button"
            className={`mode-choice-card ${
              config.playMode === 'no_host' ? 'selected' : ''
            }`}
            onClick={() =>
              onChange({
                ...config,
                playMode: 'no_host',
                narratorPlayerId: null,
              })
            }
          >
            <div className="mode-choice-head">
              <Users size={17} />
              <strong>Ohne Erzähler:in</strong>
            </div>
            <p className="muted-xs">
              Alle spielen mit! Jede Rolle steuert ihre Nacht-Aktion direkt auf dem eigenen Handy.
            </p>
          </button>
        </div>
      </div>

      {/* 2a. Narrator Picker (only in 'host' mode) */}
      {config.playMode === 'host' && (
        <div className="field-group">
          <label className="field-label" htmlFor="ww-narrator-select">
            Wer ist Erzähler:in?
          </label>
          <select
            id="ww-narrator-select"
            className="input-field"
            value={config.narratorPlayerId ?? ''}
            onChange={(e) =>
              onChange({
                ...config,
                narratorPlayerId: e.target.value || null,
              })
            }
          >
            <option value="">Extern / Dieses Gerät (spielt nicht als Figur mit)</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (leitet – bekommt keine Rollenkarte)
              </option>
            ))}
          </select>
          <span className="muted-xs">
            Tipp: Falls die erzählende Person unten mit markiert ist, wird sie automatisch vom Rollen-Auslosen ausgenommen und als Erzähler:in gespeichert.
          </span>
        </div>
      )}

      {/* 2b. Wake-Up Mode (only in 'no_host' mode) */}
      {config.playMode === 'no_host' && (
        <div className="field-group">
          <label className="field-label">Aufwach-Steuerung (Ohne Erzähler:in)</label>
          <div className="mode-cards-grid">
            <button
              type="button"
              className={`mode-choice-card ${
                config.wakeMode === 'speech' ? 'selected' : ''
              }`}
              onClick={() => onChange({ ...config, wakeMode: 'speech' })}
            >
              <div className="mode-choice-head">
                <Volume2 size={17} />
                <strong>Sprachausgabe</strong>
              </div>
              <p className="muted-xs">
                Ein Tisch-Handy sagt alle Rollen laut an (inkl. Tarn-Timer für tote Rollen). Echte „Augen zu“-Stimmung!
              </p>
            </button>

            <button
              type="button"
              className={`mode-choice-card ${
                config.wakeMode === 'silent' ? 'selected' : ''
              }`}
              onClick={() => onChange({ ...config, wakeMode: 'silent' })}
            >
              <div className="mode-choice-head">
                <Moon size={17} />
                <strong>Stiller Handy-Modus</strong>
              </div>
              <p className="muted-xs">
                Alle schauen verdeckt aufs Handy; Schlafende bekommen einen interaktiven Mond-Tarn-Screen.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* 3. House Rules Toggles */}
      <div className="stack-xs">
        <span className="field-label">Regel-Optionen</span>

        <div className="theme-toggle-row">
          <div className="player-ident">
            <Eye size={16} />
            <div>
              <div className="theme-preset-title">Rollen bei Tod aufdecken</div>
              <div className="theme-preset-sub">
                Zeigt nach Nacht oder Lynch öffentlich an, welche Rolle die gestorbene Person hatte
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.revealRoleOnDeath}
            className={`theme-switch-btn ${config.revealRoleOnDeath ? 'on' : ''}`}
            onClick={() =>
              onChange({
                ...config,
                revealRoleOnDeath: !config.revealRoleOnDeath,
              })
            }
          >
            <span className="theme-switch-thumb" />
          </button>
        </div>

        <div className="theme-toggle-row">
          <div className="player-ident">
            <Crown size={16} />
            <div>
              <div className="theme-preset-title">Bürgermeister:innen-Wahl an Tag 1</div>
              <div className="theme-preset-sub">
                Wählt direkt nach Nacht 1 eine:n Bürgermeister:in (Doppelstimme)
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.mayorElectionDay1}
            className={`theme-switch-btn ${config.mayorElectionDay1 ? 'on' : ''}`}
            onClick={() =>
              onChange({
                ...config,
                mayorElectionDay1: !config.mayorElectionDay1,
              })
            }
          >
            <span className="theme-switch-thumb" />
          </button>
        </div>

        {(config.roleCounts.goethe ?? 0) > 0 && (
          <div className="theme-toggle-row">
            <div className="player-ident">
              <Sparkles size={16} />
              <div>
                <div className="theme-preset-title">Goethe: Verzauberungen / Nacht</div>
                <div className="theme-preset-sub">
                  Verzauberte müssen für immer in Reimen sprechen
                </div>
              </div>
            </div>
            <div className="segmented-control" style={{ width: 92 }}>
              <button
                type="button"
                className={config.goetheTargetsPerNight === 1 ? 'active' : ''}
                onClick={() => onChange({ ...config, goetheTargetsPerNight: 1 })}
              >
                1
              </button>
              <button
                type="button"
                className={config.goetheTargetsPerNight === 2 ? 'active' : ''}
                onClick={() => onChange({ ...config, goetheTargetsPerNight: 2 })}
              >
                2
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. Role Presets & Balance Summary */}
      <div className="stack-xs">
        <div className="section-row-head">
          <span className="field-label" style={{ marginBottom: 0 }}>
            Rollen-Deck ({totalSelectedRoles} gewählt)
          </span>
          <span className="muted-xs">
            Wölfe: <strong className="mono">{wolfRolesCount}</strong>
          </span>
        </div>

        <div className="chip-row">
          <button
            type="button"
            className="pill-btn"
            onClick={() => applyPreset('klassik')}
          >
            Klassik
          </button>
          <button
            type="button"
            className="pill-btn"
            onClick={() => applyPreset('erweitert')}
          >
            Spezial-Mix
          </button>
          <button
            type="button"
            className="pill-btn"
            onClick={() => applyPreset('chaos')}
          >
            Chaos + Goethe
          </button>
          <button
            type="button"
            className="pill-btn"
            onClick={() => setShowCustomForm((v) => !v)}
          >
            <Wand2 size={13} />
            <span>+ Eigene Rolle</span>
          </button>
        </div>

        {activePlayerCount > 0 && totalSelectedRoles !== activePlayerCount && (
          <div className="ww-balance-bar">
            <span className="muted-xs">
              Du hast <strong>{activePlayerCount}</strong> aktive Spieler:innen gewählt, aber{' '}
              <strong>{totalSelectedRoles}</strong> Rollen eingestellt.
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={autoFillVillagers}
            >
              {totalSelectedRoles < activePlayerCount
                ? `+${activePlayerCount - totalSelectedRoles} Dorfbewohner:innen`
                : 'Anpassen'}
            </button>
          </div>
        )}
      </div>

      {/* Quick Inline Custom Role Creator */}
      {showCustomForm && (
        <form
          className="ww-custom-role-box stack-sm"
          onSubmit={handleAddCustomRole}
        >
          <div className="section-row-head">
            <strong>Neue eigene Rolle erstellen</strong>
            <button
              type="button"
              className="text-btn"
              onClick={() => setShowCustomForm(false)}
            >
              Schließen
            </button>
          </div>

          <input
            type="text"
            className="input-field"
            placeholder="Rollenname (z. B. Bärenführer:in, Ritter:in…)"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            maxLength={32}
          />

          <div className="segmented-control">
            <button
              type="button"
              className={customFaction === 'dorf' ? 'active' : ''}
              onClick={() => setCustomFaction('dorf')}
            >
              Dorf
            </button>
            <button
              type="button"
              className={customFaction === 'werwolf' ? 'active' : ''}
              onClick={() => setCustomFaction('werwolf')}
            >
              Werwölfe
            </button>
            <button
              type="button"
              className={customFaction === 'solo' ? 'active' : ''}
              onClick={() => setCustomFaction('solo')}
            >
              Solo
            </button>
          </div>

          <input
            type="text"
            className="input-field"
            placeholder="Kurzbeschreibung der Rolle (auf dem Handy sichtbar)…"
            value={customDesc}
            onChange={(e) => setCustomDesc(e.target.value)}
            maxLength={160}
          />

          <div className="stack-xs">
            <span className="muted-xs">Nacht-Rhythmus:</span>
            <div className="segmented-control">
              <button
                type="button"
                className={customWake === 'never' ? 'active' : ''}
                onClick={() => setCustomWake('never')}
              >
                Schläft
              </button>
              <button
                type="button"
                className={customWake === 'night1' ? 'active' : ''}
                onClick={() => setCustomWake('night1')}
              >
                Nur N1
              </button>
              <button
                type="button"
                className={customWake === 'every_night' ? 'active' : ''}
                onClick={() => setCustomWake('every_night')}
              >
                Jede Nacht
              </button>
            </div>
          </div>

          {customWake !== 'never' && (
            <div className="segmented-control">
              <button
                type="button"
                className={customAction === 'none' ? 'active' : ''}
                onClick={() => setCustomAction('none')}
              >
                Nur Aufrufen
              </button>
              <button
                type="button"
                className={customAction === 'pick_player' ? 'active' : ''}
                onClick={() => setCustomAction('pick_player')}
              >
                1 Person wählen
              </button>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-sm btn-full"
            disabled={!customName.trim()}
          >
            <Plus size={15} />
            <span>Rolle speichern &amp; hinzufügen</span>
          </button>
        </form>
      )}

      {/* 5. Grouped Role Lists */}
      {renderRoleSection(
        'Dorf-Rollen',
        BUILTIN_WERWOLF_ROLES.filter((r) => r.faction === 'dorf')
      )}
      {renderRoleSection(
        'Werwolf-Rollen',
        BUILTIN_WERWOLF_ROLES.filter(
          (r) => r.faction === 'werwolf' || r.id === 'weisser_werwolf'
        )
      )}
      {renderRoleSection(
        'Dritte Partei & Sonderrollen',
        BUILTIN_WERWOLF_ROLES.filter(
          (r) => r.faction === 'solo' && r.id !== 'weisser_werwolf'
        )
      )}
      {config.customRoles.length > 0 &&
        renderRoleSection(
          'Eigene Rollen eurer Runde',
          allRoles.filter((r) => r.isCustom)
        )}
    </div>
  );
};
