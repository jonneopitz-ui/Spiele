import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import './cozy.css';
import './themes.css';
import './games/werwolf/werwolf.css';
import './games/codenames/codenames.css';
import './games/activity/activity.css';
import './games/wizard/wizard.css';
import './games/seven-wonders/sevenWonders.css';
import './core/cardEngine/cardEngine.css';
import './games/flip7-shared/flip7Digital.css';
import './games/dalmuti/dalmutiDigital.css';
import './games/wizard/wizardDigital.css';
import './games/skat/skatDigital.css';
import './games/doppelkopf/doppelkopfDigital.css';
import './games/chess/chess.css';
import { DesignPreviewBanner } from './components/DesignPreviewBanner';
import { ThemeAmbientOverlay } from './components/ThemeAmbientOverlay';
import { ThemeVisitorsLayer } from './components/ThemeVisitorsLayer';
import { HomeView } from './components/HomeView';
import { Layout, type NavTab } from './components/Layout';
import { MatchHostBar } from './components/MatchHostBar';
import { MatchesView } from './components/MatchesView';
import { NewMatchView } from './components/NewMatchView';
import { PlayersView } from './components/PlayersView';
import { ProfileView } from './components/ProfileView';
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
  LOCAL_WORKSPACE_ID,
  clearWorkspaceData,
  deleteMatch,
  deletePlayer,
  getAllMatches,
  getAllPlayers,
  saveMatch,
  savePlayer,
  setActiveWorkspaceId,
} from './core/db';
import { DesignProvider } from './core/designContext';
import {
  consumePreviewAttempt,
  getPreviewCooldownRemainingMs,
  getPreviewRemainingUses,
  loadPreviewQuota,
  type ActiveDesignPreview,
  type DesignPreviewQuotaState,
} from './core/designPreview';
import { canDeleteMatch, isDigitalPlayMatch, isMatchReadOnly } from './core/hostLock';
import {
  reconcileWorkspacePlayersWithVault,
  recordPlayerInVault,
} from './core/playerVault';
import {
  loadMyProfileRef,
  resolveMyProfilePlayer,
  saveMyProfileRef,
  type MyProfileRef,
} from './core/profile';
import {
  loadUnlockedDesigns,
  mergeUnlockedDesigns,
  saveUnlockedDesigns,
  type TofuDesignId,
} from './core/tofuShop';
import { getGameModule } from './core/registry';
import { getPlayerName } from './core/stats';
import { getChessActiveTurnPlayerId } from './games/chess/engine';
import {
  extractMatchIdFromLocation,
  showChessTurnBrowserNotification,
} from './games/chess/notifications';
import type { ChessConfig } from './games/chess/types';
import {
  createFriendGroup,
  deleteMatchFromGroup,
  deletePlayerFromGroup,
  ensureSignedInForGroups,
  extractInviteCodeFromLocation,
  joinFriendGroupByCode,
  leaveFriendGroup,
  loadDeviceDisplayName,
  loadPersistedWorkspaceId,
  loadSavedGroups,
  persistActiveWorkspaceId,
  pushMatchToGroup,
  pushPlayerToGroup,
  reconcileGroupWithCloud,
  removeSavedGroup,
  startGroupRealtimeSync,
  subscribeAuthState,
  syncOwnUnlockedDesignsToGroup,
  upsertSavedGroup,
  verifySuperAdminStatus,
  type CloudSyncStatus,
  type SavedGroupEntry,
} from './core/sync';
import type { Match, Player, ThemePreference } from './core/types';

type ScreenState =
  | { type: 'tab'; tab: NavTab }
  | { type: 'profile' }
  | {
      type: 'new-match';
      gameId: string;
      initialConfig?: unknown;
      initialPlayerIds?: string[];
    }
  | { type: 'match'; matchId: string };

const THEME_STORAGE_KEY = 'spieleblock_theme';
const SCREEN_STORAGE_KEY = 'spieleblock_last_screen_v1';
const VALID_TABS: readonly NavTab[] = ['stats', 'matches', 'home', 'players', 'settings'];

function isSameScreen(a: ScreenState, b: ScreenState): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'profile' && b.type === 'profile') return true;
  if (a.type === 'tab' && b.type === 'tab') return a.tab === b.tab;
  if (a.type === 'match' && b.type === 'match') return a.matchId === b.matchId;
  if (a.type === 'new-match' && b.type === 'new-match') return a.gameId === b.gameId;
  return false;
}

function loadPersistedScreen(): ScreenState {
  if (typeof window === 'undefined') return { type: 'tab', tab: 'home' };
  try {
    const raw = localStorage.getItem(SCREEN_STORAGE_KEY);
    if (!raw) return { type: 'tab', tab: 'home' };
    const parsed = JSON.parse(raw) as Partial<ScreenState>;
    if (parsed.type === 'profile') {
      return { type: 'profile' };
    }
    if (
      parsed.type === 'tab' &&
      typeof (parsed as { tab?: unknown }).tab === 'string' &&
      VALID_TABS.includes((parsed as { tab: NavTab }).tab)
    ) {
      return { type: 'tab', tab: (parsed as { tab: NavTab }).tab };
    }
    if (
      parsed.type === 'match' &&
      typeof (parsed as { matchId?: unknown }).matchId === 'string' &&
      (parsed as { matchId: string }).matchId.length > 0
    ) {
      return { type: 'match', matchId: (parsed as { matchId: string }).matchId };
    }
    if (
      parsed.type === 'new-match' &&
      typeof (parsed as { gameId?: unknown }).gameId === 'string' &&
      (parsed as { gameId: string }).gameId.length > 0
    ) {
      const nm = parsed as { gameId: string; initialPlayerIds?: unknown };
      return {
        type: 'new-match',
        gameId: nm.gameId,
        ...(Array.isArray(nm.initialPlayerIds)
          ? {
              initialPlayerIds: nm.initialPlayerIds.filter(
                (x): x is string => typeof x === 'string'
              ),
            }
          : {}),
      };
    }
  } catch {
    // Ignore malformed persisted screen
  }
  return { type: 'tab', tab: 'home' };
}

