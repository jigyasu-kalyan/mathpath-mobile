import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Alert, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RESOURCE_TYPES } from '../theme';

export default function ResourceCard({
  resource,
  isBookmarked,
  onToggleBookmark,
  onUpvote,
  topicTitle,
}) {
  const meta = RESOURCE_TYPES[resource.type] || RESOURCE_TYPES.article;
  const imageUri = resource.imageUrl || resource.localImageUri;

  const handleOpen = async () => {
    if (!resource.url) {
      Alert.alert(resource.title, resource.description || 'Community contributed problem.');
      return;
    }
    try {
      const supported = await Linking.canOpenURL(resource.url);
      if (supported) {
        await Linking.openURL(resource.url);
      } else {
        Alert.alert('Cannot open link', resource.url);
      }
    } catch {
      Alert.alert('Link error', 'Unable to open this URL on the current device.');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.typeBadge, { backgroundColor: meta.bg }]}>
          <Ionicons name={meta.icon} size={13} color={meta.color} />
          <Text style={[styles.typeText, { color: meta.color }]}>{meta.label}</Text>
        </View>
        <View style={styles.actionsRow}>
          {resource.synced === false ? (
            <View style={styles.localPill}>
              <Text style={styles.localPillText}>Local</Text>
            </View>
          ) : null}
          <Pressable
            onPress={() => onToggleBookmark?.(resource.id)}
            hitSlop={8}
            style={styles.iconBtn}
          >
            <Ionicons
              name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isBookmarked ? COLORS.primary : COLORS.textMuted}
            />
          </Pressable>
        </View>
      </View>

      {topicTitle ? <Text style={styles.topicLabel}>{topicTitle}</Text> : null}
      <Text style={styles.title}>{resource.title}</Text>
      {resource.description ? <Text style={styles.desc}>{resource.description}</Text> : null}

      {imageUri ? (
        <View style={styles.imageWrap}>
          <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          <Text style={styles.imageCaption}>
            {resource.remoteImageUrl ? 'Synced remoteUrl' : 'Device localUri preview'}
          </Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.author}>By {resource.author || 'Community Learner'}</Text>
        <View style={styles.footerButtons}>
          <Pressable onPress={() => onUpvote?.(resource.id)} style={styles.upvoteBtn}>
            <Ionicons name="arrow-up-circle-outline" size={16} color={COLORS.primary} />
            <Text style={styles.upvoteText}>{resource.upvotes || 0}</Text>
          </Pressable>
          <Pressable onPress={handleOpen} style={styles.openBtn}>
            <Text style={styles.openBtnText}>{resource.url ? 'Explore' : 'View'}</Text>
            <Ionicons
              name={resource.url ? 'open-outline' : 'eye-outline'}
              size={14}
              color="#FFFFFF"
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  localPill: {
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  localPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.warning,
  },
  iconBtn: {
    padding: 2,
  },
  topicLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  imageWrap: {
    marginBottom: 10,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewImage: {
    width: '100%',
    height: 150,
    backgroundColor: COLORS.bg,
  },
  imageCaption: {
    fontSize: 11,
    color: COLORS.textMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: COLORS.bg,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  author: {
    fontSize: 12,
    color: COLORS.textMuted,
    flex: 1,
    marginRight: 8,
  },
  footerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  upvoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  upvoteText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  openBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
