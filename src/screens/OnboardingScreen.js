import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { DOMAINS } from '../data/mathRoadmaps';
import { COLORS, GOALS, LEVELS } from '../theme';

export default function OnboardingScreen({ navigation, route }) {
  const { profile, updateProfile } = useApp();
  const isEditing = route?.params?.isEditing || false;

  const [name, setName] = useState(profile.name || '');
  const [selectedDomains, setSelectedDomains] = useState(
    profile.selectedDomains?.length ? profile.selectedDomains : ['linear-algebra', 'probability']
  );
  const [level, setLevel] = useState(profile.level || 'beginner');
  const [goal, setGoal] = useState(profile.goal || 'intuition');

  const toggleDomain = (id) => {
    setSelectedDomains((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (selectedDomains.length === 0) {
      Alert.alert('Choose at least one area', 'Pick one or more mathematics domains to build your roadmap.');
      return;
    }

    await updateProfile({
      name: name.trim() || 'Math Explorer',
      selectedDomains,
      level,
      goal,
      hasOnboarded: true,
    });

    if (isEditing && navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('MainTabs');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={styles.logoBadge}>
              <Ionicons name="compass" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.title}>
              {isEditing ? 'Customize Your Math Roadmap' : 'Build Your Personalized Math Journey'}
            </Text>
            <Text style={styles.subtitle}>
              Pick the topics that excite you, your starting comfort level, and how you learn best.
            </Text>
          </View>

          <Text style={styles.sectionLabel}>Your Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g., Jigyasu"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />

          <Text style={styles.sectionLabel}>1. Areas of Interest ({selectedDomains.length} selected)</Text>
          <View style={styles.grid}>
            {DOMAINS.map((domain) => {
              const active = selectedDomains.includes(domain.id);
              return (
                <Pressable
                  key={domain.id}
                  onPress={() => toggleDomain(domain.id)}
                  style={[
                    styles.domainCard,
                    active && { borderColor: domain.color, backgroundColor: domain.bg },
                  ]}
                >
                  <View style={styles.domainHeader}>
                    <Ionicons
                      name={domain.icon}
                      size={18}
                      color={active ? domain.color : COLORS.textMuted}
                    />
                    {active ? (
                      <Ionicons name="checkmark-circle" size={18} color={domain.color} />
                    ) : null}
                  </View>
                  <Text style={[styles.domainTitle, active && { color: domain.color }]}>
                    {domain.title}
                  </Text>
                  <Text style={styles.domainTagline} numberOfLines={2}>
                    {domain.tagline}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>2. Current Knowledge Level</Text>
          <View style={styles.stackList}>
            {LEVELS.map((item) => {
              const active = level === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setLevel(item.id)}
                  style={[styles.optionRow, active && styles.optionRowActive]}
                >
                  <View style={styles.optionTextWrap}>
                    <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>
                      {item.label}
                    </Text>
                    <Text style={styles.optionSub}>{item.subtitle}</Text>
                  </View>
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={active ? COLORS.primary : COLORS.textMuted}
                  />
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>3. Learning Goal</Text>
          <View style={styles.stackList}>
            {GOALS.map((item) => {
              const active = goal === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setGoal(item.id)}
                  style={[styles.optionRow, active && styles.optionRowActive]}
                >
                  <View style={styles.optionTextWrap}>
                    <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>
                      {item.label}
                    </Text>
                    <Text style={styles.optionSub}>{item.subtitle}</Text>
                  </View>
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={active ? COLORS.primary : COLORS.textMuted}
                  />
                </Pressable>
              );
            })}
          </View>

          <Pressable onPress={handleSave} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>
              {isEditing ? 'Update Roadmap' : 'Generate My Roadmap'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  container: { padding: 18, paddingBottom: 36 },
  hero: { marginBottom: 18 },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  subtitle: { fontSize: 14, lineHeight: 20, color: COLORS.textSecondary },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 14,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  domainCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  domainHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  domainTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  domainTagline: { fontSize: 11, lineHeight: 16, color: COLORS.textSecondary },
  stackList: { gap: 8 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  optionRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  optionTextWrap: { flex: 1, marginRight: 10 },
  optionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  optionTitleActive: { color: COLORS.primaryDark },
  optionSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  primaryBtn: {
    marginTop: 24,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
