import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Coffee,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCw,
  Smartphone,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import { useDesign } from '../designContext';
import { getPlayerColor, getPlayerName } from '../stats';
import type { Match, Player } from '../types';
import { TabletopBackdrop } from './TabletopBackdrop';
import type { TableSeatIdentity, TableThemeId } from './types';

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

async function enterLandscapeFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    // Ignore on browsers without Fullscreen API (e.g. iOS Safari)
  }
  try {
    const orient = screen.orientation as unknown as {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orient && typeof orient.lock === 'function') {
      await orient.lock('landscape');
    }
  } catch {
    // Ignore when orientation lock is unsupported or blocked
  }
}

async function exitLandscapeFullscreen(): Promise<void> {
  try {
    const orient = screen.orientation as unknown as { unlock?: () => void };
    if (orient && typeof orient.unlock === 'function') {
      orient.unlock();
    }
  } catch {
    // Ignore
  }
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // Ignore
  }
}

interface CardTableShellProps {
  title: string;
  subtitle: string;
  /** Game-specific tabletop atmosphere & center emblem */
  tableTheme?: TableThemeId;
  match: Match;
  players: Player[];
  seat: TableSeatIdentity | null;
  onSelectSeat: (seat: TableSeatIdentity | null) => void;
  onBack: () => void;
  allowPassPhone?: boolean;
  allowTableMode?: boolean;
  headerActions?: React.ReactNode;
  /** Optional collapsible scoreboard / standings drawer rendered ONLY when user taps the Trophy HUD button */
  scoreboardDrawer?: React.ReactNode;
  /** Optional dedicated "Tisch & Pause" drawer with its own visible Coffee HUD button */
  tableDrawer?: React.ReactNode;
  /** Optional count badge shown on the Coffee/Pause HUD button when players are paused */
  pausedCount?: number;
  children: (ctx: {
    seat: TableSeatIdentity;
    privacyVeil: boolean;
    setPrivacyVeil: React.Dispatch<React.SetStateAction<boolean>>;
  }) => React.ReactNode;
}

