import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

let activeChatDomainId = null;

export function setActiveChatDomain(domainId) {
  activeChatDomainId = domainId;
}

/**
 * Configures foreground notification behavior (Mobile-6):
 * If the user is already viewing the matching study chat, suppress the banner;
 * otherwise show the alert cleanly while the app is active.
 */
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const data = notification?.request?.content?.data || {};
    const inMatchingChat =
      data.screen === 'TopicChat' && data.domainId && data.domainId === activeChatDomainId;

    return {
      shouldShowBanner: !inMatchingChat,
      shouldShowList: !inMatchingChat,
      shouldPlaySound: !inMatchingChat,
      shouldSetBadge: false,
    };
  },
});

export async function registerForPushNotificationsAsync() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('study-reminders', {
      name: 'Study Reminders & Community Updates',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#3B5BDB',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return {
      granted: false,
      status: finalStatus,
      expoPushToken: null,
      deviceToken: null,
      reason: 'Notification permission was denied by the user.',
    };
  }

  if (!Device.isDevice) {
    return {
      granted: true,
      status: finalStatus,
      expoPushToken: null,
      deviceToken: null,
      reason: 'Local notifications work on simulators; remote FCM/APNs push tokens require a physical device.',
    };
  }

  let expoPushToken = null;
  let deviceToken = null;

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId || Constants?.easConfig?.projectId;
    const tokenRes = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();
    expoPushToken = tokenRes?.data || null;
  } catch (err) {
    console.warn('Expo push token unavailable:', err?.message);
  }

  try {
    const nativeRes = await Notifications.getDevicePushTokenAsync();
    deviceToken = nativeRes?.data ? String(nativeRes.data) : null;
  } catch {
    // Expected in Expo Go without standalone FCM/APNs setup
  }

  return {
    granted: true,
    status: finalStatus,
    expoPushToken,
    deviceToken,
    reason: null,
  };
}

export async function scheduleStudyReminderNotification({ topicTitle, topicId, seconds = 4 }) {
  const perm = await Notifications.getPermissionsAsync();
  if (perm.status !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    if (req.status !== 'granted') {
      return { scheduled: false, reason: 'Permission denied' };
    }
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'MathPath Study Nudge',
      body: `Ready to explore "${topicTitle}"? Tap to jump straight into your roadmap node.`,
      data: {
        screen: 'TopicDetail',
        topicId,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: Platform.OS === 'android' ? 'study-reminders' : undefined,
    },
  });

  return { scheduled: true, identifier };
}
