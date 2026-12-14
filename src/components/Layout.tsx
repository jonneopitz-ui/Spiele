import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  History,
  Home,
  Lock,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { LOCAL_WORKSPACE_ID } from '../core/db';
import type { CloudSyncStatus, SavedGroupEntry } from '../core/sync';

export type NavTab = 'home' | 'matches' | 'players' | 'stats' | 'settings';

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  resolvedTheme: 'dark' | 'light';
  onQuickToggleTheme: () => void;
  activeWorkspaceId: string;
  savedGroups: SavedGroupEntry[];
  syncStatus: CloudSyncStatus;
  adminModeActive: boolean;
  onSelectWorkspace: (workspaceId: string) => void;
  onOpenGroupSettings: () => void;
  onDeactivateAdminMode?: () => void;
  hideNav?: boolean;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  resolvedTheme,
  onQuickToggleTheme,
  activeWorkspaceId,
  savedGroups,
  syncStatus,
  adminModeActive,
  onSelectWorkspace,
  onOpenGroupSettings,
  onDeactivateAdminMode,
  hideNav = false,
  children,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const activeGroup = savedGroups.find((g) => g.id === activeWorkspaceId);
  const activeLabel = activeGroup ? activeGroup.name : 'Privat';
  const isLocal = activeWorkspaceId === LOCAL_WORKSPACE_ID;

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [menuOpen]);

  return (
    <div className="app-shell">
      {!hideNav && (
        <header className="app-header">
          <div className="brand-mark">
            <img src="favicon.svg" alt="" className="brand-icon" />
            <span className="brand-wordmark">Spieleblock</span>
          </div>

          <div className="header-right-controls">
            {/* Compact Group Switcher Pill */}
            <div className="header-group-wrap" ref={menuRef}>
              <button
                type="button"
                className={`header-group-pill ${menuOpen ? 'open' : ''}`}
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label="Spielgruppe wechseln"
              >
                {!isLocal && (
                  <span
                    className={`header-sync-dot ${
                      syncStatus.state === 'connected'
                        ? 'ok'
                        : syncStatus.state === 'error'
                        ? 'err'
                        : 'busy'
                    }`}
                    aria-hidden="true"
                  />
                )}
                {isLocal ? <Lock size={13} /> : <Users size={13} />}
                <span className="header-group-name">{activeLabel}</span>
                {adminModeActive && (
                  <ShieldCheck
                    size={13}
                    className="header-admin-badge"
                    aria-label="Admin-Modus aktiv"
                  />
                )}
                <ChevronDown size={13} />
              </button>

              {menuOpen && (
                <div className="header-group-dropdown" role="menu">
                  <div className="header-dropdown-label">Aktive Spielgruppe</div>

                  <button
                    type="button"
                    role="menuitem"
                    className={`header-dropdown-item ${isLocal ? 'active' : ''}`}
                    onClick={() => {
                      setMenuOpen(false);
                      onSelectWorkspace(LOCAL_WORKSPACE_ID);
                    }}
                  >
                    <span className="player-ident">
                      <Lock size={14} />
                      <span>Privat (nur lokal)</span>
                    </span>
                    {isLocal && <Check size={14} />}
                  </button>

                  {savedGroups.map((g) => {
                    const selected = activeWorkspaceId === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        role="menuitem"
                        className={`header-dropdown-item ${selected ? 'active' : ''}`}
                        onClick={() => {
                          setMenuOpen(false);
                          onSelectWorkspace(g.id);
                        }}
                      >
                        <span className="player-ident">
                          <Users size={14} />
                          <span className="header-dropdown-name">{g.name}</span>
                        </span>
                        {selected && <Check size={14} />}
                      </button>
                    );
                  })}

                  <hr className="divider" style={{ margin: '4px 0' }} />

                  <button
                    type="button"
                    role="menuitem"
                    className="header-dropdown-item manage"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenGroupSettings();
                    }}
                  >
                    <span className="player-ident">
                      <Plus size={14} />
                      <span>
                        {adminModeActive
                          ? 'Gruppen & Admin verwalten'
                          : 'Gruppe erstellen / beitreten'}
                      </span>
                    </span>
                  </button>

                  {adminModeActive && onDeactivateAdminMode && (
                    <button
                      type="button"
                      role="menuitem"
                      className="header-dropdown-item"
                      onClick={() => {
                        setMenuOpen(false);
                        onDeactivateAdminMode();
                      }}
                    >
                      <span className="player-ident">
                        <ShieldCheck size={14} className="header-admin-badge" />
                        <span>Admin-Modus beenden</span>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={onQuickToggleTheme}
              aria-label={
                resolvedTheme === 'dark'
                  ? 'Zum Hell-Modus wechseln'
                  : 'Zum Dunkel-Modus wechseln'
              }
              title={resolvedTheme === 'dark' ? 'Hell-Modus' : 'Dunkel-Modus'}
            >
              {resolvedTheme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>
      )}

      <main className={`app-main ${hideNav ? 'no-nav-pad' : ''}`}>{children}</main>

      {!hideNav && (
        <nav className="bottom-nav" aria-label="Hauptnavigation">
          <button
            type="button"
            className={activeTab === 'home' ? 'active' : ''}
            onClick={() => onSelectTab('home')}
          >
            <Home size={20} />
            <span>Start</span>
          </button>
          <button
            type="button"
            className={activeTab === 'matches' ? 'active' : ''}
            onClick={() => onSelectTab('matches')}
          >
            <History size={20} />
            <span>Partien</span>
          </button>
          <button
            type="button"
            className={activeTab === 'players' ? 'active' : ''}
            onClick={() => onSelectTab('players')}
          >
            <Users size={20} />
            <span>Spieler:innen</span>
          </button>
          <button
            type="button"
            className={activeTab === 'stats' ? 'active' : ''}
            onClick={() => onSelectTab('stats')}
          >
            <BarChart3 size={20} />
            <span>Statistik</span>
          </button>
          <button
            type="button"
            className={activeTab === 'settings' ? 'active' : ''}
            onClick={() => onSelectTab('settings')}
          >
            <Settings size={20} />
            <span>Optionen</span>
          </button>
        </nav>
      )}
    </div>
  );
};
