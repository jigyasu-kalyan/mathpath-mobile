import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import CommunityScreen from './src/screens/CommunityScreen';
import ContributeModalScreen from './src/screens/ContributeModalScreen';
import ExploreScreen from './src/screens/ExploreScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import RoadmapScreen from './src/screens/RoadmapScreen';
import TopicChatScreen from './src/screens/TopicChatScreen';
import TopicDetailScreen from './src/screens/TopicDetailScreen';
import { COLORS } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
export const navigationRef = createNavigationContainerRef();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          paddingTop: 4,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            RoadmapTab: focused ? 'map' : 'map-outline',
            ExploreTab: focused ? 'compass' : 'compass-outline',
            CommunityTab: focused ? 'people' : 'people-outline',
            ProfileTab: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="RoadmapTab" component={RoadmapScreen} options={{ title: 'Roadmap' }} />
      <Tab.Screen name="ExploreTab" component={ExploreScreen} options={{ title: 'Explore' }} />
      <Tab.Screen name="CommunityTab" component={CommunityScreen} options={{ title: 'Community' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { isHydrating, profile } = useApp();

  // Deep-link to TopicDetail or TopicChat when user taps a notification (Mobile-6)
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data || {};
      if (!navigationRef.isReady()) return;
      if (data.screen === 'TopicDetail' && data.topicId) {
        navigationRef.navigate('TopicDetail', { topicId: data.topicId });
      } else if (data.screen === 'TopicChat' && data.domainId) {
        navigationRef.navigate('TopicChat', { domainId: data.domainId });
      }
    });
    return () => sub.remove();
  }, []);

  if (isHydrating) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.splashText}>Loading your math roadmap...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName={profile.hasOnboarded ? 'MainTabs' : 'Onboarding'}
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: COLORS.bg },
        }}
      >
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="TopicDetail"
          component={TopicDetailScreen}
          options={{ title: 'Topic Roadmap' }}
        />
        <Stack.Screen
          name="TopicChat"
          component={TopicChatScreen}
          options={{ title: 'Study Room Chat' }}
        />
        <Stack.Screen
          name="ContributeModal"
          component={ContributeModalScreen}
          options={{
            title: 'Share Resource',
            presentation: 'modal',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg,
    gap: 10,
  },
  splashText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '600' },
});
