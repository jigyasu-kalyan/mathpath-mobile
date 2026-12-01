import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  PROFILE: '@mathpath/profile_v1',
  COMPLETED: '@mathpath/completed_v1',
  BOOKMARKS: '@mathpath/bookmarks_v1',
  RESOURCES: '@mathpath/resources_v1',
  CHAT: '@mathpath/chat_v1',
  PUSH_TOKEN: '@mathpath/push_token_v1',
};

async function readJson(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`AsyncStorage read failed for ${key}:`, err?.message);
    return fallback;
  }
}

async function writeJson(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`AsyncStorage write failed for ${key}:`, err?.message);
    return false;
  }
}

export const storageService = {
  loadProfile: () => readJson(KEYS.PROFILE, null),
  saveProfile: (profile) => writeJson(KEYS.PROFILE, profile),

  loadCompletedTopics: () => readJson(KEYS.COMPLETED, []),
  saveCompletedTopics: (ids) => writeJson(KEYS.COMPLETED, ids),

  loadBookmarks: () => readJson(KEYS.BOOKMARKS, []),
  saveBookmarks: (ids) => writeJson(KEYS.BOOKMARKS, ids),

  loadCachedResources: () => readJson(KEYS.RESOURCES, null),
  saveCachedResources: (resources) => writeJson(KEYS.RESOURCES, resources),

  loadChatCache: () => readJson(KEYS.CHAT, null),
  saveChatCache: (chatMap) => writeJson(KEYS.CHAT, chatMap),

  loadPushToken: () => readJson(KEYS.PUSH_TOKEN, null),
  savePushToken: (tokenInfo) => writeJson(KEYS.PUSH_TOKEN, tokenInfo),

  async clearAllLocalData() {
    await AsyncStorage.multiRemove(Object.values(KEYS));
  },
};
