import React, { useState } from 'react';
import { Crown, Eye, Lock, LockOpen, ShieldCheck } from 'lucide-react';
import {
  canClaimMatchHost,
  canToggleMatchWriteProtection,
  isMatchHost,
  isMatchReadOnly,
} from '../core/hostLock';
import type { Match } from '../core/types';

interface MatchHostBarProps {
  match: Match;
  currentUid: string | null;
  adminModeActive: boolean;
  isCloudWorkspace: boolean;
  onToggleWriteProtected: (nextLocked: boolean) => Promise<void>;
  onClaimHost: () => Promise<void>;
}

export const MatchHostBar: React.FC<MatchHostBarProps> = ({
  match,
  currentUid,
  adminModeActive,
  isCloudWorkspace,
  onToggleWriteProtected,
  onClaimHost,
}) => {
  const [busy, setBusy] = useState(false);

  if (!isCloudWorkspace) return null;

  const isHost = isMatchHost(match, currentUid);
  const readOnly = isMatchReadOnly(
    match,
    currentUid,
    adminModeActive,
    isCloudWorkspace
  );
  const canToggle = canToggleMatchWriteProtection(
    match,
    currentUid,
    adminModeActive,
    isCloudWorkspace
  );
  const canClaim = canClaimMatchHost(
    match,
    currentUid,
    adminModeActive,
    isCloudWorkspace
  );
  const isLocked = Boolean(match.writeProtected);
  const hostLabel = isHost ? 'Du' : match.hostName || 'Kein Host';

  const handleToggle = async () => {
    if (busy || !canToggle) return;
    setBusy(true);
    try {
      await onToggleWriteProtected(!isLocked);
    } finally {
      setBusy(false);
    }
  };

  const handleClaim = async () => {
    if (busy || !canClaim) return;
    setBusy(true);
    try {
      await onClaimHost();
    } finally {
      setBusy(false);
    }
  };

  // Read-Only Viewer Banner (when another host enabled Schreibschutz)
  if (readOnly) {
    return (
      <div className="match-host-bar locked-viewer" role="status">
        <div className="match-host-main">
          <div className="match-host-icon locked">
            <Lock size={15} />
          </div>
          <div className="match-host-copy">
            <strong>Schreibschutz aktiv · Nur Ansicht</strong>
            <span className="muted-xs">
              Host: {match.hostName || 'Spiel-Host'} – du siehst alle Punkte live, kannst aber nichts verändern.
            </span>
          </div>
        </div>
        <span className="tag tag-gold">
          <Eye size={11} /> Live
        </span>
      </div>
    );
  }

  return (
    <div
      className={`match-host-bar ${isLocked ? 'locked-host' : ''} ${
        adminModeActive && !isHost ? 'admin-override' : ''
      }`}
    >
      <div className="match-host-main">
        <div className={`match-host-icon ${isLocked ? 'locked' : ''}`}>
          {isLocked ? <Lock size={15} /> : <Crown size={15} />}
        </div>
        <div className="match-host-copy">
          <div className="match-host-title-row">
            <strong>
              {match.hostUid ? `Host: ${hostLabel}` : 'Noch kein Host'}
            </strong>
            {adminModeActive && !isHost && (
              <span className="tag tag-gold">
                <ShieldCheck size={11} /> Admin
              </span>
            )}
          </div>
          <span className="muted-xs">
            {canToggle
              ? isLocked
                ? 'Schreibschutz an – nur du kannst Punkte ändern.'
                : 'Schreibschutz aus – alle in der Gruppe dürfen eintragen.'
              : match.hostUid
              ? 'Alle in der Gruppe dürfen aktuell Punkte eintragen.'
              : 'Übernehme den Host, um bei Bedarf Schreibschutz zu nutzen.'}
          </span>
        </div>
      </div>

      <div className="match-host-controls">
        {canClaim && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={busy}
            onClick={() => void handleClaim()}
          >
            <Crown size={13} />
            <span>Host übernehmen</span>
          </button>
        )}

        {canToggle && (
          <label className="host-switch-wrap">
            <span className="host-switch-label">
              {isLocked ? (
                <>
                  <Lock size={12} /> Schutz
                </>
              ) : (
                <>
                  <LockOpen size={12} /> Schutz
                </>
              )}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isLocked}
              aria-label="Schreibschutz für diese Partie umschalten"
              className={`theme-switch-btn ${isLocked ? 'on' : ''}`}
              disabled={busy}
              onClick={() => void handleToggle()}
            >
              <span className="theme-switch-thumb" />
            </button>
          </label>
        )}
      </div>
    </div>
  );
};
