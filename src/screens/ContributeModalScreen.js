import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { TOPICS } from '../data/mathRoadmaps';
import { COLORS, RESOURCE_TYPES } from '../theme';

export default function ContributeModalScreen({ route, navigation }) {
  const { profile, addResourceContribution } = useApp();
  const initialTopicId = route?.params?.topicId || TOPICS[0].id;

  const [topicId, setTopicId] = useState(initialTopicId);
  const [type, setType] = useState('problem');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [localImageUri, setLocalImageUri] = useState(null);
  const [permissionNote, setPermissionNote] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const pickFromGallery = async () => {
    setPermissionNote(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== 'granted') {
      setPermissionNote('Photo library permission denied. You can still submit text & links!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.75,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setLocalImageUri(result.assets[0].uri);
    } else {
      setPermissionNote('Gallery picker cancelled.');
    }
  };

  const captureFromCamera = async () => {
    setPermissionNote(null);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== 'granted') {
      setPermissionNote('Camera permission denied. Try choosing an existing photo or skip media.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.75,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setLocalImageUri(result.assets[0].uri);
    } else {
      setPermissionNote('Camera capture cancelled.');
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Give your resource or problem a clear title.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Description required', 'Briefly explain why this helps learners.');
      return;
    }

    setSubmitting(true);
    try {
      await addResourceContribution({
        topicId,
        type,
        title: title.trim(),
        description: description.trim(),
        url: url.trim() || '',
        author: profile.name || 'Community Learner',
        goalTags: [profile.goal || 'intuition'],
        localImageUri,
      });
      navigation.goBack();
    } catch (err) {
      Alert.alert('Save failed', err?.message || 'Unable to save contribution.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Contribute to MathPath</Text>
        <Text style={styles.subheading}>
          Share a video, interactive simulation, thought-provoking problem, or handwritten diagram.
        </Text>

        <Text style={styles.label}>Target Topic</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalChips}
        >
          {TOPICS.map((t) => {
            const active = topicId === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setTopicId(t.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{t.title}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.label}>Resource Format</Text>
        <View style={styles.typeGrid}>
          {Object.entries(RESOURCE_TYPES).map(([key, meta]) => {
            const active = type === key;
            return (
              <Pressable
                key={key}
                onPress={() => setType(key)}
                style={[
                  styles.typeChip,
                  active && { borderColor: meta.color, backgroundColor: meta.bg },
                ]}
              >
                <Ionicons
                  name={meta.icon}
                  size={15}
                  color={active ? meta.color : COLORS.textMuted}
                />
                <Text style={[styles.typeChipText, active && { color: meta.color }]}>
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Title *</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g., Visual proof of Bayes theorem with squares"
          placeholderTextColor={COLORS.textMuted}
          style={styles.input}
        />

        <Text style={styles.label}>Description / Problem Statement *</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Describe the intuition, puzzle, or how to use this resource..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          style={[styles.input, styles.textArea]}
        />

        <Text style={styles.label}>Resource URL (Optional)</Text>
        <TextInput
          value={url}
          onChangeText={setUrl}
          placeholder="https://..."
          placeholderTextColor={COLORS.textMuted}
          autoCapitalize="none"
          keyboardType="url"
          style={styles.input}
        />

        <Text style={styles.label}>Diagram / Handwritten Note (Optional)</Text>
        <View style={styles.mediaButtons}>
          <Pressable onPress={captureFromCamera} style={styles.mediaBtn}>
            <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
            <Text style={styles.mediaBtnText}>Camera</Text>
          </Pressable>
          <Pressable onPress={pickFromGallery} style={styles.mediaBtn}>
            <Ionicons name="images-outline" size={18} color={COLORS.primary} />
            <Text style={styles.mediaBtnText}>Gallery</Text>
          </Pressable>
        </View>

        {permissionNote ? <Text style={styles.noteText}>{permissionNote}</Text> : null}

        {localImageUri ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: localImageUri }} style={styles.previewImg} resizeMode="cover" />
            <View style={styles.previewFooter}>
              <Text style={styles.previewMeta} numberOfLines={1}>
                localUri: {localImageUri}
              </Text>
              <Pressable onPress={() => setLocalImageUri(null)}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>Publish Contribution</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 16, paddingBottom: 36 },
  heading: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  subheading: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3, marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginTop: 12, marginBottom: 6 },
  horizontalChips: { gap: 8, paddingBottom: 4 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  typeChipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
  },
  textArea: { minHeight: 90 },
  mediaButtons: { flexDirection: 'row', gap: 10 },
  mediaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 11,
    borderRadius: 12,
  },
  mediaBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  noteText: { fontSize: 12, color: COLORS.warning, marginTop: 6 },
  previewWrap: {
    marginTop: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  previewImg: { width: '100%', height: 170 },
  previewFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    gap: 8,
  },
  previewMeta: { flex: 1, fontSize: 11, color: COLORS.textMuted },
  removeText: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  submitBtn: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});
