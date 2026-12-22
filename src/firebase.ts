import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  linkWithPopup,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  Firestore,
  doc,
  getDocFromServer,
  enableNetwork,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

let pendingAuthPromise: Promise<User | null> | null = null;

export function ensureAuth(): Promise<User | null> {
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser);
  }
  if (pendingAuthPromise) {
    return pendingAuthPromise;
  }

  pendingAuthPromise = (async () => {
    try {
      if (typeof auth.authStateReady === 'function') {
        await auth.authStateReady();
      }
      if (auth.currentUser) {
        return auth.currentUser;
      }
      const credential = await signInAnonymously(auth);
      return credential.user;
    } catch (error) {
      console.error('Firebase anonymous auth failed:', error);
      return null;
    } finally {
      pendingAuthPromise = null;
    }
  })();

  return pendingAuthPromise;
}

const databaseId = (firebaseConfig as any).firestoreDatabaseId || '(default)';

let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(
    app,
    {
      experimentalAutoDetectLongPolling: true,
      ignoreUndefinedProperties: true,
    },
    databaseId
  );
} catch {
  firestoreInstance = getFirestore(app, databaseId);
}
export const db = firestoreInstance;

export const googleProvider = new GoogleAuthProvider();

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }

  // Wait briefly for auth state / network handshake before testing Firestore server reachability
  await ensureAuth().catch(() => null);

  const delays = [0, 1500, 3000];
  for (let i = 0; i < delays.length; i++) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return;
    }
    if (delays[i] > 0) {
      await enableNetwork(db).catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, delays[i]));
    }
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error || '');
      const isOfflineErr =
        msg.includes('the client is offline') || msg.includes('unavailable');
      if (!isOfflineErr) {
        return;
      }
      if (i === delays.length - 1 && (typeof navigator === 'undefined' || navigator.onLine)) {
        console.error('Please check your Firebase configuration.');
      }
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
  window.addEventListener('online', () => {
    enableNetwork(db)
      .then(() => testConnection())
      .catch(() => {});
  });
}

export function isGoogleAuthUser(user: User | null | undefined = auth.currentUser): boolean {
  if (!user || user.isAnonymous) return false;
  return user.providerData.some((p) => p.providerId === 'google.com');
}

export async function signInWithGoogleUpgrade(): Promise<User> {
  const current = auth.currentUser;
  if (current && current.isAnonymous) {
    try {
      const linked = await linkWithPopup(current, googleProvider);
      return linked.user;
    } catch (err: any) {
      const code = err?.code || '';
      if (
        code === 'auth/credential-already-in-use' ||
        code === 'auth/email-already-in-use' ||
        code === 'auth/provider-already-linked'
      ) {
        const signed = await signInWithPopup(auth, googleProvider);
        return signed.user;
      }
      throw err;
    }
  }
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export { signInWithPopup, linkWithPopup, signOut, onAuthStateChanged };
export default app;
