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
import { useDesign } from '../core/designContext';
import type { CloudSyncStatus, SavedGroupEntry } from '../core/sync';
import { ThemeModeToggleIcon, ThemeNavIcon } from './ThemeNavIcons';

export type NavTab = 'home' | 'matches' | 'players' | 'stats' | 'settings';

const NAV_ORDER: readonly NavTab[] = [
  'home',
  'matches',
  'players',
  'stats',
  'settings',
];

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
  const { designStyle } = useDesign();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tabBurstCounts, setTabBurstCounts] = useState<Partial<Record<NavTab, number>>>({});
  const [glitchTab, setGlitchTab] = useState<NavTab | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const activeGroup = savedGroups.find((g) => g.id === activeWorkspaceId);
  const activeLabel = activeGroup ? activeGroup.name : 'Privat';
  const isLocal = activeWorkspaceId === LOCAL_WORKSPACE_ID;
  const isPremiumTheme =
    designStyle === 'steampunk' || designStyle === 'cyberpunk';
  const activeTabIndex = Math.max(0, NAV_ORDER.indexOf(activeTab));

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

  const handleTabClick = (tab: NavTab) => {
    if (isPremiumTheme && (tab === 'settings' || tab === 'home')) {
      setTabBurstCounts((prev) => ({ ...prev, [tab]: (prev[tab] ?? 0) + 1 }));
    }
    if (designStyle === 'cyberpunk') {
      setGlitchTab(tab);
    }
    onSelectTab(tab);
  };

  const toggleTitle =
    designStyle === 'steampunk'
      ? resolvedTheme === 'dark'
        ? 'Zu Hextech (Hell) wechseln'
        : 'Zu Werkstatt (Dunkel) wechseln'
      : designStyle === 'cyberpunk'
      ? resolvedTheme === 'dark'
        ? 'Zu Daylight-HUD (Hell) wechseln'
        : 'Zu Night-City (Dunkel) wechseln'
      : resolvedTheme === 'dark'
      ? 'Hell-Modus'
      : 'Dunkel-Modus';

  const renderTabIcon = (tab: NavTab, isActive: boolean) => {
    if (isPremiumTheme) {
      return (
        <ThemeNavIcon
          tab={tab}
          designStyle={designStyle}
          resolvedTheme={resolvedTheme}
          active={isActive}
          burstKey={tabBurstCounts[tab] ?? 0}
        />
      );
    }
    switch (tab) {
      case 'home':
        return <Home size={20} />;
      case 'matches':
        return <History size={20} />;
      case 'players':
        return <Users size={20} />;
      case 'stats':
        return <BarChart3 size={20} />;
      case 'settings':
        return <Settings size={20} />;
    }
  };

  return (
    <div className="app-shell">
      {!hideNav && (
        <header className="app-header">
          <div className="brand-mark">
            <img src="favicon.svg" alt="" className="brand-icon" />
            <span className="brand-wordmark">Spieleblock</span>
            {designStyle === 'cyberpunk' && (
              <span
                className={`cp-header-net-tag ${isLocal ? 'local' : 'net'}`}
                aria-hidden="true"
              >
                <span className="cp-net-dot" />
                {isLocal ? 'LOKAL' : 'NET'}
              </span>
            )}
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
              aria-label={toggleTitle}
              title={toggleTitle}
            >
              {isPremiumTheme ? (
                <ThemeModeToggleIcon
                  designStyle={designStyle}
                  resolvedTheme={resolvedTheme}
                />
              ) : resolvedTheme === 'dark' ? (
                <Sun size={20} />
              ) : (
                <Moon size={20} />
              )}
            </button>
          </div>
        </header>
      )}

      <main className={`app-main ${hideNav ? 'no-nav-pad' : ''}`}>{children}</main>

      {!hideNav && (
        <nav
          className="bottom-nav"
          aria-label="Hauptnavigation"
          style={
            {
              '--active-tab-idx': activeTabIndex,
            } as React.CSSProperties
          }
        >
          {designStyle === 'cyberpunk' && (
            <span className="cp-nav-laser-slider" aria-hidden="true" />
          )}

          {(
            [
              ['home', 'Start'],
              ['matches', 'Partien'],
              ['players', 'Spieler:innen'],
              ['stats', 'Statistik'],
              ['settings', 'Optionen'],
            ] as const
          ).map(([tab, label]) => {
            const isActive = activeTab === tab;
            const isGlitching = glitchTab === tab;
            return (
              <button
                key={tab}
                type="button"
                className={`${isActive ? 'active' : ''} ${
                  isGlitching ? 'cp-tab-glitch' : ''
                }`.trim()}
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget && glitchTab === tab) {
                    setGlitchTab(null);
                  }
                }}
                onClick={() => handleTabClick(tab)}
              >
                {renderTabIcon(tab, isActive)}
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
};
