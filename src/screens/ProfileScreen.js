import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ResourceCard from '../components/ResourceCard';
import { isFirebaseConfigured } from '../config/firebaseConfig';
import { useApp } from '../context/AppContext';
import { TOPICS } from '../data/mathRoadmaps';
import { scheduleStudyReminderNotification } from '../services/notificationService';
import { COLORS, GOALS, LEVELS } from '../theme';

export default function ProfileScreen({ navigation }) {
  const {
    profile,
    roadmap,
    resources,
    bookmarkedIds,
    toggleBookmark,
    upvoteResource,
    pushState,
    enableNotifications,
    dataSource,
    appStateStatus,
    lastSyncedAt,
    resetAllProgress,
  } = useApp();

  const bookmarkedResources = useMemo(
    () => resources.filter((r) => bookmarkedIds.includes(r.id)),
    [resources, bookmarkedIds]
  );

  const handleEnablePush = async () => {
    const info = await enableNotifications();
    if (info.granted) {
      Alert.alert(
        'Notifications Ready',
        info.expoPushToken
          ? `Expo Push Token registered:\n${info.expoPushToken}`
          : info.reason || 'Local notifications enabled!'
      );
    } else {
      Alert.alert('Permission Denied', info.reason || 'Notifications remain disabled.');
    }
  };

  const handleTestDeepLinkNotification = async () => {
    const targetTopic = roadmap.tracks[0]?.topics[0] || TOPICS[0];
    const res = await scheduleStudyReminderNotification({
      topicTitle: targetTopic.title,
      topicId: targetTopic.id,
      seconds: 3,
    });
    if (res.scheduled) {
      Alert.alert(
        'Test Notification Triggered',
        'Wait 3 seconds, then tap the notification to deep-link into TopicDetail!'
      );
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Local Progress?',
      'This clears AsyncStorage roadmap preferences, completed topics, and bookmarks.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetAllProgress();
            navigation.replace('Onboarding');
          },
        },
      ]
    );
  };

  const levelLabel = LEVELS.find((l) => l.id === profile.level)?.label || profile.level;
  const goalLabel = GOALS.find((g) => g.id === profile.goal)?.label || profile.goal;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(profile.name || 'M')[0].toUpperCase()}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{profile.name}</Text>
            <Text style={styles.meta}>
              {levelLabel} · {goalLabel}
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('Onboarding', { isEditing: true })}
            style={styles.editBtn}
          >
            <Text style={styles.editBtnText}>Edit</Text>
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{roadmap.totalCompleted}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{roadmap.tracks.length}</Text>
            <Text style={styles.statLabel}>Active Tracks</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{bookmarkedResources.length}</Text>
            <Text style={styles.statLabel}>Bookmarks</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Platform & Persistence Diagnostics</Text>
          <View style={styles.diagRow}>
            <Text style={styles.diagKey}>OS / Platform</Text>
            <Text style={styles.diagVal}>{Platform.OS.toUpperCase()}</Text>
          </View>
          <View style={styles.diagRow}>
            <Text style={styles.diagKey}>AppState Lifecycle</Text>
            <Text style={styles.diagVal}>{appStateStatus}</Text>
          </View>
          <View style={styles.diagRow}>
            <Text style={styles.diagKey}>Firebase Config</Text>
            <Text style={styles.diagVal}>
              {isFirebaseConfigured ? 'Connected' : 'Local Fallback (add .env)'}
            </Text>
          </View>
          <View style={styles.diagRow}>
            <Text style={styles.diagKey}>Data Source</Text>
            <Text style={styles.diagVal}>{dataSource}</Text>
          </View>
          <View style={styles.diagRow}>
            <Text style={styles.diagKey}>Last Sync</Text>
            <Text style={styles.diagVal}>
              {lastSyncedAt ? new Date(lastSyncedAt).toLocaleTimeString() : 'Pending'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Notifications & Push Tokens</Text>
          <Text style={styles.cardSub}>
            Permission: {pushState.status} · Token:{' '}
            {pushState.expoPushToken ? pushState.expoPushToken.slice(0, 26) + '...' : 'Not registered'}
          </Text>
          <View style={styles.btnRow}>
            <Pressable onPress={handleEnablePush} style={styles.primarySmallBtn}>
              <Ionicons name="notifications" size={16} color="#FFFFFF" />
              <Text style={styles.primarySmallText}>Enable Push</Text>
            </Pressable>
            <Pressable onPress={handleTestDeepLinkNotification} style={styles.outlineSmallBtn}>
              <Text style={styles.outlineSmallText}>Test 3s Deep Link</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Bookmarked Resources ({bookmarkedResources.length})
        </Text>
        {bookmarkedResources.length > 0 ? (
          bookmarkedResources.map((item) => (
            <ResourceCard
              key={item.id}
              resource={item}
              isBookmarked
              onToggleBookmark={toggleBookmark}
              onUpvote={upvoteResource}
            />
          ))
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Tap the bookmark icon on any video, simulation, or puzzle to save it offline.
            </Text>
          </View>
        )}

        <Pressable onPress={handleReset} style={styles.resetBtn}>
          <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
          <Text style={styles.resetText}>Reset Local AsyncStorage Data</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 16, paddingBottom: 32 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  profileInfo: { flex: 1 },
  name: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  editBtn: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  editBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statVal: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  statLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  cardSub: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 12 },
  diagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg,
  },
  diagKey: { fontSize: 12, color: COLORS.textMuted },
  diagVal: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  btnRow: { flexDirection: 'row', gap: 10 },
  primarySmallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primarySmallText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  outlineSmallBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 10,
  },
  outlineSmallText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: 10 },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  emptyText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COLORS.dangerLight,
    marginTop: 8,
  },
  resetText: { fontSize: 13, fontWeight: '700', color: COLORS.danger },
});
