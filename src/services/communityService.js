import {
  collection,
  doc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  db,
  ensureFirebaseSession,
  isFirebaseConfigured,
  storage,
} from '../config/firebaseConfig';
import { SEED_CHAT_MESSAGES, SEED_RESOURCES } from '../data/mathRoadmaps';

/**
 * Deduplicates items by `id` and sorts chronologically or by upvotes.
 */
export function mergeUniqueById(primary = [], secondary = []) {
  const map = new Map();
  for (const item of secondary) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of primary) {
    if (item?.id) map.set(item.id, item);
  }
  return Array.from(map.values());
}

/**
 * Uploads a local image URI to Firebase Storage and returns { localUri, remoteUrl, synced }.
 * Falls back cleanly to local-only preview when Firebase Storage is not configured.
 */
export async function uploadMediaAttachment(localUri, folder = 'contributions') {
  if (!localUri) {
    return { localUri: null, remoteUrl: null, synced: true };
  }
  if (!isFirebaseConfigured || !storage) {
    return { localUri, remoteUrl: null, synced: false };
  }

  try {
    await ensureFirebaseSession();
    const response = await fetch(localUri);
    const blob = await response.blob();
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const storageRef = ref(storage, fileName);
    await uploadBytes(storageRef, blob);
    const remoteUrl = await getDownloadURL(storageRef);
    return { localUri, remoteUrl, synced: true };
  } catch (err) {
    console.warn('Media upload failed, retaining localUri:', err?.message);
    return { localUri, remoteUrl: null, synced: false };
  }
}

export async function fetchCommunityResources(cachedResources = []) {
  const baseSeed = mergeUniqueById(cachedResources || [], SEED_RESOURCES);
  if (!isFirebaseConfigured || !db) {
    return {
      resources: baseSeed,
      source: 'local-cache',
    };
  }

  await ensureFirebaseSession();
  const q = query(collection(db, 'resources'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  const remoteList = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  return {
    resources: mergeUniqueById(remoteList, baseSeed),
    source: 'firebase',
  };
}

export async function publishCommunityResource(resource) {
  const media = await uploadMediaAttachment(resource.localImageUri, 'resources');
  const payload = {
    ...resource,
    imageUrl: media.remoteUrl || resource.localImageUri || null,
    localImageUri: resource.localImageUri || null,
    remoteImageUrl: media.remoteUrl || null,
    synced: isFirebaseConfigured && Boolean(db),
    createdAt: resource.createdAt || Date.now(),
    upvotes: resource.upvotes || 1,
  };

  if (!isFirebaseConfigured || !db) {
    return payload;
  }

  try {
    await ensureFirebaseSession();
    await setDoc(doc(db, 'resources', payload.id), payload);
    return { ...payload, synced: true };
  } catch (err) {
    console.warn('Firestore publish failed, kept locally:', err?.message);
    return { ...payload, synced: false };
  }
}

export async function incrementResourceUpvote(resourceId) {
  if (!isFirebaseConfigured || !db) return false;
  try {
    await ensureFirebaseSession();
    await updateDoc(doc(db, 'resources', resourceId), {
      upvotes: increment(1),
    });
    return true;
  } catch {
    return false;
  }
}

export function subscribeToDomainChat(domainId, onMessages, onError) {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const messagesRef = collection(db, 'domainChats', domainId, 'messages');
  const q = query(messagesRef, orderBy('createdAt', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const remote = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        status: 'delivered',
      }));
      const seeded = SEED_CHAT_MESSAGES[domainId] || [];
      const merged = mergeUniqueById(remote, seeded).sort(
        (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
      );
      onMessages(merged);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function sendDomainMessage(domainId, message, simulateFailure = false) {
  if (simulateFailure) {
    await new Promise((r) => setTimeout(r, 450));
    throw new Error('Simulated network drop while sending message');
  }

  const media = await uploadMediaAttachment(message.localImageUri, `chat/${domainId}`);
  const finalMsg = {
    ...message,
    domainId,
    imageUrl: media.remoteUrl || message.localImageUri || null,
    remoteImageUrl: media.remoteUrl || null,
    status: 'sent',
  };

  if (!isFirebaseConfigured || !db) {
    await new Promise((r) => setTimeout(r, 350));
    return { ...finalMsg, status: 'delivered', mode: 'local' };
  }

  await ensureFirebaseSession();
  await setDoc(doc(db, 'domainChats', domainId, 'messages', finalMsg.id), {
    ...finalMsg,
    status: 'delivered',
  });
  return { ...finalMsg, status: 'delivered', mode: 'firebase' };
}
