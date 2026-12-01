import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { isFirebaseConfigured } from '../config/firebaseConfig';
import { SEED_CHAT_MESSAGES, SEED_RESOURCES } from '../data/mathRoadmaps';
import {
  fetchCommunityResources,
  incrementResourceUpvote,
  mergeUniqueById,
  publishCommunityResource,
} from '../services/communityService';
import { registerForPushNotificationsAsync } from '../services/notificationService';
import { storageService } from '../services/storageService';
import { buildPersonalizedRoadmap } from '../utils/roadmapEngine';

const DEFAULT_PROFILE = {
  name: 'Math Explorer',
  selectedDomains: ['linear-algebra', 'probability'],
  level: 'beginner',
  goal: 'intuition',
  hasOnboarded: false,
};

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [isHydrating, setIsHydrating] = useState(true);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [completedTopicIds, setCompletedTopicIds] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [resources, setResources] = useState(SEED_RESOURCES);
  const [chatCache, setChatCache] = useState(SEED_CHAT_MESSAGES);
  const [pushState, setPushState] = useState({
    granted: false,
    status: 'undetermined',
    expoPushToken: null,
    deviceToken: null,
    reason: null,
  });

  // Remote fetch & lifecycle states (Mobile-1 & Mobile-3)
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [dataSource, setDataSource] = useState(isFirebaseConfigured ? 'firebase' : 'local-cache');
  const [appStateStatus, setAppStateStatus] = useState(AppState.currentState || 'active');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const syncRemoteResources = useCallback(async (cachedList) => {
    setSyncLoading(true);
    setSyncError(null);
    try {
      const result = await fetchCommunityResources(cachedList);
      setResources(result.resources);
      setDataSource(result.source);
      setLastSyncedAt(Date.now());
      await storageService.saveCachedResources(result.resources);
    } catch (err) {
      setSyncError(err?.message || 'Unable to refresh community resources.');
    } finally {
      setSyncLoading(false);
    }
  }, []);

  // Hydrate AsyncStorage on startup
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [savedProfile, savedCompleted, savedBookmarks, savedResources, savedChats, savedPush] =
          await Promise.all([
            storageService.loadProfile(),
            storageService.loadCompletedTopics(),
            storageService.loadBookmarks(),
            storageService.loadCachedResources(),
            storageService.loadChatCache(),
            storageService.loadPushToken(),
          ]);

        if (!mounted) return;
        if (savedProfile) setProfile({ ...DEFAULT_PROFILE, ...savedProfile });
        if (Array.isArray(savedCompleted)) setCompletedTopicIds(savedCompleted);
        if (Array.isArray(savedBookmarks)) setBookmarkedIds(savedBookmarks);
        if (savedChats) setChatCache({ ...SEED_CHAT_MESSAGES, ...savedChats });
        if (savedPush) setPushState(savedPush);

        const initialResources = Array.isArray(savedResources)
          ? mergeUniqueById(savedResources, SEED_RESOURCES)
          : SEED_RESOURCES;
        setResources(initialResources);
        setIsHydrating(false);

        await syncRemoteResources(initialResources);
      } catch (err) {
        if (!mounted) return;
        setSyncError(err?.message || 'Failed to load local state');
        setIsHydrating(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [syncRemoteResources]);

  // Monitor OS AppState lifecycle transitions (Mobile-1)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      setAppStateStatus(nextState);
      if (nextState === 'active') {
        syncRemoteResources(resources);
      }
    });
    return () => sub.remove();
  }, [resources, syncRemoteResources]);

  const updateProfile = useCallback(async (patch) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      storageService.saveProfile(next);
      return next;
    });
  }, []);

  const toggleTopicCompleted = useCallback(async (topicId) => {
    setCompletedTopicIds((prev) => {
      const exists = prev.includes(topicId);
      const next = exists ? prev.filter((id) => id !== topicId) : [...prev, topicId];
      storageService.saveCompletedTopics(next);
      return next;
    });
  }, []);

  const toggleBookmark = useCallback(async (resourceId) => {
    setBookmarkedIds((prev) => {
      const exists = prev.includes(resourceId);
      const next = exists ? prev.filter((id) => id !== resourceId) : [...prev, resourceId];
      storageService.saveBookmarks(next);
      return next;
    });
  }, []);

  const addResourceContribution = useCallback(async (draft) => {
    const newItem = {
      id: `res-${Date.now()}`,
      upvotes: 1,
      createdAt: Date.now(),
      ...draft,
    };
    const saved = await publishCommunityResource(newItem);
    setResources((prev) => {
      const next = mergeUniqueById([saved], prev);
      storageService.saveCachedResources(next);
      return next;
    });
    return saved;
  }, []);

  const upvoteResource = useCallback(async (resourceId) => {
    setResources((prev) => {
      const next = prev.map((r) =>
        r.id === resourceId ? { ...r, upvotes: (r.upvotes || 0) + 1 } : r
      );
      storageService.saveCachedResources(next);
      return next;
    });
    await incrementResourceUpvote(resourceId);
  }, []);

  const updateDomainChatCache = useCallback((domainId, messages) => {
    setChatCache((prev) => {
      const next = { ...prev, [domainId]: messages };
      storageService.saveChatCache(next);
      return next;
    });
  }, []);

  const enableNotifications = useCallback(async () => {
    const info = await registerForPushNotificationsAsync();
    setPushState(info);
    await storageService.savePushToken(info);
    return info;
  }, []);

  const resetAllProgress = useCallback(async () => {
    await storageService.clearAllLocalData();
    setProfile(DEFAULT_PROFILE);
    setCompletedTopicIds([]);
    setBookmarkedIds([]);
    setResources(SEED_RESOURCES);
    setChatCache(SEED_CHAT_MESSAGES);
  }, []);

  const roadmap = useMemo(
    () =>
      buildPersonalizedRoadmap({
        selectedDomains: profile.selectedDomains,
        level: profile.level,
        goal: profile.goal,
        completedTopicIds,
        resources,
      }),
    [profile.selectedDomains, profile.level, profile.goal, completedTopicIds, resources]
  );

  const value = useMemo(
    () => ({
      isHydrating,
      profile,
      updateProfile,
      completedTopicIds,
      toggleTopicCompleted,
      bookmarkedIds,
      toggleBookmark,
      resources,
      addResourceContribution,
      upvoteResource,
      chatCache,
      updateDomainChatCache,
      pushState,
      enableNotifications,
      syncLoading,
      syncError,
      dataSource,
      lastSyncedAt,
      refreshCommunity: () => syncRemoteResources(resources),
      appStateStatus,
      roadmap,
      resetAllProgress,
    }),
    [
      isHydrating,
      profile,
      updateProfile,
      completedTopicIds,
      toggleTopicCompleted,
      bookmarkedIds,
      toggleBookmark,
      resources,
      addResourceContribution,
      upvoteResource,
      chatCache,
      updateDomainChatCache,
      pushState,
      enableNotifications,
      syncLoading,
      syncError,
      dataSource,
      lastSyncedAt,
      syncRemoteResources,
      appStateStatus,
      roadmap,
      resetAllProgress,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