export const CardTableShell: React.FC<CardTableShellProps> = ({
  title,
  subtitle,
  tableTheme = 'flip7-classic',
  match,
  players,
  seat,
  onSelectSeat,
  onBack,
  allowPassPhone = true,
  allowTableMode = true,
  headerActions,
  scoreboardDrawer,
  tableDrawer,
  pausedCount = 0,
  children,
}) => {
  const { designStyle, resolvedTheme } = useDesign();
  const [privacyVeil, setPrivacyVeil] = useState(false);
  const [showScoreDrawer, setShowScoreDrawer] = useState(false);
  const [showTableDrawer, setShowTableDrawer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const [dismissedRotateHint, setDismissedRotateHint] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      // Cleanly unlock orientation when leaving the digital table
      if (document.fullscreenElement) {
        void exitLandscapeFullscreen();
      }
    };
  }, []);

  const nameOf = (pid: string) => getPlayerName(pid, players, match);
  const colorOf = (pid: string, idx = 0) => getPlayerColor(pid, players, idx);

  const chooseSeat = (next: TableSeatIdentity | null) => {
    saveTableSeat(match.id, next);
    setPrivacyVeil(false);
    setShowScoreDrawer(false);
    setShowTableDrawer(false);
    onSelectSeat(next);
  };

  const handleToggleLandscape = () => {
    if (isFullscreen) {
      void exitLandscapeFullscreen();
    } else {
      void enterLandscapeFullscreen();
    }
  };

  const handleBack = () => {
    if (document.fullscreenElement) {
      void exitLandscapeFullscreen();
    }
    onBack();
  };

  const stageClasses = `sb-table-stage sb-table-theme-${designStyle} sb-table-${resolvedTheme} sb-game-${tableTheme}`;

  // Anti-Spoiler Seat Picker Gate rendered directly over the digital tabletop!
  if (!seat) {
    return (
      <div className={stageClasses}>
        <div className="sb-table-felt" aria-hidden="true" />
        <TabletopBackdrop
          designStyle={designStyle}
          resolvedTheme={resolvedTheme}
          tableTheme={tableTheme}
        />

        <div className="sb-table-hud">
          <button
            type="button"
            className="sb-hud-btn"
            onClick={handleBack}
            aria-label="Zurück"
          >
            <ArrowLeft size={17} />
          </button>
          <div className="sb-hud-pill">
            <strong>{title}</strong>
            <span>{subtitle}</span>
          </div>
          <button
            type="button"
            className="sb-hud-btn"
            onClick={handleToggleLandscape}
            aria-label="Querformat / Vollbild umschalten"
            title="Vollbild & Querformat"
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>

        <div className="sb-seat-gate-scroll">
          <div className="surface-card sb-seat-gate-card stack-md">
            <div className="stack-xs">
              <h3 className="card-title">Platz am Spieltisch wählen</h3>
              <p className="muted-xs" style={{ margin: 0 }}>
                Wähle deinen Namen für den Multi-Handy-Modus – alle anderen sitzen dir rund um den Tisch gegenüber.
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
                    size={26}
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

            <div className="inline-form">
              {allowPassPhone && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => chooseSeat({ kind: 'pass_phone' })}
                >
                  <Smartphone size={15} />
                  <span>Ein Handy</span>
                </button>
              )}
              {allowTableMode && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => chooseSeat({ kind: 'table' })}
                >
                  <Monitor size={15} />
                  <span>Tisch-Ansicht</span>
                </button>
              )}
            </div>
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
      : 'Tisch';

  return (
    <div className={stageClasses}>
      {/* Atmospheric Tabletop Felt / Wood / Holo Surface + Ornate Game & Theme Emblems */}
      <div className="sb-table-felt" aria-hidden="true" />
      <TabletopBackdrop
        designStyle={designStyle}
        resolvedTheme={resolvedTheme}
        tableTheme={tableTheme}
      />

      {/* Minimal Floating Top HUD Bar */}
      <div className="sb-table-hud">
        <div className="row-actions" style={{ gap: 6 }}>
          <button
            type="button"
            className="sb-hud-btn"
            onClick={handleBack}
            aria-label="Zurück"
            title="Spieltisch verlassen"
          >
            <ArrowLeft size={17} />
          </button>
          <div className="sb-hud-pill">
            <strong>{title}</strong>
            <span>
              {subtitle} · {seatBadge}
            </span>
          </div>
        </div>

        <div className="row-actions" style={{ gap: 5 }}>
          {headerActions}
          {tableDrawer && (
            <button
              type="button"
              className={`sb-hud-btn ${
                showTableDrawer || pausedCount > 0 ? 'active' : ''
              }`}
              onClick={() => {
                setShowScoreDrawer(false);
                setShowTableDrawer((v) => !v);
              }}
              aria-label="Pause und Tisch-Plätze verwalten"
              title="Pause & Tischplätze"
            >
              <Coffee size={16} />
              {pausedCount > 0 && (
                <span className="sb-hud-badge mono">{pausedCount}</span>
              )}
            </button>
          )}
          {scoreboardDrawer && (
            <button
              type="button"
              className={`sb-hud-btn ${showScoreDrawer ? 'active' : ''}`}
              onClick={() => {
                setShowTableDrawer(false);
                setShowScoreDrawer((v) => !v);
              }}
              aria-label="Punktestand öffnen"
              title="Punktestand & Verlauf"
            >
              <Trophy size={16} />
            </button>
          )}
          <button
            type="button"
            className={`sb-hud-btn ${isFullscreen ? 'active' : ''}`}
            onClick={handleToggleLandscape}
            aria-label="Querformat / Vollbild umschalten"
            title={isFullscreen ? 'Vollbild verlassen' : 'Vollbild & Querformat'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          {seat.kind !== 'table' && (
            <button
              type="button"
              className={`sb-hud-btn ${privacyVeil ? 'active' : ''}`}
              onClick={() => setPrivacyVeil((v) => !v)}
              aria-label="Sichtschutz umschalten"
              title={privacyVeil ? 'Karten zeigen' : 'Sichtschutz'}
            >
              {privacyVeil ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
          <button
            type="button"
            className="sb-hud-btn"
            onClick={() => chooseSeat(null)}
            aria-label="Platz wechseln"
            title="Sitzplatz / Modus wechseln"
          >
            <UserCheck size={16} />
          </button>
        </div>
      </div>

      {/* Gentle Portrait-Only Rotate Tip (automatically hidden in Landscape!) */}
      {!dismissedRotateHint && (
        <div className="sb-rotate-hint">
          <RotateCw size={13} />
          <span>Im Querformat hast du den vollen Spieltisch!</span>
          <button
            type="button"
            className="sb-rotate-action"
            onClick={handleToggleLandscape}
          >
            Drehen
          </button>
          <button
            type="button"
            className="sb-rotate-close"
            onClick={() => setDismissedRotateHint(true)}
            aria-label="Hinweis ausblenden"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Main Immersive Tabletop Workspace */}
      <div className="sb-table-body">
        {children({ seat, privacyVeil, setPrivacyVeil })}
      </div>

      {/* Dedicated On-Demand "Tisch & Pause" Overlay (Coffee HUD button) */}
      {tableDrawer && showTableDrawer && (
        <div
          className="sb-drawer-backdrop"
          onClick={() => setShowTableDrawer(false)}
        >
          <div
            className="surface-card sb-drawer-modal stack-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-row-head">
              <div className="player-ident" style={{ gap: 7 }}>
                <Coffee size={17} className="gold-icon" />
                <strong>Tisch &amp; Pause</strong>
              </div>
              <button
                type="button"
                className="mini-icon-btn"
                onClick={() => setShowTableDrawer(false)}
                aria-label="Schließen"
              >
                <X size={15} />
              </button>
            </div>
            {tableDrawer}
          </div>
        </div>
      )}

      {/* Collapsible On-Demand Scoreboard Overlay (Zero clutter during play!) */}
      {scoreboardDrawer && showScoreDrawer && (
        <div
          className="sb-drawer-backdrop"
          onClick={() => setShowScoreDrawer(false)}
        >
          <div
            className="surface-card sb-drawer-modal stack-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-row-head">
              <div className="player-ident" style={{ gap: 7 }}>
                <Trophy size={17} className="gold-icon" />
                <strong>Punktestand</strong>
              </div>
              <button
                type="button"
                className="mini-icon-btn"
                onClick={() => setShowScoreDrawer(false)}
                aria-label="Schließen"
              >
                <X size={15} />
              </button>
            </div>
            {scoreboardDrawer}
          </div>
        </div>
      )}
    </div>
  );
};
