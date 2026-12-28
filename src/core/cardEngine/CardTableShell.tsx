import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Monitor,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { getPlayerColor, getPlayerName } from '../stats';
import type { Match, Player } from '../types';
import type { TableSeatIdentity } from './types';

const SEAT_STORAGE_PREFIX = 'spieleblock_card_seat_v1_';

export function loadSavedTableSeat(matchId: string): TableSeatIdentity | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${SEAT_STORAGE_PREFIX}${matchId}`);
    if (!raw) return null;
    return JSON.parse(raw) as TableSeatIdentity;
  } catch {
    return null;
  }
}

export function saveTableSeat(
  matchId: string,
  seat: TableSeatIdentity | null
): void {
  if (typeof window === 'undefined') return;
  const key = `${SEAT_STORAGE_PREFIX}${matchId}`;
  if (!seat) localStorage.removeItem(key);
  else localStorage.setItem(key, JSON.stringify(seat));
}

interface CardTableShellProps {
  title: string;
  subtitle: string;
  match: Match;
  players: Player[];
  seat: TableSeatIdentity | null;
  onSelectSeat: (seat: TableSeatIdentity | null) => void;
  onBack: () => void;
  allowPassPhone?: boolean;
  allowTableMode?: boolean;
  headerActions?: React.ReactNode;
  children: (ctx: {
    seat: TableSeatIdentity;
    privacyVeil: boolean;
    setPrivacyVeil: React.Dispatch<React.SetStateAction<boolean>>;
  }) => React.ReactNode;
}

export const CardTableShell: React.FC<CardTableShellProps> = ({
  title,
  subtitle,
  match,
  players,
  seat,
  onSelectSeat,
  onBack,
  allowPassPhone = true,
  allowTableMode = true,
  headerActions,
  children,
}) => {
  const [privacyVeil, setPrivacyVeil] = useState(false);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const chooseSeat = (next: TableSeatIdentity | null) => {
    saveTableSeat(match.id, next);
    setPrivacyVeil(false);
    onSelectSeat(next);
  };

  // Anti-Spoiler Seat Picker Gate before showing any private hand!
  if (!seat) {
    return (
      <div className="page-stack">
        <div className="top-bar">
          <button
            type="button"
            className="icon-btn"
            onClick={onBack}
            aria-label="Zurück"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="top-bar-title">
            <strong>{title}</strong>
            <span className="muted-xs">{subtitle}</span>
          </div>
          <div style={{ width: 40 }} />
        </div>

        <div className="surface-card stack-md">
          <div className="stack-xs">
            <h3 className="card-title">Welcher Platz am Tisch bist du?</h3>
            <p className="muted-xs" style={{ margin: 0 }}>
              Wähle deinen Namen für den Multi-Handy-Modus (nur du siehst deine Handkarten) – oder spielt gemeinsam an einem Gerät.
            </p>
          </div>

          <div className="sb-seat-grid">
            {match.playerIds.map((pid, idx) => (
              <button
                key={pid}
                type="button"
                className="sb-seat-card"
                onClick={() => chooseSeat({ kind: 'player', playerId: pid })}
              >
                <PlayerAvatarDot
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  color={colorOf(pid, idx)}
                  size={28}
                />
                <StyledPlayerName
                  playerId={pid}
                  players={players}
                  name={nameOf(pid)}
                  as="strong"
                />
              </button>
            ))}
          </div>

          <div className="stack-xs">
            {allowPassPhone && (
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => chooseSeat({ kind: 'pass_phone' })}
              >
                <Smartphone size={16} />
                <span>Ein Handy (rumgeben mit Sichtschutz)</span>
              </button>
            )}
            {allowTableMode && (
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => chooseSeat({ kind: 'table' })}
              >
                <Monitor size={16} />
                <span>Tisch-Ansicht (nur offener Spieltisch)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const seatBadge =
    seat.kind === 'player'
      ? nameOf(seat.playerId)
      : seat.kind === 'pass_phone'
      ? 'Ein Handy'
      : 'Tisch-Ansicht';

  return (
    <div className="page-stack">
      <div className="top-bar">
        <button
          type="button"
          className="icon-btn"
          onClick={onBack}
          aria-label="Zurück"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="top-bar-title">
          <strong>{title}</strong>
          <span className="muted-xs">
            {subtitle} · {seatBadge}
          </span>
        </div>

        <div className="row-actions" style={{ gap: 6 }}>
          {headerActions}
          {seat.kind !== 'table' && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setPrivacyVeil((v) => !v)}
              aria-label="Sichtschutz umschalten"
              title={privacyVeil ? 'Karten wieder zeigen' : 'Sichtschutz'}
            >
              {privacyVeil ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={() => chooseSeat(null)}
            aria-label="Sitzplatz wechseln"
            title="Sitzplatz / Modus wechseln"
          >
            <UserCheck size={18} />
          </button>
        </div>
      </div>

      {children({ seat, privacyVeil, setPrivacyVeil })}
    </div>
  );
};
