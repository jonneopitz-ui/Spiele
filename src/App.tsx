import React, { useCallback, useEffect, useState } from 'react';
import './cozy.css';
import { CozyAvatarManagerCard } from './components/CozyAvatarManagerCard';
import { CozyLightsOverlay } from './components/CozyLightsOverlay';
import { HomeView } from './components/HomeView';
import { Layout, type NavTab } from './components/Layout';
import { MatchesView } from './components/MatchesView';
import { NewMatchView } from './components/NewMatchView';
import { PlayersView } from './components/PlayersView';
import { SettingsView } from './components/SettingsView';
import { StatsView } from './components/StatsView';
import {
  COZY_LIGHTS_STORAGE_KEY,
  DESIGN_STYLE_STORAGE_KEY,
  applyDesignAttributes,
  loadSavedCozyLights,
  loadSavedDesignStyle,
  type DesignStyle,
} from './core/cozyTheme';
import {
  deleteMatch,
  deletePlayer,
  getAllMatches,
  getAllPlayers,
  saveMatch,
  savePlayer,
} from './core/db';
import { getGameModule } from './core/registry';
import {
  deleteMatchFromCloud,
  deletePlayerFromCloud,
  isGroupSignedIn,
  pushMatchToCloud,
  pushPlayerToCloud,
  reconcileLocalAndCloud,
  startCloudRealtimeSync,
  subscribeCloudAuth,
  type CloudSyncStatus,
} from './core/sync';
import type { Match, Player, ThemePreference } from './core/types';

type ScreenState =
  | { type: 'tab'; tab: NavTab }
  | {
      type: 'new-match';
      gameId: string;
      initialConfig?: unknown;
      initialPlayerIds?: string[];
    }
  | { type: 'match'; matchId: string };

const THEME_STORAGE_KEY = 'spieleblock_theme';

