import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  RotateCcw,
  UserPlus,
  X,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { getPlayerColor, getPlayerName } from '../../core/stats';
import type { Match, Player } from '../../core/types';
import {
  calculateDalmutiRound,
  getDalmutiRoleMeta,
  getRoleForPosition,
} from './scoring';
import type { DalmutiConfig, DalmutiRoleId, DalmutiRoundData } from './types';

interface DalmutiRoundEntryProps {
  match: Match<DalmutiConfig, DalmutiRoundData>;
  players: Player[];
  roundNumber: number;
  activePlayerIds: string[];
  previousRoles: Record<string, DalmutiRoleId>;
  initialRanking?: string[];
  isEditing?: boolean;
  onOpenAddPlayer?: () => void;
  onCancel: () => void;
  onCommit: (scores: Record<string, number>, data: DalmutiRoundData) => Promise<void>;
}

export const DalmutiRoundEntry: React.FC<DalmutiRoundEntryProps> = ({
  match,
  players,
  roundNumber,
  activePlayerIds,
  previousRoles,
  initialRanking,
  isEditing = false,
  onOpenAddPlayer,
  onCancel,
  onCommit,
}) => {
  const [ranking, setRanking] = useState<string[]>(() =>
    initialRanking ? [...initialRanking] : []
  );
  const [saving, setSaving] = useState(false);

  const remainingIds = useMemo(
    () => activePlayerIds.filter((pid) => !ranking.includes(pid)),
    [activePlayerIds, ranking]
  );

  const isComplete =
    ranking.length === activePlayerIds.length && activePlayerIds.length > 0;

  const tapPlayer = (pid: string) => {
    if (ranking.includes(pid)) return;
    const next = [...ranking, pid];
    const stillLeft = activePlayerIds.filter((id) => !next.includes(id));
    // Auto-place the final remaining person as Große:r Diener:in
    if (stillLeft.length === 1) {
      next.push(stillLeft[0]);
    }
    setRanking(next);
  };

  const removeFromRanking = (pid: string) => {
    setRanking((prev) => prev.filter((id) => id !== pid));
  };

  const moveRanked = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= ranking.length) return;
    setRanking((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSave = async () => {
    if (!isComplete || saving) return;
    setSaving(true);
    try {
      const result = calculateDalmutiRound(ranking, match.config);
      await onCommit(result.scores, result.data);
    } finally {
      setSaving(false);
    }
  };

  const isPointsMode = match.config.scoringMode === 'points';
  const totalCount = activePlayerIds.length;

  return (
    <div className="wizard-shell">
      <div className="wizard-header">
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Zurück">
          <ArrowLeft size={20} />
        </button>
        <div className="wizard-title">
          <strong>
            Runde {roundNumber} {isEditing ? 'bearbeiten' : 'eintragen'}
          </strong>
          <span className="muted-xs">
            In Ausgeh-Reihenfolge antippen ({ranking.length}/{totalCount})
          </span>
        </div>
        {!isEditing && onOpenAddPlayer ? (
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenAddPlayer}
            aria-label="Neue:n Spieler:in hinzufügen"
            title="Spieler:in hinzufügen"
          >
            <UserPlus size={19} />
          </button>
        ) : (
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Abbrechen">
            <X size={20} />
          </button>
        )}
      </div>

      <div className="wizard-body stack-md">
        {/* Remaining Players to Tap */}
        {remainingIds.length > 0 && (
          <div className="card-section stack-sm">
            <div className="section-row-head">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Wer ist als Nächstes raus? (Platz {ranking.length + 1})
              </span>
              <span
                className="role-pill"
                style={{
                  borderColor: getDalmutiRoleMeta(
                    getRoleForPosition(ranking.length, totalCount)
                  ).color,
                  color: getDalmutiRoleMeta(
                    getRoleForPosition(ranking.length, totalCount)
                  ).color,
                }}
              >
                {getDalmutiRoleMeta(getRoleForPosition(ranking.length, totalCount)).label}
              </span>
            </div>

            <div className="dalmuti-tap-grid">
              {remainingIds.map((pid) => {
                const name = getPlayerName(pid, players, match);
                const color = getPlayerColor(
                  pid,
                  players,
                  match.playerIds.indexOf(pid)
                );
                const prevRole = previousRoles[pid]
                  ? getDalmutiRoleMeta(previousRoles[pid])
                  : null;

                return (
                  <button
                    key={pid}
                    type="button"
                    className="dalmuti-tap-btn"
                    onClick={() => tapPlayer(pid)}
                  >
                    <div className="player-ident">
                      <PlayerAvatarDot
                        playerId={pid}
                        players={players}
                        name={name}
                        color={color}
                        size={26}
                      />
                      <strong className="tap-player-name">{name}</strong>
                    </div>
                    {prevRole && (
                      <span className="muted-xs" style={{ color: prevRole.color }}>
                        vorher: {prevRole.shortLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Current Ranking Preview */}
        <div className="card-section stack-sm">
          <div className="section-row-head">
            <span className="field-label" style={{ marginBottom: 0 }}>
              Ausgeh-Reihenfolge ({ranking.length}/{totalCount})
            </span>
            {ranking.length > 0 && (
              <button
                type="button"
                className="text-btn"
                onClick={() => setRanking([])}
              >
                <RotateCcw size={13} />
                <span>Leeren</span>
              </button>
            )}
          </div>

          {ranking.length === 0 ? (
            <p className="muted-xs">
              Tippe oben die erste Person an, die alle Karten losgeworden ist. Die letzte verbleibende Person wird automatisch als Große:r Diener:in eingetragen.
            </p>
          ) : (
            <div className="order-list">
              {ranking.map((pid, idx) => {
                const name = getPlayerName(pid, players, match);
                const color = getPlayerColor(
                  pid,
                  players,
                  match.playerIds.indexOf(pid)
                );
                const role = getDalmutiRoleMeta(
                  getRoleForPosition(idx, totalCount)
                );
                const pts = isPointsMode ? Math.max(0, totalCount - 1 - idx) : 0;

                return (
                  <div key={pid} className="dalmuti-ranked-row">
                    <div className="dalmuti-ranked-left">
                      <span className="rank-num mono">{idx + 1}.</span>
                      <PlayerAvatarDot
                        playerId={pid}
                        players={players}
                        name={name}
                        color={color}
                        size={26}
                      />
                      <div className="dalmuti-ranked-info">
                        <strong>{name}</strong>
                        <span
                          className="role-inline-label"
                          style={{ color: role.color }}
                        >
                          {role.label}
                        </span>
                      </div>
                    </div>

                    <div className="order-actions">
                      {isPointsMode && (
                        <span
                          className={`delta-badge compact-delta mono ${
                            pts > 0 ? 'pos' : 'zero'
                          }`}
                        >
                          +{pts}
                        </span>
                      )}
                      <button
                        type="button"
                        className="mini-icon-btn"
                        disabled={idx === 0}
                        onClick={() => moveRanked(idx, -1)}
                        aria-label="Nach oben"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="mini-icon-btn"
                        disabled={idx === ranking.length - 1}
                        onClick={() => moveRanked(idx, 1)}
                        aria-label="Nach unten"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="mini-icon-btn danger"
                        onClick={() => removeFromRanking(pid)}
                        aria-label="Entfernen"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="wizard-footer">
        <button
          type="button"
          className="btn btn-primary btn-full btn-lg"
          disabled={!isComplete || saving}
          onClick={handleSave}
        >
          <Check size={20} />
          <span>
            {saving
              ? 'Speichert…'
              : !isComplete
              ? `Noch ${remainingIds.length} ${
                  remainingIds.length === 1 ? 'Person' : 'Personen'
                } antippen`
              : isEditing
              ? 'Änderungen speichern'
              : 'Runde speichern'}
          </span>
        </button>
      </div>
    </div>
  );
};
