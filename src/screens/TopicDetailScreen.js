import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ResourceCard from '../components/ResourceCard';
import { useApp } from '../context/AppContext';
import { DOMAINS, TOPICS } from '../data/mathRoadmaps';
import { scheduleStudyReminderNotification } from '../services/notificationService';
import { COLORS } from '../theme';

export default function TopicDetailScreen({ route, navigation }) {
  const { topicId } = route.params || {};
  const {
    profile,
    resources,
    completedTopicIds,
    toggleTopicCompleted,
    bookmarkedIds,
    toggleBookmark,
    upvoteResource,
  } = useApp();

  const topic = useMemo(() => TOPICS.find((t) => t.id === topicId) || TOPICS[0], [topicId]);
  const domain = useMemo(() => DOMAINS.find((d) => d.id === topic.domainId), [topic]);
  const isCompleted = completedTopicIds.includes(topic.id);

  const prereqTopics = useMemo(
    () => TOPICS.filter((t) => topic.prerequisites.includes(t.id)),
    [topic]
  );
  const nextTopicObjs = useMemo(
    () => TOPICS.filter((t) => topic.nextTopics.includes(t.id)),
    [topic]
  );
  const connectedDomains = useMemo(
    () => DOMAINS.filter((d) => topic.connections.includes(d.id)),
    [topic]
  );

  const topicResources = useMemo(() => {
    return resources
      .filter((r) => r.topicId === topic.id)
      .sort((a, b) => {
        const aMatch = (a.goalTags || []).includes(profile.goal) ? 1 : 0;
        const bMatch = (b.goalTags || []).includes(profile.goal) ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
        return (b.upvotes || 0) - (a.upvotes || 0);
      });
  }, [resources, topic.id, profile.goal]);

  const handleReminder = async () => {
    const res = await scheduleStudyReminderNotification({
      topicTitle: topic.title,
      topicId: topic.id,
      seconds: 4,
    });
    if (res.scheduled) {
      Alert.alert('Reminder Set', 'A study reminder for this topic will arrive in 4 seconds.');
    } else {
      Alert.alert('Permission needed', 'Enable notifications in the Profile tab.');
    }
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <View style={styles.headerCard}>
        <View style={styles.badgeRow}>
          <View style={[styles.domainBadge, { backgroundColor: domain?.bg || COLORS.primaryLight }]}>
            <Text style={[styles.domainText, { color: domain?.color || COLORS.primary }]}>
              {domain?.title}
            </Text>
          </View>
          <Text style={styles.metaText}>
            {topic.level} · {topic.estimatedMinutes} min
          </Text>
        </View>

        <Text style={styles.title}>{topic.title}</Text>
        <Text style={styles.summary}>{topic.summary}</Text>

        <View style={styles.keyIdeaBox}>
          <Ionicons name="bulb" size={18} color={COLORS.warning} />
          <View style={styles.keyIdeaContent}>
            <Text style={styles.keyIdeaLabel}>Core Mathematical Idea</Text>
            <Text style={styles.keyIdeaText}>{topic.keyIdea}</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => toggleTopicCompleted(topic.id)}
            style={[styles.completeBtn, isCompleted && styles.completeBtnDone]}
          >
            <Ionicons
              name={isCompleted ? 'checkmark-circle' : 'checkmark-circle-outline'}
              size={18}
              color="#FFFFFF"
            />
            <Text style={styles.completeBtnText}>
              {isCompleted ? 'Completed' : 'Mark Complete'}
            </Text>
          </Pressable>

          <Pressable onPress={handleReminder} style={styles.nudgeBtn}>
            <Ionicons name="notifications-outline" size={18} color={COLORS.primary} />
          </Pressable>
        </View>
      </View>

      {(prereqTopics.length > 0 || nextTopicObjs.length > 0 || connectedDomains.length > 0) ? (
        <View style={styles.connectionsCard}>
          <Text style={styles.sectionTitle}>Concept Connections</Text>
          {prereqTopics.length > 0 ? (
            <View style={styles.linkGroup}>
              <Text style={styles.linkGroupLabel}>Builds on:</Text>
              <View style={styles.chipWrap}>
                {prereqTopics.map((t) => (
                  <Pressable
                    key={t.id}
                    onPress={() => navigation.push('TopicDetail', { topicId: t.id })}
                    style={styles.linkChip}
                  >
                    <Ionicons name="arrow-back" size={12} color={COLORS.primary} />
                    <Text style={styles.linkChipText}>{t.title}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {nextTopicObjs.length > 0 ? (
            <View style={styles.linkGroup}>
              <Text style={styles.linkGroupLabel}>Leads to:</Text>
              <View style={styles.chipWrap}>
                {nextTopicObjs.map((t) => (
                  <Pressable
                    key={t.id}
                    onPress={() => navigation.push('TopicDetail', { topicId: t.id })}
                    style={styles.linkChip}
                  >
                    <Text style={styles.linkChipText}>{t.title}</Text>
                    <Ionicons name="arrow-forward" size={12} color={COLORS.primary} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {connectedDomains.length > 0 ? (
            <View style={styles.linkGroup}>
              <Text style={styles.linkGroupLabel}>Connects with other math areas:</Text>
              <View style={styles.chipWrap}>
                {connectedDomains.map((d) => (
                  <View key={d.id} style={[styles.crossBadge, { backgroundColor: d.bg }]}>
                    <Text style={[styles.crossText, { color: d.color }]}>{d.title}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.communityRow}>
        <Pressable
          onPress={() => navigation.navigate('ContributeModal', { topicId: topic.id })}
          style={styles.contributeBtn}
        >
          <Ionicons name="add-circle" size={18} color="#FFFFFF" />
          <Text style={styles.contributeBtnText}>Add Resource / Problem</Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('TopicChat', { domainId: topic.domainId })}
          style={styles.chatBtn}
        >
          <Ionicons name="chatbubbles-outline" size={18} color={COLORS.primary} />
          <Text style={styles.chatBtnText}>Study Chat</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>
        Curated & Community Resources ({topicResources.length})
      </Text>
      {topicResources.map((item) => (
        <ResourceCard
          key={item.id}
          resource={item}
          isBookmarked={bookmarkedIds.includes(item.id)}
          onToggleBookmark={toggleBookmark}
          onUpvote={upvoteResource}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 16, paddingBottom: 32 },
  headerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  domainBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  domainText: { fontSize: 12, fontWeight: '700' },
  metaText: { fontSize: 12, color: COLORS.textMuted, textTransform: 'capitalize' },
  title: { fontSize: 21, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  summary: { fontSize: 14, lineHeight: 20, color: COLORS.textSecondary, marginBottom: 12 },
  keyIdeaBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: COLORS.warningLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  keyIdeaContent: { flex: 1 },
  keyIdeaLabel: { fontSize: 11, fontWeight: '800', color: COLORS.warning, marginBottom: 2 },
  keyIdeaText: { fontSize: 13, lineHeight: 18, color: COLORS.text },
  actionRow: { flexDirection: 'row', gap: 10 },
  completeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  completeBtnDone: { backgroundColor: COLORS.accent },
  completeBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  nudgeBtn: {
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
  },
  connectionsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: 10 },
  linkGroup: { marginBottom: 10 },
  linkGroupLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted, marginBottom: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  linkChipText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  crossBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  crossText: { fontSize: 11, fontWeight: '700' },
  communityRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  contributeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    borderRadius: 12,
  },
  contributeBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  chatBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
});