function resolveTheme(pref: ThemePreference): 'dark' | 'light' {
  if (pref === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return pref;
}

export const App: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState<ScreenState>({ type: 'tab', tab: 'home' });

  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>({
    state: 'disconnected',
    connectedEmail: null,
    lastSyncedAt: null,
    errorMessage: null,
  });

  const [themePref, setThemePref] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    return 'dark';
  });
  const [resolvedTheme, setResolvedTheme] = useState<'dark' | 'light'>(() =>
    resolveTheme(themePref)
  );
  const [designStyle, setDesignStyle] = useState<DesignStyle>(() =>
    loadSavedDesignStyle()
  );
  const [cozyLights, setCozyLights] = useState<boolean>(() =>
    loadSavedCozyLights()
  );

  // Sync theme, design style & cozy lights to document & meta tag
  useEffect(() => {
    const apply = () => {
      const next = resolveTheme(themePref);
      setResolvedTheme(next);
      applyDesignAttributes(designStyle, next, cozyLights);
    };
    apply();
    localStorage.setItem(THEME_STORAGE_KEY, themePref);
    localStorage.setItem(DESIGN_STYLE_STORAGE_KEY, designStyle);
    localStorage.setItem(COZY_LIGHTS_STORAGE_KEY, cozyLights ? 'on' : 'off');

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      if (themePref === 'system') apply();
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [themePref, designStyle, cozyLights]);

  const reloadData = useCallback(async () => {
    const [pList, mList] = await Promise.all([getAllPlayers(), getAllMatches()]);
    setPlayers(pList);
    setMatches(mList);
  }, []);

  useEffect(() => {
    reloadData().finally(() => setLoading(false));
  }, [reloadData]);

  // Listen to Firebase Auth and manage real-time Firestore sync when signed into the group
  useEffect(() => {
    let stopSync: (() => void) | null = null;

    const unsubAuth = subscribeCloudAuth((signedIn, email) => {
      if (stopSync) {
        stopSync();
        stopSync = null;
      }

      if (!signedIn) {
        setSyncStatus({
          state: 'disconnected',
          connectedEmail: null,
          lastSyncedAt: null,
          errorMessage: null,
        });
        return;
      }

      setSyncStatus({
        state: 'syncing',
        connectedEmail: email,
        lastSyncedAt: null,
        errorMessage: null,
      });

      stopSync = startCloudRealtimeSync({
        onDataChanged: reloadData,
        onSynced: (ts) => {
          setSyncStatus((prev) => ({
            ...prev,
            state: 'connected',
            connectedEmail: email,
            lastSyncedAt: ts,
            errorMessage: null,
          }));
        },
        onError: (msg) => {
          setSyncStatus((prev) => ({
            ...prev,
            state: 'error',
            connectedEmail: email,
            errorMessage: msg,
          }));
        },
      });
    });

    return () => {
      unsubAuth();
      if (stopSync) stopSync();
    };
  }, [reloadData]);

  const handleManualSync = useCallback(async () => {
    if (!isGroupSignedIn()) return;
    setSyncStatus((prev) => ({ ...prev, state: 'syncing', errorMessage: null }));
    try {
      await reconcileLocalAndCloud();
      await reloadData();
      setSyncStatus((prev) => ({
        ...prev,
        state: 'connected',
        lastSyncedAt: Date.now(),
        errorMessage: null,
      }));
    } catch (err) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        errorMessage:
          err instanceof Error ? err.message : 'Synchronisierung fehlgeschlagen.',
      }));
      throw err;
    }
  }, [reloadData]);

  const handleSavePlayer = async (player: Player) => {
    await savePlayer(player);
    await reloadData();
    if (isGroupSignedIn()) {
      void pushPlayerToCloud(player).catch((err) => {
        setSyncStatus((prev) => ({
          ...prev,
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Spieler:in konnte nicht synchronisiert werden.',
        }));
      });
    }
  };

  const handleDeletePlayer = async (id: string) => {
    await deletePlayer(id);
    await reloadData();
    if (isGroupSignedIn()) {
      void deletePlayerFromCloud(id).catch((err) => {
        setSyncStatus((prev) => ({
          ...prev,
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Löschen konnte nicht synchronisiert werden.',
        }));
      });
    }
  };

  const handleSaveMatch = async (match: Match) => {
    await saveMatch(match);
    await reloadData();
    if (isGroupSignedIn()) {
      void pushMatchToCloud(match).catch((err) => {
        setSyncStatus((prev) => ({
          ...prev,
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Partie konnte nicht synchronisiert werden.',
        }));
      });
    }
  };

  const handleDeleteMatch = async (id: string) => {
    await deleteMatch(id);
    await reloadData();
    if (isGroupSignedIn()) {
      void deleteMatchFromCloud(id).catch((err) => {
        setSyncStatus((prev) => ({
          ...prev,
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Löschen konnte nicht synchronisiert werden.',
        }));
      });
    }
  };

  const handleDataImported = async () => {
    await reloadData();
    if (isGroupSignedIn()) {
      await handleManualSync();
    }
  };

  const handleQuickToggleTheme = () => {
    setThemePref(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const isFullScreenFlow =
    loading || screen.type === 'match' || screen.type === 'new-match';

  const cozyOverlay =
    designStyle === 'cozy' && cozyLights ? (
      <CozyLightsOverlay
        resolvedTheme={resolvedTheme}
        hideCornerProps={isFullScreenFlow}
      />
    ) : null;

  if (loading) {
    return (
      <>
        {cozyOverlay}
        <div className="loading-screen">
          <img src="favicon.svg" alt="" className="brand-icon large" />
          <span>Spieleblock lädt…</span>
        </div>
      </>
    );
  }

  // Active full-screen Match View
  if (screen.type === 'match') {
    const activeMatch = matches.find((m) => m.id === screen.matchId);
    const mod = activeMatch ? getGameModule(activeMatch.gameId) : undefined;
    if (!activeMatch || !mod) {
      return (
        <>
          {cozyOverlay}
          <Layout
            activeTab="matches"
            onSelectTab={(tab) => setScreen({ type: 'tab', tab })}
            resolvedTheme={resolvedTheme}
            onQuickToggleTheme={handleQuickToggleTheme}
          >
            <div className="empty-box">Partie nicht gefunden.</div>
          </Layout>
        </>
      );
    }
    const MatchView = mod.MatchView;
    return (
      <>
        {cozyOverlay}
        <Layout
          activeTab="matches"
          onSelectTab={(tab) => setScreen({ type: 'tab', tab })}
          resolvedTheme={resolvedTheme}
          onQuickToggleTheme={handleQuickToggleTheme}
          hideNav
        >
          <MatchView
            match={activeMatch}
            players={players}
            onSaveMatch={handleSaveMatch}
            onAddPlayer={handleSavePlayer}
            onBack={() => setScreen({ type: 'tab', tab: 'home' })}
            onRematch={(prevMatch) =>
              setScreen({
                type: 'new-match',
                gameId: prevMatch.gameId,
                initialConfig: prevMatch.config,
                initialPlayerIds: prevMatch.playerIds,
              })
            }
          />
        </Layout>
      </>
    );
  }

  // New Match Setup Screen
  if (screen.type === 'new-match') {
    return (
      <>
        {cozyOverlay}
        <Layout
          activeTab="home"
          onSelectTab={(tab) => setScreen({ type: 'tab', tab })}
          resolvedTheme={resolvedTheme}
          onQuickToggleTheme={handleQuickToggleTheme}
          hideNav
        >
          <NewMatchView
            gameId={screen.gameId}
            initialConfig={screen.initialConfig}
            initialPlayerIds={screen.initialPlayerIds}
            players={players}
            onAddPlayer={handleSavePlayer}
            onCreateMatch={async (match) => {
              await handleSaveMatch(match);
              setScreen({ type: 'match', matchId: match.id });
            }}
            onCancel={() => setScreen({ type: 'tab', tab: 'home' })}
          />
        </Layout>
      </>
    );
  }

  const activeTab = screen.tab;

  return (
    <>
      {cozyOverlay}
      <Layout
        activeTab={activeTab}
        onSelectTab={(tab) => setScreen({ type: 'tab', tab })}
        resolvedTheme={resolvedTheme}
        onQuickToggleTheme={handleQuickToggleTheme}
      >
        {activeTab === 'home' && (
          <HomeView
            matches={matches}
            players={players}
            onStartNewMatch={(gameId) => setScreen({ type: 'new-match', gameId })}
            onOpenMatch={(matchId) => setScreen({ type: 'match', matchId })}
            onViewAllMatches={() => setScreen({ type: 'tab', tab: 'matches' })}
            designStyle={designStyle}
            resolvedTheme={resolvedTheme}
          />
        )}
        {activeTab === 'matches' && (
          <MatchesView
            matches={matches}
            players={players}
            onOpenMatch={(matchId) => setScreen({ type: 'match', matchId })}
            onDeleteMatch={handleDeleteMatch}
          />
        )}
        {activeTab === 'players' && (
          <>
            <PlayersView
              players={players}
              matches={matches}
              onSavePlayer={handleSavePlayer}
              onDeletePlayer={handleDeletePlayer}
            />
            {designStyle === 'cozy' && (
              <div className="cozy-below-section">
                <CozyAvatarManagerCard
                  players={players}
                  resolvedTheme={resolvedTheme}
                  onSavePlayer={handleSavePlayer}
                />
              </div>
            )}
          </>
        )}
        {activeTab === 'stats' && (
          <StatsView matches={matches} players={players} />
        )}
        {activeTab === 'settings' && (
          <SettingsView
            themePreference={themePref}
            resolvedTheme={resolvedTheme}
            onChangeTheme={setThemePref}
            designStyle={designStyle}
            onChangeDesignStyle={setDesignStyle}
            cozyLights={cozyLights}
            onToggleCozyLights={setCozyLights}
            onDataImported={handleDataImported}
            matchesCount={matches.length}
            playersCount={players.length}
            syncStatus={syncStatus}
            onManualSync={handleManualSync}
            onOpenPlayers={() => setScreen({ type: 'tab', tab: 'players' })}
          />
        )}
      </Layout>
    </>
  );
};

export default App;
