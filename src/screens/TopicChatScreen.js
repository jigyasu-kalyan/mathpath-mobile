import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isFirebaseConfigured } from '../config/firebaseConfig';
import { useApp } from '../context/AppContext';
import { DOMAINS, SEED_CHAT_MESSAGES } from '../data/mathRoadmaps';
import {
  mergeUniqueById,
  sendDomainMessage,
  subscribeToDomainChat,
} from '../services/communityService';
import { setActiveChatDomain } from '../services/notificationService';
import { COLORS } from '../theme';

const STATUS_META = {
  sending: { label: 'Sending...', color: COLORS.textMuted },
  sent: { label: 'Sent', color: COLORS.primary },
  delivered: { label: 'Delivered', color: COLORS.accent },
  failed: { label: 'Failed · Tap to retry', color: COLORS.danger },
};

export default function TopicChatScreen({ route }) {
  const { domainId = 'linear-algebra' } = route.params || {};
  const { profile, chatCache, updateDomainChatCache } = useApp();

  const domain = useMemo(
    () => DOMAINS.find((d) => d.id === domainId) || DOMAINS[0],
    [domainId]
  );

  const [messages, setMessages] = useState(
    () => chatCache[domainId] || SEED_CHAT_MESSAGES[domainId] || []
  );
  const [draft, setDraft] = useState('');
  const [localImageUri, setLocalImageUri] = useState(null);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [streamError, setStreamError] = useState(null);
  const listRef = useRef(null);

  // Tell notification handler we are inside this chat room (Mobile-6)
  useEffect(() => {
    setActiveChatDomain(domainId);
    return () => setActiveChatDomain(null);
  }, [domainId]);

  // Subscribe to real-time Firestore listener when configured (Mobile-4)
  useEffect(() => {
    const unsub = subscribeToDomainChat(
      domainId,
      (remoteMessages) => {
        setStreamError(null);
        setMessages((prev) => {
          // Keep local failed/sending optimistic messages and dedupe by id
          const pendingLocal = prev.filter(
            (m) => m.status === 'sending' || m.status === 'failed'
          );
          const merged = mergeUniqueById(pendingLocal, remoteMessages).sort(
            (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
          );
          updateDomainChatCache(domainId, merged);
          return merged;
        });
      },
      (err) => {
        setStreamError(err?.message || 'Realtime connection interrupted.');
      }
    );
    return () => unsub();
  }, [domainId, updateDomainChatCache]);

  const dispatchMessage = async (msgObj) => {
    // Optimistic UI: add/mark as sending immediately
    setMessages((prev) => {
      const next = mergeUniqueById([msgObj], prev).sort(
        (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
      );
      updateDomainChatCache(domainId, next);
      return next;
    });

    try {
      const confirmed = await sendDomainMessage(domainId, msgObj, simulateFailure);
      setMessages((prev) => {
        const next = prev.map((m) => (m.id === confirmed.id ? confirmed : m));
        updateDomainChatCache(domainId, next);
        return next;
      });
    } catch {
      setMessages((prev) => {
        const next = prev.map((m) =>
          m.id === msgObj.id ? { ...m, status: 'failed' } : m
        );
        updateDomainChatCache(domainId, next);
        return next;
      });
    }
  };

  const handleSend = () => {
    const clean = draft.trim();
    if (!clean && !localImageUri) return;

    const optimistic = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      domainId,
      senderName: profile.name || 'You',
      isSelf: true,
      text: clean || 'Shared an image',
      localImageUri,
      imageUrl: localImageUri,
      createdAt: Date.now(),
      status: 'sending',
    };

    setDraft('');
    setLocalImageUri(null);
    dispatchMessage(optimistic);
  };

  const handleRetry = (failedMsg) => {
    dispatchMessage({ ...failedMsg, status: 'sending' });
  };

  const handlePickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== 'granted') return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setLocalImageUri(res.assets[0].uri);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.topStrip}>
          <View style={styles.modeWrap}>
            <View
              style={[
                styles.dot,
                { backgroundColor: isFirebaseConfigured ? COLORS.accent : COLORS.warning },
              ]}
            />
            <Text style={styles.modeText}>
              {domain.title} · {isFirebaseConfigured ? 'Live Firestore' : 'Local Optimistic Mode'}
            </Text>
          </View>
          <View style={styles.simToggle}>
            <Text style={styles.simLabel}>Sim Fail</Text>
            <Switch
              value={simulateFailure}
              onValueChange={setSimulateFailure}
              trackColor={{ false: COLORS.border, true: COLORS.dangerLight }}
              thumbColor={simulateFailure ? COLORS.danger : '#FFFFFF'}
            />
          </View>
        </View>

        {streamError ? <Text style={styles.errorBanner}>{streamError}</Text> : null}

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const mine = item.isSelf || item.senderName === profile.name;
            const statusInfo = STATUS_META[item.status] || STATUS_META.delivered;
            const img = item.imageUrl || item.localImageUri;

            return (
              <View style={[styles.msgRow, mine ? styles.msgRowMine : styles.msgRowOther]}>
                <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                  <Text style={[styles.sender, mine && { color: '#DBE4FF' }]}>
                    {item.senderName}
                  </Text>
                  {img ? <Image source={{ uri: img }} style={styles.msgImage} /> : null}
                  <Text style={[styles.msgText, mine && { color: '#FFFFFF' }]}>{item.text}</Text>

                  {mine ? (
                    <Pressable
                      disabled={item.status !== 'failed'}
                      onPress={() => handleRetry(item)}
                      style={styles.statusRow}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: item.status === 'failed' ? '#FFE3E3' : '#DBE4FF' },
                        ]}
                      >
                        {statusInfo.label}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          }}
        />

        {localImageUri ? (
          <View style={styles.attachmentBar}>
            <Image source={{ uri: localImageUri }} style={styles.thumb} />
            <Text style={styles.attachLabel}>Image attached (localUri preview)</Text>
            <Pressable onPress={() => setLocalImageUri(null)}>
              <Ionicons name="close-circle" size={20} color={COLORS.danger} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.composer}>
          <Pressable onPress={handlePickImage} style={styles.attachBtn}>
            <Ionicons name="image-outline" size={22} color={COLORS.primary} />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={`Ask or share in ${domain.shortTitle}...`}
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
            multiline
          />
          <Pressable onPress={handleSend} style={styles.sendBtn}>
            <Ionicons name="send" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  topStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modeWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  modeText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  simToggle: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  simLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  errorBanner: {
    backgroundColor: COLORS.dangerLight,
    color: COLORS.danger,
    fontSize: 12,
    padding: 8,
    textAlign: 'center',
  },
  listContent: { padding: 14, gap: 10 },
  msgRow: { flexDirection: 'row' },
  msgRowMine: { justifyContent: 'flex-end' },
  msgRowOther: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '82%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bubbleMine: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  bubbleOther: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sender: { fontSize: 11, fontWeight: '700', color: COLORS.primary, marginBottom: 3 },
  msgImage: { width: 190, height: 120, borderRadius: 10, marginBottom: 6 },
  msgText: { fontSize: 14, lineHeight: 19, color: COLORS.text },
  statusRow: { marginTop: 4, alignSelf: 'flex-end' },
  statusText: { fontSize: 10, fontWeight: '700' },
  attachmentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  thumb: { width: 38, height: 38, borderRadius: 8 },
  attachLabel: { flex: 1, fontSize: 12, color: COLORS.textSecondary },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  attachBtn: { padding: 8 },
  input: {
    flex: 1,
    maxHeight: 96,
    backgroundColor: COLORS.bg,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.text,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
