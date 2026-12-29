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
  /** Optional live 5-tab panel map for Clash-Royale-style continuous swipe transitions */
  tabPanels?: Record<NavTab, React.ReactNode>;
  /** Optional banner rendered above the active tab pager (e.g., workspace notice) */
  topBanner?: React.ReactNode;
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
  tabPanels,
  topBanner,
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
  // Live Clash-Royale-style horizontal carousel drag state
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDraggingTab, setIsDraggingTab] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const pagerRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<{
    touchId: number;
    startX: number;
    startY: number;
    startTime: number;
    viewportW: number;
    axis: 'undecided' | 'horizontal' | 'vertical';
    lastDx: number;
    lastTime: number;
    velocityX: number;
    crossedThreshold: boolean;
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

  const useTabPager = Boolean(tabPanels && !hideNav && activeTabIndex >= 0);

  const handlePagerTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!useTabPager || menuOpen) return;
    if (e.touches.length !== 1) {
      swipeRef.current = null;
      setIsDraggingTab(false);
      setDragOffsetPx(0);
      return;
    }
    if (isInsideScrollableOrInteractiveX(e.target, pagerRef.current)) {
      swipeRef.current = null;
      return;
    }
    const t = e.touches[0];
    const now = performance.now();
    const vw = pagerRef.current?.clientWidth || window.innerWidth || 380;
    swipeRef.current = {
      touchId: t.identifier,
      startX: t.clientX,
      startY: t.clientY,
      startTime: now,
      viewportW: vw,
      axis: 'undecided',
      lastDx: 0,
      lastTime: now,
      velocityX: 0,
      crossedThreshold: false,
    };
  };

  const handlePagerTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const sw = swipeRef.current;
    if (!sw || sw.axis === 'vertical' || !useTabPager) return;

    const touch = Array.from(e.touches).find((t) => t.identifier === sw.touchId);
    if (!touch) return;

    const rawDx = touch.clientX - sw.startX;
    const rawDy = touch.clientY - sw.startY;
    const absX = Math.abs(rawDx);
    const absY = Math.abs(rawDy);

    if (sw.axis === 'undecided') {
      // Lock out immediately on vertical scroll so normal scrolling stays 100% crisp!
      if (absY > 14 && absY >= absX * 0.85) {
        sw.axis = 'vertical';
        return;
      }
      // Deliberate 24px horizontal dead-zone before grabbing the pager
      if (absX >= 24 && absX > absY * 1.45) {
        sw.axis = 'horizontal';
        setIsDraggingTab(true);
      } else {
        return;
      }
    }

    // Track velocity for deliberate flick detection
    const now = performance.now();
    const dt = Math.max(1, now - sw.lastTime);
    const instantV = (rawDx - sw.lastDx) / dt;
    sw.velocityX = sw.velocityX * 0.45 + instantV * 0.55;
    sw.lastDx = rawDx;
    sw.lastTime = now;

    // Subtract dead-zone smoothly so the page doesn't jump when drag engages
    const effectiveDx = rawDx > 0 ? Math.max(0, rawDx - 20) : Math.min(0, rawDx + 20);

    // Rubber-band damping at the outer edges (left of Statistik or right of Optionen)
    const atLeftEdge = activeTabIndex === 0 && effectiveDx > 0;
    const atRightEdge = activeTabIndex === NAV_ORDER.length - 1 && effectiveDx < 0;
    const clampedDx =
      atLeftEdge || atRightEdge
        ? effectiveDx * 0.22
        : Math.max(-sw.viewportW, Math.min(sw.viewportW, effectiveDx));

    const commitThreshold = Math.max(105, Math.round(sw.viewportW * 0.3));
    const nowCrossed = !atLeftEdge && !atRightEdge && Math.abs(clampedDx) >= commitThreshold;
    if (nowCrossed && !sw.crossedThreshold) {
      sw.crossedThreshold = true;
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(8);
        }
      } catch {
        // Ignore on devices without vibration
      }
    } else if (!nowCrossed && sw.crossedThreshold) {
      sw.crossedThreshold = false;
    }

    setDragOffsetPx(clampedDx);
  };

  const finishPagerSwipe = (cancelled: boolean) => {
    const sw = swipeRef.current;
    swipeRef.current = null;

    if (!sw || sw.axis !== 'horizontal' || cancelled || !useTabPager) {
      setIsDraggingTab(false);
      setDragOffsetPx(0);
      return;
    }

    const effectiveDx =
      sw.lastDx > 0 ? Math.max(0, sw.lastDx - 20) : Math.min(0, sw.lastDx + 20);
    const absEff = Math.abs(effectiveDx);
    const commitDist = Math.max(105, Math.round(sw.viewportW * 0.3));
    const isDeliberateFlick = absEff >= 62 && Math.abs(sw.velocityX) >= 0.52;

    if (absEff >= commitDist || isDeliberateFlick) {
      const dir = effectiveDx > 0 ? -1 : 1;
      const nextIdx = activeTabIndex + dir;
      if (nextIdx >= 0 && nextIdx < NAV_ORDER.length) {
        setIsDraggingTab(false);
        setDragOffsetPx(0);
        handleTabClick(NAV_ORDER[nextIdx]);
        return;
      }
    }

    // Snap smoothly back to current tab
    setIsDraggingTab(false);
    setDragOffsetPx(0);
  };

  const liveNavIdx = (() => {
    if (activeTabIndex < 0) return -1;
    if (!isDraggingTab || dragOffsetPx === 0) return activeTabIndex;
    const vw = pagerRef.current?.clientWidth || 380;
    const delta = -dragOffsetPx / Math.max(1, vw);
    return Math.max(0, Math.min(NAV_ORDER.length - 1, activeTabIndex + delta));
  })();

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
    <div className={`app-shell ${useTabPager ? 'has-tab-pager' : ''}`.trim()}>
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

      {useTabPager && tabPanels ? (
        <div
          ref={pagerRef}
          className="tab-pager-viewport"
          onTouchStart={handlePagerTouchStart}
          onTouchMove={handlePagerTouchMove}
          onTouchEnd={() => finishPagerSwipe(false)}
          onTouchCancel={() => finishPagerSwipe(true)}
        >
          {topBanner && <div className="tab-pager-top-banner">{topBanner}</div>}
          <div
            className={`tab-pager-track ${isDraggingTab ? 'is-dragging' : ''}`}
            style={{
              transform: `translate3d(calc(${-activeTabIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            }}
          >
            {NAV_ORDER.map((tab) => {
              const isCurrent = tab === activeTab;
              return (
                <section
                  key={tab}
                  className="tab-pager-slide"
                  aria-hidden={!isCurrent}
                >
                  {tabPanels[tab]}
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <main className={`app-main ${hideNav ? 'no-nav-pad' : ''}`}>
          {topBanner}
          {children}
        </main>
      )}

      {!hideNav && (
        <nav
          className={`bottom-nav ${isDraggingTab ? 'is-live-swiping' : ''}`.trim()}
          aria-label="Hauptnavigation"
          style={
            {
              '--active-tab-idx': liveNavIdx,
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
