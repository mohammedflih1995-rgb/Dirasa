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
      experimentalForceLongPolling: true,
      ignoreUndefinedProperties: true,
    },
    databaseId
  );
} catch {
  firestoreInstance = getFirestore(app, databaseId);
}
export const db = firestoreInstance;

export const googleProvider = new GoogleAuthProvider();

let pendingConnectionTest: Promise<void> | null = null;

async function isFirestoreEndpointReachable(): Promise<'reachable' | 'missing' | 'unreachable'> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${databaseId}/documents/test/connection`,
      { method: 'GET', signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.status === 200 || res.status === 401 || res.status === 403) {
      return 'reachable';
    }
    if (res.status === 404) {
      return 'missing';
    }
    return 'unreachable';
  } catch {
    return 'unreachable';
  }
}

function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return Promise.resolve();
  }
  if (pendingConnectionTest) {
    return pendingConnectionTest;
  }

  pendingConnectionTest = (async () => {
    try {
      await ensureAuth().catch(() => null);

      const delays = [0, 2000, 4000, 6000];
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
        } catch (error: any) {
          const code = String(error?.code || '');
          const msg = error instanceof Error ? error.message : String(error || '');
          const isOfflineErr =
            code === 'unavailable' ||
            msg.includes('the client is offline') ||
            msg.includes('unavailable');
          if (!isOfflineErr) {
            // Reached the Firestore backend (e.g. permission-denied or not-found)
            return;
          }
          if (i === delays.length - 1 && (typeof navigator === 'undefined' || navigator.onLine)) {
            const probe = await isFirestoreEndpointReachable();
            if (probe === 'missing') {
              console.error('Please check your Firebase configuration.');
            } else if (probe === 'reachable') {
              console.warn('Firestore SDK transport delayed; retrying network handshake.');
              await enableNetwork(db).catch(() => {});
            } else {
              console.warn('Firestore temporarily unreachable from current network:', msg);
            }
          }
        }
      }
    } finally {
      pendingConnectionTest = null;
    }
  })();

  return pendingConnectionTest;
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