function persistScreen(next: ScreenState): void {
  if (typeof window === 'undefined') return;
  try {
    const storable =
      next.type === 'new-match'
        ? {
            type: 'new-match' as const,
            gameId: next.gameId,
            ...(next.initialPlayerIds ? { initialPlayerIds: next.initialPlayerIds } : {}),
          }
        : next;
    localStorage.setItem(SCREEN_STORAGE_KEY, JSON.stringify(storable));
  } catch {
    // Ignore storage quota errors
  }
}

function resolveTheme(pref: ThemePreference): 'dark' | 'light' {
  if (pref === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return pref;
}

export const App: React.FC = () => {
  const [savedGroups, setSavedGroups] = useState<SavedGroupEntry[]>(() =>
    loadSavedGroups()
  );
  const [activeWorkspaceId, setActiveWorkspaceState] = useState<string>(() => {
    const initial = loadPersistedWorkspaceId();
    setActiveWorkspaceId(initial);
    return initial;
  });

  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [screen, setScreenState] = useState<ScreenState>(() => loadPersistedScreen());
  const screenStackRef = useRef<ScreenState[]>([screen]);
  const currentScreenRef = useRef<ScreenState>(screen);
  currentScreenRef.current = screen;

  const navigateTo = useCallback(
    (next: ScreenState, options?: { replace?: boolean }) => {
      const prev = currentScreenRef.current;
      if (isSameScreen(prev, next)) {
        // Still update if new-match carries fresh rematch config
        if (next.type === 'new-match') {
          screenStackRef.current[screenStackRef.current.length - 1] = next;
          setScreenState(next);
          persistScreen(next);
        }
        return;
      }

      if (options?.replace) {
        if (screenStackRef.current.length === 0) {
          screenStackRef.current = [next];
        } else {
          screenStackRef.current[screenStackRef.current.length - 1] = next;
        }
      } else {
        const nextStack = [...screenStackRef.current, next];
        screenStackRef.current = nextStack.slice(-40);
        try {
          window.history.pushState(
            { sbNav: 'entry', depth: screenStackRef.current.length - 1 },
            ''
          );
        } catch {
          // Ignore History API restrictions
        }
      }
      setScreenState(next);
      persistScreen(next);
    },
    []
  );

  const navigateBack = useCallback(() => {
    const stack = screenStackRef.current;
    if (stack.length > 1) {
      stack.pop();
      const target = stack[stack.length - 1];
      setScreenState(target);
      persistScreen(target);
      return;
    }

    const cur = currentScreenRef.current;
    // If user reloaded directly into a match, new-match, or non-home tab, Back goes to Start!
    if (cur.type !== 'tab' || cur.tab !== 'home') {
      const home: ScreenState = { type: 'tab', tab: 'home' };
      screenStackRef.current = [home];
      setScreenState(home);
      persistScreen(home);
    }
    // Already at home -> do nothing (never close the app!)
  }, []);

  // Arm Android / Pixel swipe-back guard so Back ALWAYS navigates in-app & NEVER closes the PWA!
  useEffect(() => {
    try {
      const state = window.history.state as { sbNav?: string } | null;
      if (state?.sbNav !== 'entry') {
        window.history.replaceState({ sbNav: 'guard' }, '');
        window.history.pushState({ sbNav: 'entry', depth: 0 }, '');
      }
    } catch {
      // Ignore History API restrictions
    }

    const onPopState = (ev: PopStateEvent) => {
      navigateBack();
      const st = ev.state as { sbNav?: string } | null;
      if (st?.sbNav === 'guard' || !st?.sbNav || screenStackRef.current.length <= 1) {
        try {
          window.history.pushState({ sbNav: 'entry', depth: 0 }, '');
        } catch {
          // Ignore History API restrictions
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [navigateBack]);

  // Persist screen automatically whenever it changes
  useEffect(() => {
    persistScreen(screen);
  }, [screen]);

  const [authReady, setAuthReady] = useState(false);
  const [authUid, setAuthUid] = useState<string | null>(null);
  /** True if Firebase Auth is signed in with the Super-Admin account */
  const [isAdminAccount, setIsAdminAccount] = useState(false);
  /** In-app toggle: starts OFF on every app launch so you play as a normal player until unlocked via password */
  const [adminModeActive, setAdminModeActive] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [unlockedDesigns, setUnlockedDesigns] = useState<TofuDesignId[]>(() =>
    loadUnlockedDesigns()
  );
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>({
    state: 'local',
    activeGroupId: null,
    activeGroupName: null,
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
  const [designStyle, setDesignStyle] = useState<DesignStyle>(() => {
    const saved = loadSavedDesignStyle();
    if (saved === 'steampunk' || saved === 'cyberpunk') {
      return loadUnlockedDesigns().includes(saved) ? saved : 'cozy';
    }
    return saved;
  });
  const [cozyLights, setCozyLights] = useState<boolean>(() =>
    loadSavedCozyLights()
  );

  // 10-second live Design Preview + 3x/20min Cooldown per Device
  const [previewQuota, setPreviewQuota] = useState<DesignPreviewQuotaState>(() =>
    loadPreviewQuota()
  );
  const [activePreview, setActivePreview] = useState<ActiveDesignPreview | null>(
    null
  );
  const [previewNowMs, setPreviewNowMs] = useState<number>(() => Date.now());
  const [shopHighlightDesigns, setShopHighlightDesigns] = useState(false);
  const [myProfileRef, setMyProfileRef] = useState<MyProfileRef | null>(() =>
    loadMyProfileRef()
  );

  const effectiveDesignStyle: DesignStyle = activePreview
    ? activePreview.designId
    : designStyle;
  const effectiveResolvedTheme: 'dark' | 'light' = activePreview
    ? activePreview.previewTheme
    : resolvedTheme;

  // Tick timer while a 10s preview or 20m cooldown is active
  useEffect(() => {
    const inCooldown =
      previewQuota.cooldownUntil !== null &&
      Date.now() < previewQuota.cooldownUntil;
    if (!activePreview && !inCooldown) return;

    const intervalMs = activePreview ? 150 : 1000;
    const id = window.setInterval(() => {
      const now = Date.now();
      setPreviewNowMs(now);

      if (activePreview && now >= activePreview.endsAt) {
        setActivePreview(null);
      }
      if (previewQuota.cooldownUntil !== null && now >= previewQuota.cooldownUntil) {
        setPreviewQuota(loadPreviewQuota(now));
      }
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [activePreview, previewQuota.cooldownUntil]);

  // If a currently active premium design gets revoked on this device, revert cleanly
  useEffect(() => {
    if (
      (designStyle === 'steampunk' || designStyle === 'cyberpunk') &&
      !unlockedDesigns.includes(designStyle)
    ) {
      setDesignStyle('cozy');
    }
  }, [designStyle, unlockedDesigns]);

  // Sync theme, effective design style (including live preview!) & decor to document & meta tag
  useEffect(() => {
    const apply = () => {
      const next = resolveTheme(themePref);
      setResolvedTheme(next);
      const effTheme = activePreview ? activePreview.previewTheme : next;
      const effStyle = activePreview ? activePreview.designId : designStyle;
      applyDesignAttributes(effStyle, effTheme, cozyLights);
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
  }, [themePref, designStyle, cozyLights, activePreview]);

  // Detect #join=XXXX-XXXX-XXXX invite link OR #match=<id> deep-link on startup
  useEffect(() => {
    const code = extractInviteCodeFromLocation();
    if (code) {
      setPendingJoinCode(code);
      navigateTo({ type: 'tab', tab: 'settings' }, { replace: true });
      return;
    }
    const linkedMatchId = extractMatchIdFromLocation();
    if (linkedMatchId) {
      navigateTo({ type: 'match', matchId: linkedMatchId }, { replace: true });
    }
  }, [navigateTo]);

  // Track Firebase Auth state & verify Super-Admin if signed in with Email/Password
  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setAuthUid(user?.uid ?? null);
      setAuthReady(true);

      if (!user || user.isAnonymous) {
        setIsAdminAccount(false);
        setAdminModeActive(false);
        setAdminEmail(null);
        return;
      }

      void verifySuperAdminStatus().then((ok) => {
        setIsAdminAccount(ok);
        if (!ok) setAdminModeActive(false);
        setAdminEmail(ok ? user.email ?? null : null);
      });
    });

    return () => unsub();
  }, []);

  const reloadDataForWorkspace = useCallback(async (workspaceId: string) => {
    setActiveWorkspaceId(workspaceId);
    const [rawPlayers, mList] = await Promise.all([
      getAllPlayers(workspaceId),
      getAllMatches(workspaceId),
    ]);

    // Carry over avatars, base colors, cosmetics & Black Forest Tofu across groups!
    const { mergedPlayers, changedPlayers } =
      reconcileWorkspacePlayersWithVault(rawPlayers);

    if (changedPlayers.length > 0) {
      await Promise.all(
        changedPlayers.map((cp) => savePlayer(cp, workspaceId))
      );
      if (workspaceId !== LOCAL_WORKSPACE_ID) {
        for (const cp of changedPlayers) {
          void pushPlayerToGroup(workspaceId, cp).catch(() => {
            // Non-critical background sync error
          });
        }
      }
    }

    setPlayers(mergedPlayers);
    setMatches(mList);
  }, []);

  const reloadData = useCallback(async () => {
    await reloadDataForWorkspace(activeWorkspaceId);
  }, [activeWorkspaceId, reloadDataForWorkspace]);

  // Reload local IndexedDB whenever active workspace changes
  useEffect(() => {
    setActiveWorkspaceId(activeWorkspaceId);
    persistActiveWorkspaceId(activeWorkspaceId);
    void reloadDataForWorkspace(activeWorkspaceId).finally(() => setLoading(false));
  }, [activeWorkspaceId, reloadDataForWorkspace]);

  // Manage live Firestore sync for the active cloud friend group
  useEffect(() => {
    if (activeWorkspaceId === LOCAL_WORKSPACE_ID) {
      setSyncStatus({
        state: 'local',
        activeGroupId: null,
        activeGroupName: null,
        lastSyncedAt: null,
        errorMessage: null,
      });
      return;
    }

    if (!authReady) return;

    const currentGroupName =
      savedGroups.find((g) => g.id === activeWorkspaceId)?.name ?? 'Spielgruppe';

    let cancelled = false;
    let stopSync: (() => void) | null = null;

    const start = async () => {
      setSyncStatus({
        state: 'syncing',
        activeGroupId: activeWorkspaceId,
        activeGroupName: currentGroupName,
        lastSyncedAt: null,
        errorMessage: null,
      });

      if (!authUid) {
        try {
          await ensureSignedInForGroups();
        } catch (err) {
          if (!cancelled) {
            setSyncStatus({
              state: 'error',
              activeGroupId: activeWorkspaceId,
              activeGroupName: currentGroupName,
              lastSyncedAt: null,
              errorMessage:
                err instanceof Error ? err.message : 'Cloud-Verbindung fehlgeschlagen.',
            });
          }
          return;
        }
      }

      if (cancelled) return;

      stopSync = startGroupRealtimeSync({
        groupId: activeWorkspaceId,
        isSuperAdmin: isAdminAccount,
        onDataChanged: () => reloadDataForWorkspace(activeWorkspaceId),
        onGroupMetaUpdated: ({ name, inviteCode }) => {
          setSavedGroups((prev) => {
            const idx = prev.findIndex((g) => g.id === activeWorkspaceId);
            if (idx < 0) return prev;
            if (prev[idx].name === name && prev[idx].inviteCode === inviteCode) {
              return prev;
            }
            return upsertSavedGroup({ ...prev[idx], name, inviteCode });
          });
          setSyncStatus((prev) =>
            prev.activeGroupId === activeWorkspaceId
              ? { ...prev, activeGroupName: name }
              : prev
          );
        },
        onSynced: (ts) => {
          if (cancelled) return;
          setSyncStatus({
            state: 'connected',
            activeGroupId: activeWorkspaceId,
            activeGroupName:
              loadSavedGroups().find((g) => g.id === activeWorkspaceId)?.name ??
              currentGroupName,
            lastSyncedAt: ts,
            errorMessage: null,
          });
        },
        onError: (msg) => {
          if (cancelled) return;
          setSyncStatus((prev) => ({
            ...prev,
            state: 'error',
            errorMessage: msg,
          }));
        },
        onMemberDesignsUpdated: (remoteDesigns) => {
          if (cancelled) return;
          setUnlockedDesigns(mergeUnlockedDesigns(remoteDesigns));
        },
        onAccessRevoked: () => {
          if (cancelled) return;
          const revokedName =
            loadSavedGroups().find((g) => g.id === activeWorkspaceId)?.name ??
            currentGroupName;
          const nextGroups = removeSavedGroup(activeWorkspaceId);
          setSavedGroups(nextGroups);
          void clearWorkspaceData(activeWorkspaceId);
          setActiveWorkspaceState(LOCAL_WORKSPACE_ID);
          navigateTo({ type: 'tab', tab: 'home' }, { replace: true });
          setNoticeBanner(
            `Du wurdest aus der Spielgruppe „${revokedName}“ entfernt. Die App wurde auf „Privat (nur lokal)“ umgestellt.`
          );
        },
      });
    };

    void start();

    return () => {
      cancelled = true;
      if (stopSync) stopSync();
    };
  }, [activeWorkspaceId, authReady, authUid, isAdminAccount, reloadDataForWorkspace]);

  const handleSelectWorkspace = useCallback(
    async (workspaceId: string) => {
      setActiveWorkspaceState(workspaceId);
      if (currentScreenRef.current.type !== 'tab') {
        navigateTo({ type: 'tab', tab: 'home' }, { replace: true });
      }
    },
    [navigateTo]
  );

  const handleCreateGroup = useCallback(
    async (groupName: string, displayName: string) => {
      const entry = await createFriendGroup(groupName, displayName);
      setSavedGroups(loadSavedGroups());
      setActiveWorkspaceState(entry.id);
    },
    []
  );

  const handleJoinGroup = useCallback(
    async (inviteCode: string, displayName: string) => {
      const entry = await joinFriendGroupByCode(inviteCode, displayName);
      setSavedGroups(loadSavedGroups());
      setActiveWorkspaceState(entry.id);
    },
    []
  );

  const handleLeaveGroup = useCallback(
    async (groupId: string) => {
      await leaveFriendGroup(groupId, isAdminAccount);
      setSavedGroups(loadSavedGroups());
      if (activeWorkspaceId === groupId) {
        setActiveWorkspaceState(LOCAL_WORKSPACE_ID);
      }
    },
    [activeWorkspaceId, isAdminAccount]
  );

  const handleManualSync = useCallback(async () => {
    if (activeWorkspaceId === LOCAL_WORKSPACE_ID) return;
    setSyncStatus((prev) => ({ ...prev, state: 'syncing', errorMessage: null }));
    try {
      await reconcileGroupWithCloud(activeWorkspaceId);
      await reloadDataForWorkspace(activeWorkspaceId);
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
  }, [activeWorkspaceId, reloadDataForWorkspace]);

  const handleAdminLoginSuccess = useCallback(async (email: string | null) => {
    setIsAdminAccount(true);
    setAdminModeActive(true);
    setAdminEmail(email);
  }, []);

  const handleAdminModeActivated = useCallback(() => {
    if (isAdminAccount) {
      setAdminModeActive(true);
    }
  }, [isAdminAccount]);

  const handleAdminModeDeactivated = useCallback(() => {
    setAdminModeActive(false);
  }, []);

  const handleAdminLoggedOut = useCallback(async () => {
    setIsAdminAccount(false);
    setAdminModeActive(false);
    setAdminEmail(null);
    if (activeWorkspaceId !== LOCAL_WORKSPACE_ID) {
      setActiveWorkspaceState(LOCAL_WORKSPACE_ID);
    }
  }, [activeWorkspaceId]);

  const handleAdminOpenGroup = useCallback(async (group: SavedGroupEntry) => {
    const next = upsertSavedGroup(group);
    setSavedGroups(next);
    setActiveWorkspaceState(group.id);
  }, []);

  const handleAdminGroupDeleted = useCallback(
    async (groupId: string) => {
      setSavedGroups(loadSavedGroups());
      if (activeWorkspaceId === groupId) {
        setActiveWorkspaceState(LOCAL_WORKSPACE_ID);
      }
    },
    [activeWorkspaceId]
  );

  const handleAdminGroupUpdated = useCallback(
    (groupId: string, patch: { name?: string; inviteCode?: string }) => {
      setSavedGroups((prev) => {
        const idx = prev.findIndex((g) => g.id === groupId);
        if (idx < 0) return prev;
        return upsertSavedGroup({ ...prev[idx], ...patch });
      });
    },
    []
  );

  const handleSavePlayer = async (player: Player) => {
    const ws = activeWorkspaceId;
    const stamped: Player = { ...player, updatedAt: Date.now() };
    recordPlayerInVault(stamped);
    await savePlayer(stamped, ws);
    await reloadDataForWorkspace(ws);
    if (ws !== LOCAL_WORKSPACE_ID) {
      void pushPlayerToGroup(ws, stamped).catch((err) => {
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
    const ws = activeWorkspaceId;
    await deletePlayer(id, ws);
    await reloadDataForWorkspace(ws);
    if (ws !== LOCAL_WORKSPACE_ID) {
      void deletePlayerFromGroup(ws, id).catch((err) => {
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

  const isCloudWorkspace = activeWorkspaceId !== LOCAL_WORKSPACE_ID;

  const handleSaveMatch = async (match: Match) => {
    const ws = activeWorkspaceId;
    const isCloud = ws !== LOCAL_WORKSPACE_ID;
    const existing = matches.find((m) => m.id === match.id);
    if (existing && isMatchReadOnly(existing, authUid, adminModeActive, isCloud)) {
      setNoticeBanner(
        `Schreibschutz aktiv (Host: ${existing.hostName ?? 'Spiel-Host'}) – Änderungen sind gesperrt.`
      );
      return;
    }

    // Preserve host metadata unless explicitly changed by host/active admin
    const payload: Match = existing
      ? {
          ...match,
          hostUid: match.hostUid ?? existing.hostUid,
          hostName: match.hostName ?? existing.hostName,
          writeProtected:
            match.writeProtected !== undefined
              ? match.writeProtected
              : existing.writeProtected,
        }
      : {
          ...match,
          ...(isCloud && authUid && !match.hostUid
            ? {
                hostUid: authUid,
                hostName:
                  loadDeviceDisplayName() || (adminModeActive ? 'Admin' : 'Host'),
                writeProtected: Boolean(match.writeProtected),
              }
            : {}),
        };

    await saveMatch(payload, ws);
    await reloadDataForWorkspace(ws);
    if (isCloud) {
      void pushMatchToGroup(ws, payload).catch((err) => {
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
    const ws = activeWorkspaceId;
    const isCloud = ws !== LOCAL_WORKSPACE_ID;
    const target = matches.find((m) => m.id === id);
    if (target && !canDeleteMatch(target, authUid, adminModeActive, isCloud)) {
      setNoticeBanner(
        `Diese Partie ist schreibgeschützt (Host: ${target.hostName ?? 'Spiel-Host'}) und kann nicht gelöscht werden.`
      );
      return;
    }
    await deleteMatch(id, ws);
    await reloadDataForWorkspace(ws);
    if (isCloud) {
      void deleteMatchFromGroup(ws, id).catch((err) => {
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

  const handleToggleMatchWriteProtected = async (
    match: Match,
    nextLocked: boolean
  ) => {
    const updated: Match = {
      ...match,
      writeProtected: nextLocked,
      updatedAt: Date.now(),
    };
    await handleSaveMatch(updated);
  };

  const handleClaimMatchHost = async (match: Match) => {
    if (!authUid) return;
    const myName =
      loadDeviceDisplayName() || (adminModeActive ? 'Admin' : 'Host');
    const updated: Match = {
      ...match,
      hostUid: authUid,
      hostName: myName,
      updatedAt: Date.now(),
    };
    await handleSaveMatch(updated);
  };

  const handleDataImported = async () => {
    await reloadData();
    if (activeWorkspaceId !== LOCAL_WORKSPACE_ID) {
      await handleManualSync();
    }
  };

  const handleUnlockDeviceDesign = useCallback(
    async (designId: TofuDesignId) => {
      const next = saveUnlockedDesigns([...loadUnlockedDesigns(), designId]);
      setUnlockedDesigns(next);
      if (activeWorkspaceId !== LOCAL_WORKSPACE_ID) {
        await syncOwnUnlockedDesignsToGroup(activeWorkspaceId, next);
      }
    },
    [activeWorkspaceId]
  );

  const handleRevokeDeviceDesign = useCallback(
    async (designId: TofuDesignId) => {
      const next = saveUnlockedDesigns(
        loadUnlockedDesigns().filter((d) => d !== designId)
      );
      setUnlockedDesigns(next);
      if (activeWorkspaceId !== LOCAL_WORKSPACE_ID) {
        await syncOwnUnlockedDesignsToGroup(activeWorkspaceId, next);
      }
    },
    [activeWorkspaceId]
  );

  const handleStartDesignPreview = useCallback(
    (designId: TofuDesignId) => {
      if (unlockedDesigns.includes(designId)) {
        setDesignStyle(designId);
        return;
      }
      const now = Date.now();
      const res = consumePreviewAttempt(now);
      setPreviewQuota(res.nextQuota);
      setPreviewNowMs(now);
      if (!res.allowed) {
        return;
      }
      setActivePreview({
        designId,
        startedAt: now,
        endsAt: res.endsAt,
        previewTheme: 'dark',
      });
    },
    [unlockedDesigns]
  );

  const handleStopDesignPreview = useCallback(() => {
    setActivePreview(null);
    setPreviewQuota(loadPreviewQuota());
  }, []);

  const handleActivateUnlockedDesign = useCallback(
    (designId: TofuDesignId) => {
      if (activePreview?.designId === designId) {
        setActivePreview(null);
      }
      setDesignStyle(designId);
      setThemePref('dark');
    },
    [activePreview]
  );

  const handleQuickToggleTheme = () => {
    if (activePreview) {
      setActivePreview((prev) =>
        prev
          ? { ...prev, previewTheme: prev.previewTheme === 'dark' ? 'light' : 'dark' }
          : null
      );
      return;
    }
    setThemePref(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const previewRemainingUses = getPreviewRemainingUses(previewQuota, previewNowMs);
  const previewCooldownRemainingMs = activePreview
    ? 0
    : getPreviewCooldownRemainingMs(previewQuota, previewNowMs);

  const isFullScreenFlow =
    loading || screen.type === 'match' || screen.type === 'new-match';

  const ambientOverlay =
    effectiveDesignStyle !== 'minimal' && cozyLights ? (
      <ThemeAmbientOverlay
        designStyle={effectiveDesignStyle}
        resolvedTheme={effectiveResolvedTheme}
        hideCornerProps={isFullScreenFlow}
      />
    ) : null;

  const themeVisitorsEnabled =
    cozyLights &&
    !isFullScreenFlow &&
    (effectiveDesignStyle === 'steampunk' ||
      effectiveDesignStyle === 'cyberpunk');

  const previewBanner = activePreview ? (
    <DesignPreviewBanner
      preview={activePreview}
      nowMs={previewNowMs}
      remainingUsesAfterThis={previewRemainingUses}
      hasBottomNav={!isFullScreenFlow}
      onStopPreview={handleStopDesignPreview}
      onOpenShop={() => {
        setActivePreview(null);
        setShopHighlightDesigns(true);
        navigateTo({ type: 'profile' });
        window.setTimeout(() => {
          document
            .getElementById('spieleblock-tofu-shop')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }}
    />
  ) : null;

  const wrapWithDesign = (node: React.ReactNode) => (
    <DesignProvider
      designStyle={effectiveDesignStyle}
      resolvedTheme={effectiveResolvedTheme}
    >
      {ambientOverlay}
      <ThemeVisitorsLayer
        designStyle={effectiveDesignStyle}
        resolvedTheme={effectiveResolvedTheme}
        themeVisitorsEnabled={themeVisitorsEnabled}
        isFullScreenFlow={isFullScreenFlow}
      />
      {node}
      {previewBanner}
    </DesignProvider>
  );

  const myProfilePlayer = resolveMyProfilePlayer(players, myProfileRef);

  // Privacy-friendly local Browser Notification when a remote Chess move arrives & it's YOUR turn!
  const seenChessPliesRef = useRef<Record<string, number>>({});
  const chessNotifPrimedRef = useRef(false);
  useEffect(() => {
    if (loading) return;
    const prevMap = seenChessPliesRef.current;
    const nextMap: Record<string, number> = {};

    for (const m of matches) {
      if (m.gameId !== 'chess' || m.status !== 'active') continue;
      const cfg = m.config as ChessConfig | undefined;
      const live = cfg?.liveState;
      const multi = cfg?.multiState;
      const ply = multi ? multi.moves.length : live?.moves.length ?? 0;
      nextMap[m.id] = ply;

      const prevPly = prevMap[m.id];
      if (
        chessNotifPrimedRef.current &&
        prevPly !== undefined &&
        ply > prevPly &&
        myProfilePlayer &&
        getChessActiveTurnPlayerId(m) === myProfilePlayer.id
      ) {
        if (multi && multi.moves.length > 0) {
          const lastM = multi.moves[multi.moves.length - 1];
          const oppId = multi.playerByColor[lastM.color] ?? '';
          showChessTurnBrowserNotification({
            matchId: m.id,
            opponentName: getPlayerName(oppId, players, m),
            moveSan: lastM.notation,
            onOpenMatch: (mid) => navigateTo({ type: 'match', matchId: mid }),
          });
        } else if (live && live.moves.length > 0) {
          const lastMove = live.moves[live.moves.length - 1];
          const oppId =
            lastMove.color === 'w' ? live.whitePlayerId : live.blackPlayerId;
          showChessTurnBrowserNotification({
            matchId: m.id,
            opponentName: getPlayerName(oppId, players, m),
            moveSan: lastMove.san,
            onOpenMatch: (mid) => navigateTo({ type: 'match', matchId: mid }),
          });
        }
      }
    }

    seenChessPliesRef.current = nextMap;
    chessNotifPrimedRef.current = true;
  }, [matches, players, loading, myProfilePlayer, navigateTo]);

  const handleSelectMyProfile = (player: Player | null) => {
    const nextRef = saveMyProfileRef(player);
    setMyProfileRef(nextRef);
  };

  const sharedLayoutProps = {
    resolvedTheme: effectiveResolvedTheme,
    onQuickToggleTheme: handleQuickToggleTheme,
    activeWorkspaceId,
    savedGroups,
    syncStatus,
    adminModeActive,
    myProfilePlayer,
    onOpenProfile: () => navigateTo({ type: 'profile' }),
    onSelectWorkspace: (wsId: string) => void handleSelectWorkspace(wsId),
    onOpenGroupSettings: () => navigateTo({ type: 'tab', tab: 'settings' }),
    onDeactivateAdminMode: handleAdminModeDeactivated,
  };

  if (loading) {
    return wrapWithDesign(
      <div className="loading-screen">
        <img src="favicon.svg" alt="" className="brand-icon large" />
        <span>Spieleblock lädt…</span>
      </div>
    );
  }

  // Active full-screen Match View
  if (screen.type === 'match') {
    const activeMatch = matches.find((m) => m.id === screen.matchId);
    const mod = activeMatch ? getGameModule(activeMatch.gameId) : undefined;
    if (!activeMatch || !mod) {
      return wrapWithDesign(
        <Layout
          activeTab="matches"
          onSelectTab={(tab) => navigateTo({ type: 'tab', tab })}
          {...sharedLayoutProps}
        >
          <div className="surface-card empty-box stack-sm">
            <div>Partie nicht gefunden oder wurde gelöscht.</div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => navigateTo({ type: 'tab', tab: 'home' }, { replace: true })}
            >
              Zur Startseite
            </button>
          </div>
        </Layout>
      );
    }
    const MatchView = mod.MatchView;
    const matchReadOnly = isMatchReadOnly(
      activeMatch,
      authUid,
      adminModeActive,
      isCloudWorkspace
    );

    // Digital play mode: pure full-viewport tabletop without app chrome, host bar or ambient decor!
    if (isDigitalPlayMatch(activeMatch)) {
      return (
        <DesignProvider
          designStyle={effectiveDesignStyle}
          resolvedTheme={effectiveResolvedTheme}
        >
          <div className="sb-digital-viewport">
            <MatchView
              match={activeMatch}
              players={players}
              onSaveMatch={handleSaveMatch}
              onAddPlayer={matchReadOnly ? undefined : handleSavePlayer}
              onBack={navigateBack}
              onRematch={(prevMatch) =>
                navigateTo({
                  type: 'new-match',
                  gameId: prevMatch.gameId,
                  initialConfig: prevMatch.config,
                  initialPlayerIds: prevMatch.playerIds,
                })
              }
              readOnly={matchReadOnly}
              currentUid={authUid}
            />
          </div>
          {previewBanner}
        </DesignProvider>
      );
    }

    return wrapWithDesign(
      <Layout
        activeTab="matches"
        onSelectTab={(tab) => navigateTo({ type: 'tab', tab })}
        {...sharedLayoutProps}
        hideNav
      >
        <MatchHostBar
          match={activeMatch}
          currentUid={authUid}
          adminModeActive={adminModeActive}
          isCloudWorkspace={isCloudWorkspace}
          onToggleWriteProtected={(nextLocked) =>
            handleToggleMatchWriteProtected(activeMatch, nextLocked)
          }
          onClaimHost={() => handleClaimMatchHost(activeMatch)}
        />
        <MatchView
          match={activeMatch}
          players={players}
          onSaveMatch={handleSaveMatch}
          onAddPlayer={matchReadOnly ? undefined : handleSavePlayer}
          onBack={navigateBack}
          onRematch={(prevMatch) =>
            navigateTo({
              type: 'new-match',
              gameId: prevMatch.gameId,
              initialConfig: prevMatch.config,
              initialPlayerIds: prevMatch.playerIds,
            })
          }
          readOnly={matchReadOnly}
          currentUid={authUid}
        />
      </Layout>
    );
  }

  // New Match Setup Screen
  if (screen.type === 'new-match') {
    return wrapWithDesign(
      <Layout
        activeTab="home"
        onSelectTab={(tab) => navigateTo({ type: 'tab', tab })}
        {...sharedLayoutProps}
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
            navigateTo({ type: 'match', matchId: match.id }, { replace: true });
          }}
          onCancel={navigateBack}
          designStyle={effectiveDesignStyle}
          resolvedTheme={effectiveResolvedTheme}
          isCloudWorkspace={isCloudWorkspace}
          hostUid={authUid}
          hostName={loadDeviceDisplayName() || (adminModeActive ? 'Admin' : 'Host')}
        />
      </Layout>
    );
  }

  // Personal Profile Screen (Design, PIN & Integrated Tofu-Shop)
  if (screen.type === 'profile') {
    return wrapWithDesign(
      <Layout
        activeTab="profile"
        onSelectTab={(tab) => navigateTo({ type: 'tab', tab })}
        {...sharedLayoutProps}
      >
        <ProfileView
          players={players}
          myProfilePlayer={myProfilePlayer}
          onSelectMyProfile={handleSelectMyProfile}
          onSavePlayer={handleSavePlayer}
          themePreference={themePref}
          resolvedTheme={effectiveResolvedTheme}
          onChangeTheme={setThemePref}
          designStyle={effectiveDesignStyle}
          onChangeDesignStyle={(nextStyle) => {
            setActivePreview(null);
            setDesignStyle(nextStyle);
          }}
          cozyLights={cozyLights}
          onToggleCozyLights={setCozyLights}
          adminModeActive={adminModeActive}
          unlockedDesigns={unlockedDesigns}
          onUnlockDeviceDesign={handleUnlockDeviceDesign}
          onRevokeDeviceDesign={handleRevokeDeviceDesign}
          onStartDesignPreview={handleStartDesignPreview}
          previewRemainingUses={previewRemainingUses}
          previewCooldownRemainingMs={previewCooldownRemainingMs}
          activePreviewDesignId={activePreview?.designId ?? null}
          shopHighlightDesigns={shopHighlightDesigns}
          onClearShopHighlight={() => setShopHighlightDesigns(false)}
          onOpenPlayers={() => navigateTo({ type: 'tab', tab: 'players' })}
        />
      </Layout>
    );
  }

  const activeTab = screen.tab;

  const topNoticeNode = noticeBanner ? (
    <div className="banner banner-warn app-notice-banner">
      <span style={{ flex: 1, fontSize: '0.84rem', fontWeight: 600 }}>
        {noticeBanner}
      </span>
      <button
        type="button"
        className="mini-icon-btn"
        onClick={() => setNoticeBanner(null)}
        aria-label="Hinweis schließen"
      >
        <X size={14} />
      </button>
    </div>
  ) : null;

  const mainTabPanels: Record<NavTab, React.ReactNode> = {
    stats: <StatsView matches={matches} players={players} />,
    matches: (
      <MatchesView
        matches={matches}
        players={players}
        onOpenMatch={(matchId) => navigateTo({ type: 'match', matchId })}
        onDeleteMatch={handleDeleteMatch}
        currentUid={authUid}
        adminModeActive={adminModeActive}
        isCloudWorkspace={isCloudWorkspace}
        myProfilePlayer={myProfilePlayer}
      />
    ),
    home: (
      <HomeView
        matches={matches}
        players={players}
        onStartNewMatch={(gameId) => navigateTo({ type: 'new-match', gameId })}
        onOpenMatch={(matchId) => navigateTo({ type: 'match', matchId })}
        onViewAllMatches={() => navigateTo({ type: 'tab', tab: 'matches' })}
        designStyle={effectiveDesignStyle}
        resolvedTheme={effectiveResolvedTheme}
        myProfilePlayer={myProfilePlayer}
      />
    ),
    players: (
      <PlayersView
        players={players}
        matches={matches}
        onSavePlayer={handleSavePlayer}
        onDeletePlayer={handleDeletePlayer}
        designStyle={effectiveDesignStyle}
        resolvedTheme={effectiveResolvedTheme}
        adminModeActive={adminModeActive}
        unlockedDesigns={unlockedDesigns}
        onUnlockDeviceDesign={handleUnlockDeviceDesign}
        onRevokeDeviceDesign={handleRevokeDeviceDesign}
        onActivateDesign={handleActivateUnlockedDesign}
        onStartDesignPreview={handleStartDesignPreview}
        previewRemainingUses={previewRemainingUses}
        previewCooldownRemainingMs={previewCooldownRemainingMs}
        activePreviewDesignId={activePreview?.designId ?? null}
        onOpenProfile={() => navigateTo({ type: 'profile' })}
      />
    ),
    settings: (
      <SettingsView
        resolvedTheme={effectiveResolvedTheme}
        designStyle={effectiveDesignStyle}
        onDataImported={handleDataImported}
        matchesCount={matches.length}
        playersCount={players.length}
        activeWorkspaceId={activeWorkspaceId}
        savedGroups={savedGroups}
        syncStatus={syncStatus}
        pendingJoinCode={pendingJoinCode}
        onClearPendingJoinCode={() => setPendingJoinCode(null)}
        onSelectWorkspace={handleSelectWorkspace}
        onCreateGroup={handleCreateGroup}
        onJoinGroup={handleJoinGroup}
        onLeaveGroup={handleLeaveGroup}
        onManualSync={handleManualSync}
        isAdminAccount={isAdminAccount}
        adminModeActive={adminModeActive}
        adminEmail={adminEmail}
        onAdminLoginSuccess={handleAdminLoginSuccess}
        onAdminModeActivated={handleAdminModeActivated}
        onAdminModeDeactivated={handleAdminModeDeactivated}
        onAdminLoggedOut={handleAdminLoggedOut}
        onAdminOpenGroup={handleAdminOpenGroup}
        onAdminGroupDeleted={handleAdminGroupDeleted}
        onAdminGroupUpdated={handleAdminGroupUpdated}
        onOpenProfile={() => navigateTo({ type: 'profile' })}
      />
    ),
  };

  return wrapWithDesign(
    <Layout
      activeTab={activeTab}
      onSelectTab={(tab) => navigateTo({ type: 'tab', tab })}
      tabPanels={mainTabPanels}
      topBanner={topNoticeNode}
      {...sharedLayoutProps}
    >
      {null}
    </Layout>
  );
};

export default App;
