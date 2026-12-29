import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  History,
  Home,
  Lock,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  UserCircle2,
  Users,
} from 'lucide-react';
import { getPlayerCozyAvatarId } from '../core/cozyAvatars';
import { LOCAL_WORKSPACE_ID } from '../core/db';
import { useDesign } from '../core/designContext';
import type { CloudSyncStatus, SavedGroupEntry } from '../core/sync';
import { getPlayerActiveFrame } from '../core/tofuShop';
import type { Player } from '../core/types';
import { CozyAvatar } from './CozyAvatar';
import { ThemeModeToggleIcon, ThemeNavIcon } from './ThemeNavIcons';

export type NavTab = 'stats' | 'matches' | 'home' | 'players' | 'settings';

const NAV_ORDER: readonly NavTab[] = [
  'stats',
  'matches',
  'home',
  'players',
  'settings',
];

const NAV_LABELS: Record<NavTab, string> = {
  stats: 'Statistik',
  matches: 'Partien',
  home: 'Start',
  players: 'Spieler:innen',
  settings: 'Optionen',
};

function isInsideScrollableOrInteractiveX(
  target: EventTarget | null,
  boundary: HTMLElement | null
): boolean {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== boundary) {
    const tag = node.tagName;
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      tag === 'CANVAS' ||
      node.hasAttribute('data-no-tab-swipe')
    ) {
      return true;
    }
    if (node.scrollWidth > node.clientWidth + 6) {
      const style = window.getComputedStyle(node);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

interface LayoutProps {
  activeTab: NavTab | 'profile';
  onSelectTab: (tab: NavTab) => void;
  myProfilePlayer?: Player;
  onOpenProfile?: () => void;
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
  myProfilePlayer,
  onOpenProfile,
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
  const [swipeHint, setSwipeHint] = useState<{
    dir: 'prev' | 'next';
    targetLabel: string;
    progress: number; // 0..1
    ready: boolean;
  } | null>(null);
  const [slideAnim, setSlideAnim] = useState<'from-right' | 'from-left' | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const swipeRef = useRef<{
    touchId: number;
    startX: number;
    startY: number;
    lockedOut: boolean;
    wasReady: boolean;
  } | null>(null);

  const activeGroup = savedGroups.find((g) => g.id === activeWorkspaceId);
  const activeLabel = activeGroup ? activeGroup.name : 'Privat';
  const isLocal = activeWorkspaceId === LOCAL_WORKSPACE_ID;
  const isPremiumTheme =
    designStyle === 'steampunk' || designStyle === 'cyberpunk';
  const activeTabIndex =
    activeTab === 'profile' ? -1 : NAV_ORDER.indexOf(activeTab);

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

  // Deliberate horizontal swipe across the 5 main tabs (Stats <-> Matches <-> Home <-> Players <-> Settings)
  const getSwipeThresholdPx = () => {
    if (typeof window === 'undefined') return 100;
    return Math.max(92, Math.min(130, Math.round(window.innerWidth * 0.26)));
  };

  const handleMainTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (hideNav || activeTabIndex < 0 || menuOpen) return;
    if (e.touches.length !== 1) {
      swipeRef.current = null;
      setSwipeHint(null);
      return;
    }
    if (isInsideScrollableOrInteractiveX(e.target, mainRef.current)) {
      swipeRef.current = null;
      return;
    }
    const t = e.touches[0];
    swipeRef.current = {
      touchId: t.identifier,
      startX: t.clientX,
      startY: t.clientY,
      lockedOut: false,
      wasReady: false,
    };
  };

  const handleMainTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const sw = swipeRef.current;
    if (!sw || sw.lockedOut || hideNav || activeTabIndex < 0) return;

    const touch = Array.from(e.touches).find((t) => t.identifier === sw.touchId);
    if (!touch) return;

    const dx = touch.clientX - sw.startX;
    const dy = touch.clientY - sw.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    // Lock out immediately if the user is scrolling vertically or drifting diagonally!
    if (absY > 55 || (absY > 16 && absY > absX * 0.85)) {
      sw.lockedOut = true;
      setSwipeHint(null);
      return;
    }

    // Dead-zone: ignore small horizontal jitters (< 36px) so taps & scrolls stay completely calm
    if (absX < 36 || absX < absY * 1.65) {
      if (swipeHint) setSwipeHint(null);
      return;
    }

    // Swipe right (dx > 0) -> previous tab (left); swipe left (dx < 0) -> next tab (right)
    const dir: 'prev' | 'next' = dx > 0 ? 'prev' : 'next';
    const nextIdx = dir === 'prev' ? activeTabIndex - 1 : activeTabIndex + 1;
    if (nextIdx < 0 || nextIdx >= NAV_ORDER.length) {
      if (swipeHint) setSwipeHint(null);
      return;
    }

    const threshold = getSwipeThresholdPx();
    const progress = Math.min(1, (absX - 36) / Math.max(1, threshold - 36));
    const ready = absX >= threshold && absX >= absY * 1.8;

    if (ready && !sw.wasReady) {
      sw.wasReady = true;
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(10);
        }
      } catch {
        // Ignore on devices without vibration
      }
    } else if (!ready && sw.wasReady) {
      sw.wasReady = false;
    }

    setSwipeHint({
      dir,
      targetLabel: NAV_LABELS[NAV_ORDER[nextIdx]],
      progress,
      ready,
    });
  };

  const handleMainTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const sw = swipeRef.current;
    swipeRef.current = null;
    setSwipeHint(null);

    if (!sw || sw.lockedOut || hideNav || activeTabIndex < 0) return;

    const touch = Array.from(e.changedTouches).find(
      (t) => t.identifier === sw.touchId
    );
    if (!touch) return;

    const dx = touch.clientX - sw.startX;
    const dy = touch.clientY - sw.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const threshold = getSwipeThresholdPx();

    if (absX >= threshold && absY <= 55 && absX >= absY * 1.8) {
      const dir: 'prev' | 'next' = dx > 0 ? 'prev' : 'next';
      const nextIdx = dir === 'prev' ? activeTabIndex - 1 : activeTabIndex + 1;
      if (nextIdx >= 0 && nextIdx < NAV_ORDER.length) {
        setSlideAnim(dir === 'next' ? 'from-right' : 'from-left');
        handleTabClick(NAV_ORDER[nextIdx]);
      }
    }
  };

  const handleMainTouchCancel = () => {
    swipeRef.current = null;
    setSwipeHint(null);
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

            {onOpenProfile && (
              <button
                type="button"
                className={`header-profile-btn ${
                  activeTab === 'profile' ? 'active' : ''
                }`}
                onClick={onOpenProfile}
                aria-label={
                  myProfilePlayer
                    ? `Profil öffnen (${myProfilePlayer.name})`
                    : 'Profil öffnen'
                }
                title={
                  myProfilePlayer
                    ? `Profil: ${myProfilePlayer.name}`
                    : 'Mein Profil & Design'
                }
              >
                {myProfilePlayer ? (
                  <CozyAvatar
                    avatarId={getPlayerCozyAvatarId(myProfilePlayer)}
                    frameId={getPlayerActiveFrame(myProfilePlayer)}
                    fallbackName={myProfilePlayer.name}
                    fallbackColor={myProfilePlayer.color}
                    resolvedTheme={resolvedTheme}
                    size={26}
                  />
                ) : (
                  <UserCircle2 size={24} />
                )}
                <span className="header-profile-label">Profil</span>
              </button>
            )}
          </div>
        </header>
      )}

      <main
        ref={mainRef}
        className={`app-main ${hideNav ? 'no-nav-pad' : ''} ${
          slideAnim ? `tab-slide-${slideAnim}` : ''
        }`.trim()}
        onTouchStart={handleMainTouchStart}
        onTouchMove={handleMainTouchMove}
        onTouchEnd={handleMainTouchEnd}
        onTouchCancel={handleMainTouchCancel}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && slideAnim) {
            setSlideAnim(null);
          }
        }}
      >
        {children}
      </main>

      {swipeHint && (
        <div
          className={`tab-swipe-pill side-${swipeHint.dir} ${
            swipeHint.ready ? 'is-ready' : ''
          }`}
          style={{
            opacity: 0.35 + swipeHint.progress * 0.65,
          }}
          aria-hidden="true"
        >
          {swipeHint.dir === 'prev' && <ChevronLeft size={15} />}
          <span>{swipeHint.targetLabel}</span>
          {swipeHint.dir === 'next' && <ChevronRight size={15} />}
        </div>
      )}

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
          {designStyle === 'cyberpunk' && activeTabIndex >= 0 && (
            <span className="cp-nav-laser-slider" aria-hidden="true" />
          )}

          {(
            [
              ['stats', 'Statistik'],
              ['matches', 'Partien'],
              ['home', 'Start'],
              ['players', 'Spieler:innen'],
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
