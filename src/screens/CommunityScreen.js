import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ResourceCard from '../components/ResourceCard';
import { useApp } from '../context/AppContext';
import { DOMAINS, TOPICS } from '../data/mathRoadmaps';
import { COLORS } from '../theme';

export default function CommunityScreen({ navigation }) {
  const {
    resources,
    chatCache,
    bookmarkedIds,
    toggleBookmark,
    upvoteResource,
    syncLoading,
    refreshCommunity,
  } = useApp();

  const topicMap = useMemo(() => {
    const map = {};
    for (const t of TOPICS) map[t.id] = t;
    return map;
  }, []);

  const recentFeed = useMemo(
    () => [...resources].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 12),
    [resources]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={recentFeed}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={syncLoading} onRefresh={refreshCommunity} />}
        ListHeaderComponent={
          <View>
            <View style={styles.topBar}>
              <View>
                <Text style={styles.title}>Community Hub</Text>
                <Text style={styles.subtitle}>
                  Join domain study chats & share resources or puzzles
                </Text>
              </View>
              <Pressable
                onPress={() => navigation.navigate('ContributeModal')}
                style={styles.addBtn}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.addBtnText}>Share</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>Real-Time Study Rooms</Text>
            <View style={styles.roomsGrid}>
              {DOMAINS.map((domain) => {
                const count = (chatCache[domain.id] || []).length;
                return (
                  <Pressable
                    key={domain.id}
                    onPress={() => navigation.navigate('TopicChat', { domainId: domain.id })}
                    style={styles.roomCard}
                  >
                    <View style={[styles.roomIcon, { backgroundColor: domain.bg }]}>
                      <Ionicons name={domain.icon} size={18} color={domain.color} />
                    </View>
                    <Text style={styles.roomTitle} numberOfLines={1}>
                      {domain.title}
                    </Text>
                    <Text style={styles.roomCount}>{count} messages</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>Latest Community Contributions</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ResourceCard
            resource={item}
            topicTitle={topicMap[item.topicId]?.title}
            isBookmarked={bookmarkedIds.includes(item.id)}
            onToggleBookmark={toggleBookmark}
            onUpvote={upvoteResource}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 16, paddingBottom: 28 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2, maxWidth: 240 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
  },
  addBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
    marginTop: 4,
  },
  roomsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
  },
  roomCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roomIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  roomTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  roomCount: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
});
