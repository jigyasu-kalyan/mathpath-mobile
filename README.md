# MathPath — Community-Driven Personalized Mathematics Learning Roadmap (Mobile)

Built with **React Native (Expo SDK 58)**, **React Navigation**, **AsyncStorage**, **Expo Image Picker**, **Expo Notifications**, and **Firebase (Auth, Firestore, Storage, FCM)** for Problem Statement #354.

## Features Implemented
- **Personalized Roadmap Generator**: Tailors topic paths across Linear Algebra, Probability, Statistics, Calculus, Number Theory, and Discrete Mathematics based on user interests, knowledge level, and learning goal.
- **Connected Topic Nodes**: Visual node-by-node path with prerequisites, cross-domain connections, completion tracking, and multi-format resources (Video Lectures, Articles, Interactive Games, Visual Simulations, Thought Problems, Practical Applications).
- **Offline-First Local Persistence**: Persists learner preferences, progress, bookmarks, and cached community data via `AsyncStorage` (`JSON.stringify` / `JSON.parse`).
- **Community Contributions & Media**: Modal contribution form supporting Camera & Gallery image selection (`expo-image-picker`), runtime permission handling (`granted` / `denied` / `cancelled`), `localUri` preview, and Firebase Storage upload (`remoteUrl`).
- **Real-Time Domain Study Chat**: Optimistic UI with explicit message lifecycle (`Sending` → `Sent` → `Delivered` / `Failed`), retry for failed messages, ID deduplication, and live Firestore `onSnapshot` sync when Firebase is configured.
- **Notifications & App Lifecycle**: `AppState` foreground/background sync, local deep-link study reminders (`expo-notifications`), Android notification channel, and push token registration.

## Quick Start
```bash
npm install
npx expo start
```

## Optional Firebase Setup
1. Create a Firebase project at https://console.firebase.google.com and enable **Anonymous Auth**, **Cloud Firestore**, and **Storage**.
2. Copy `.env.example` to `.env` and fill in your `EXPO_PUBLIC_FIREBASE_*` keys.
3. Restart Expo with `npx expo start -c`. Without `.env`, the app automatically runs in local/offline demo mode with seeded roadmaps.

## Build Android APK via Expo EAS (Optimized < 50 MB)
Configured with `expo-build-properties` (`arm64-v8a` single ABI, R8 minification, resource shrinking, legacy native lib compression, and Hermes bundle compression) plus direct `Ionicons` imports to keep the `.apk` well under 50 MB:
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
