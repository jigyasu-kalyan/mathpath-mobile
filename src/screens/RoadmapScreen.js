import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { scheduleStudyReminderNotification } from '../services/notificationService';
import { COLORS, GOALS, LEVELS } from '../theme';

export default function RoadmapScreen({ navigation }) {
  const {
    profile,
    roadmap,
    syncLoading,
    syncError,
    refreshCommunity,
    dataSource,
  } = useApp();

  const [activeDomainId, setActiveDomainId] = useState(
    roadmap.tracks[0]?.domain.id || 'linear-algebra'
  );

  useEffect(() => {
    if (roadmap.tracks.length > 0) {
      const exists = roadmap.tracks.some((t) => t.domain.id === activeDomainId);
      if (!exists) setActiveDomainId(roadmap.tracks[0].domain.id);
    }
  }, [roadmap.tracks, activeDomainId]);

  const activeTrack =
    roadmap.tracks.find((t) => t.domain.id === activeDomainId) || roadmap.tracks[0];

  const levelLabel = LEVELS.find((l) => l.id === profile.level)?.label || profile.level;
  const goalLabel = GOALS.find((g) => g.id === profile.goal)?.label || profile.goal;

  const handleScheduleReminder = async () => {
    if (!activeTrack) return;
    const nextTopic =
      activeTrack.topics.find((t) => t.id === activeTrack.nextUpTopicId) ||
      activeTrack.topics[0];
    if (!nextTopic) return;

    const res = await scheduleStudyReminderNotification({
      topicTitle: nextTopic.title,
      topicId: nextTopic.id,
      seconds: 4,
    });
    if (res.scheduled) {
      Alert.alert(
        'Study Reminder Scheduled',
        `You'll get a notification in 4 seconds for "${nextTopic.title}". Tap it to deep-link straight to the topic!`
      );
    } else {
      Alert.alert('Notifications disabled', 'Allow notifications in settings or Profile tab.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={syncLoading} onRefresh={refreshCommunity} />}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Hi, {profile.name}</Text>
            <Text style={styles.subtitle}>Your Personalized Math Roadmap</Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('Onboarding', { isEditing: true })}
            style={styles.tuneBtn}
          >
            <Ionicons name="options-outline" size={18} color={COLORS.primary} />
            <Text style={styles.tuneText}>Tune</Text>
          </Pressable>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={styles.pillRow}>
              <View style={styles.metaPill}>
                <Text style={styles.metaPillText}>{levelLabel}</Text>
              </View>
              <View style={styles.metaPill}>
                <Text style={styles.metaPillText}>{goalLabel}</Text>
              </View>
            </View>
            <Text style={styles.sourceText}>
              {dataSource === 'firebase' ? 'Cloud Synced' : 'Offline Ready'}
            </Text>
          </View>

          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>
              {roadmap.totalCompleted} of {roadmap.totalTopics} topics completed
            </Text>
            <Text style={styles.progressPct}>{roadmap.overallPct}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${roadmap.overallPct}%` }]} />
          </View>

          <View style={styles.quickRow}>
            <Pressable onPress={handleScheduleReminder} style={styles.reminderBtn}>
              <Ionicons name="notifications-outline" size={15} color={COLORS.primary} />
              <Text style={styles.reminderText}>Send 4s Study Nudge</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                navigation.navigate('ContributeModal', {
                  topicId: activeTrack?.nextUpTopicId || activeTrack?.topics[0]?.id,
                })
              }
              style={styles.contributeMiniBtn}
            >
              <Ionicons name="add-circle-outline" size={15} color={COLORS.accent} />
              <Text style={styles.contributeMiniText}>Contribute</Text>
            </Pressable>
          </View>
        </View>

        {syncError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{syncError}</Text>
            <Pressable onPress={refreshCommunity}>
              <Text style={styles.retryLink}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.trackTabs}
        >
          {roadmap.tracks.map((track) => {
            const active = track.domain.id === activeTrack?.domain.id;
            return (
              <Pressable
                key={track.domain.id}
                onPress={() => setActiveDomainId(track.domain.id)}
                style={[
                  styles.trackChip,
                  active && { backgroundColor: track.domain.color, borderColor: track.domain.color },
                ]}
              >
                <Ionicons
                  name={track.domain.icon}
                  size={15}
                  color={active ? '#FFFFFF' : track.domain.color}
                />
                <Text style={[styles.trackChipText, active && { color: '#FFFFFF' }]}>
                  {track.domain.shortTitle} ({track.completedCount}/{track.totalCount})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {activeTrack ? (
          <View style={styles.trackSection}>
            <View style={styles.trackBanner}>
              <View style={styles.trackBannerInfo}>
                <Text style={styles.trackTitle}>{activeTrack.domain.title}</Text>
                <Text style={styles.trackTagline}>{activeTrack.domain.tagline}</Text>
                <Text style={styles.trackTime}>
                  {activeTrack.remainingMinutes > 0
                    ? `~${activeTrack.remainingMinutes} min remaining on this path`
                    : 'Track completed! Keep exploring community problems.'}
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  navigation.navigate('TopicChat', { domainId: activeTrack.domain.id })
                }
                style={[styles.chatCircleBtn, { backgroundColor: activeTrack.domain.bg }]}
              >
                <Ionicons name="chatbubbles" size={20} color={activeTrack.domain.color} />
              </Pressable>
            </View>

            {activeTrack.topics.map((topic, index) => {
              const isLast = index === activeTrack.topics.length - 1;
              const statusColor =
                topic.status === 'completed'
                  ? COLORS.accent
                  : topic.status === 'ready'
                  ? activeTrack.domain.color
                  : COLORS.textMuted;

              const statusLabel =
                topic.status === 'completed'
                  ? 'Completed'
                  : topic.status === 'ready'
                  ? 'Ready Next'
                  : 'Prereqs Recommended';

              return (
                <View key={topic.id} style={styles.nodeRow}>
                  <View style={styles.timelineCol}>
                    <View
                      style={[
                        styles.nodeDot,
                        {
                          borderColor: statusColor,
                          backgroundColor:
                            topic.status === 'completed' ? statusColor : COLORS.surface,
                        },
                      ]}
                    >
                      {topic.status === 'completed' ? (
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      ) : (
                        <Text style={[styles.nodeNum, { color: statusColor }]}>{index + 1}</Text>
                      )}
                    </View>
                    {!isLast ? <View style={styles.connectorLine} /> : null}
                  </View>

                  <Pressable
                    onPress={() => navigation.navigate('TopicDetail', { topicId: topic.id })}
                    style={({ pressed }) => [
                      styles.nodeCard,
                      topic.id === activeTrack.nextUpTopicId &&
                        topic.status !== 'completed' && {
                          borderColor: activeTrack.domain.color,
                          borderWidth: 1.5,
                        },
                      pressed && { opacity: 0.9 },
                    ]}
                  >
                    <View style={styles.nodeCardTop}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              topic.status === 'completed'
                                ? COLORS.accentLight
                                : topic.status === 'ready'
                                ? activeTrack.domain.bg
                                : COLORS.bg,
                          },
                        ]}
                      >
                        <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                          {statusLabel}
                        </Text>
                      </View>
                      <Text style={styles.durationText}>{topic.estimatedMinutes} min</Text>
                    </View>

                    <Text style={styles.nodeTitle}>{topic.title}</Text>
                    <Text style={styles.nodeSummary} numberOfLines={2}>
                      {topic.summary}
                    </Text>

                    <View style={styles.nodeFooter}>
                      <Text style={styles.resCount}>
                        {topic.recommendedResourceCount} curated resources
                      </Text>
                      <View style={styles.openNode}>
                        <Text style={[styles.openNodeText, { color: activeTrack.domain.color }]}>
                          Open
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={14}
                          color={activeTrack.domain.color}
                        />
                      </View>
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 16, paddingBottom: 28 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  greeting: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  tuneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  tuneText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  pillRow: { flexDirection: 'row', gap: 6 },
  metaPill: {
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  metaPillText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  sourceText: { fontSize: 11, fontWeight: '600', color: COLORS.accent },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressTitle: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  progressPct: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  progressTrack: {
    height: 8,
    borderRadius: 99,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 99 },
  quickRow: { flexDirection: 'row', gap: 10 },
  reminderBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 9,
    borderRadius: 10,
  },
  reminderText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  contributeMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  contributeMiniText: { fontSize: 12, fontWeight: '700', color: COLORS.accent },
  errorBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: { fontSize: 12, color: COLORS.danger, flex: 1, marginRight: 8 },
  retryLink: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  trackTabs: { gap: 8, paddingBottom: 12 },
  trackChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  trackChipText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  trackSection: { marginTop: 2 },
  trackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  trackBannerInfo: { flex: 1, marginRight: 10 },
  trackTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  trackTagline: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  trackTime: { fontSize: 11, fontWeight: '600', color: COLORS.primary, marginTop: 6 },
  chatCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeRow: { flexDirection: 'row', alignItems: 'stretch' },
  timelineCol: { width: 34, alignItems: 'center' },
  nodeDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  nodeNum: { fontSize: 12, fontWeight: '800' },
  connectorLine: {
    flex: 1,
    width: 2,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  nodeCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  nodeCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  durationText: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  nodeTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  nodeSummary: { fontSize: 13, lineHeight: 18, color: COLORS.textSecondary, marginBottom: 10 },
  nodeFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resCount: { fontSize: 12, color: COLORS.textMuted },
  openNode: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  openNodeText: { fontSize: 12, fontWeight: '700' },
});
