import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ResourceCard from '../components/ResourceCard';
import { useApp } from '../context/AppContext';
import { DOMAINS, TOPICS } from '../data/mathRoadmaps';
import { COLORS, RESOURCE_TYPES } from '../theme';

export default function ExploreScreen({ navigation }) {
  const {
    resources,
    bookmarkedIds,
    toggleBookmark,
    upvoteResource,
    syncLoading,
    refreshCommunity,
  } = useApp();

  const [queryText, setQueryText] = useState('');
  const [selectedDomainId, setSelectedDomainId] = useState('all');
  const [selectedType, setSelectedType] = useState('all');

  const topicMap = useMemo(() => {
    const map = {};
    for (const t of TOPICS) map[t.id] = t;
    return map;
  }, []);

  const filteredTopics = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return TOPICS.filter((topic) => {
      if (selectedDomainId !== 'all' && topic.domainId !== selectedDomainId) return false;
      if (!q) return true;
      return (
        topic.title.toLowerCase().includes(q) ||
        topic.summary.toLowerCase().includes(q) ||
        topic.keyIdea.toLowerCase().includes(q)
      );
    });
  }, [queryText, selectedDomainId]);

  const filteredResources = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return resources
      .filter((res) => {
        const topic = topicMap[res.topicId];
        if (selectedDomainId !== 'all' && topic?.domainId !== selectedDomainId) return false;
        if (selectedType !== 'all' && res.type !== selectedType) return false;
        if (!q) return true;
        return (
          res.title.toLowerCase().includes(q) ||
          (res.description || '').toLowerCase().includes(q) ||
          (topic?.title || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
  }, [resources, topicMap, selectedDomainId, selectedType, queryText]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={filteredResources}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={syncLoading} onRefresh={refreshCommunity} />}
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>Explore Mathematics</Text>
            <Text style={styles.subtitle}>
              Discover concepts, visual simulations, games & problems across 6 domains
            </Text>

            <View style={styles.searchWrap}>
              <Ionicons name="search" size={18} color={COLORS.textMuted} />
              <TextInput
                value={queryText}
                onChangeText={setQueryText}
                placeholder="Search eigenvalues, Bayes, RSA, graphs..."
                placeholderTextColor={COLORS.textMuted}
                style={styles.searchInput}
              />
              {queryText ? (
                <Pressable onPress={() => setQueryText('')}>
                  <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              <Pressable
                onPress={() => setSelectedDomainId('all')}
                style={[styles.chip, selectedDomainId === 'all' && styles.chipActive]}
              >
                <Text
                  style={[styles.chipText, selectedDomainId === 'all' && styles.chipTextActive]}
                >
                  All Domains
                </Text>
              </Pressable>
              {DOMAINS.map((d) => {
                const active = selectedDomainId === d.id;
                return (
                  <Pressable
                    key={d.id}
                    onPress={() => setSelectedDomainId(d.id)}
                    style={[
                      styles.chip,
                      active && { backgroundColor: d.color, borderColor: d.color },
                    ]}
                  >
                    <Text style={[styles.chipText, active && { color: '#FFFFFF' }]}>
                      {d.shortTitle}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.sectionHeader}>
              Matching Topics ({filteredTopics.length})
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.topicStrip}
            >
              {filteredTopics.map((topic) => {
                const domain = DOMAINS.find((d) => d.id === topic.domainId);
                return (
                  <Pressable
                    key={topic.id}
                    onPress={() => navigation.navigate('TopicDetail', { topicId: topic.id })}
                    style={styles.topicCard}
                  >
                    <Text style={[styles.topicDomain, { color: domain?.color || COLORS.primary }]}>
                      {domain?.shortTitle}
                    </Text>
                    <Text style={styles.topicTitle} numberOfLines={2}>
                      {topic.title}
                    </Text>
                    <Text style={styles.topicMeta}>
                      {topic.level} · {topic.estimatedMinutes}m
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.sectionHeader}>
              Learning Resources ({filteredResources.length})
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              <Pressable
                onPress={() => setSelectedType('all')}
                style={[styles.chip, selectedType === 'all' && styles.chipActive]}
              >
                <Text style={[styles.chipText, selectedType === 'all' && styles.chipTextActive]}>
                  All Formats
                </Text>
              </Pressable>
              {Object.entries(RESOURCE_TYPES).map(([key, meta]) => {
                const active = selectedType === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setSelectedType(key)}
                    style={[
                      styles.chip,
                      active && { backgroundColor: meta.color, borderColor: meta.color },
                    ]}
                  >
                    <Text style={[styles.chipText, active && { color: '#FFFFFF' }]}>
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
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
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={32} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No matching resources found. Try clearing a filter.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 16, paddingBottom: 28 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2, marginBottom: 12 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  filterRow: { gap: 8, paddingBottom: 12 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 6,
    marginBottom: 8,
  },
  topicStrip: { gap: 10, paddingBottom: 14 },
  topicCard: {
    width: 185,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topicDomain: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  topicTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  topicMeta: { fontSize: 11, color: COLORS.textMuted, textTransform: 'capitalize' },
  empty: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  emptyText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
});
