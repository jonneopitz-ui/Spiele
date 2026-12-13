import React from 'react';
import {
  BarChart3,
  History,
  Home,
  Moon,
  Settings,
  Sun,
  Users,
} from 'lucide-react';

export type NavTab = 'home' | 'matches' | 'players' | 'stats' | 'settings';

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  resolvedTheme: 'dark' | 'light';
  onQuickToggleTheme: () => void;
  hideNav?: boolean;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  resolvedTheme,
  onQuickToggleTheme,
  hideNav = false,
  children,
}) => {
  return (
    <div className="app-shell">
      {!hideNav && (
        <header className="app-header">
          <div className="brand-mark">
            <img src="favicon.svg" alt="" className="brand-icon" />
            <span>Spieleblock</span>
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
