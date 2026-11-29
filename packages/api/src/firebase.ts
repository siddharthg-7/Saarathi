import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  AppCheck,
} from 'firebase/app-check';
import { getAI, GoogleAIBackend, AI } from 'firebase/ai';
import { env } from './config/env';

// Static environment variable resolution for Vite and React Native / Expo bundlers
const getFirebaseApiKey = (): string => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_FIREBASE_API_KEY) {
      return (import.meta as any).env.VITE_FIREBASE_API_KEY;
    }
  } catch {}
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.VITE_FIREBASE_API_KEY) return process.env.VITE_FIREBASE_API_KEY;
    if (process.env.EXPO_PUBLIC_FIREBASE_API_KEY) return process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  }
  return 'AIzaSyB4tj4lMaEa-cW_8d9Tdodz4iy5JSOlHQA';
};

const getFirebaseAuthDomain = (): string => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_FIREBASE_AUTH_DOMAIN) {
      return (import.meta as any).env.VITE_FIREBASE_AUTH_DOMAIN;
    }
  } catch {}
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.VITE_FIREBASE_AUTH_DOMAIN) return process.env.VITE_FIREBASE_AUTH_DOMAIN;
    if (process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN) return process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
  }
  return 'saarathi-331b4.firebaseapp.com';
};

const getFirebaseProjectId = (): string => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_FIREBASE_PROJECT_ID) {
      return (import.meta as any).env.VITE_FIREBASE_PROJECT_ID;
    }
  } catch {}
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.VITE_FIREBASE_PROJECT_ID) return process.env.VITE_FIREBASE_PROJECT_ID;
    if (process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID) return process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
  }
  return 'saarathi-331b4';
};

const getFirebaseStorageBucket = (): string => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_FIREBASE_STORAGE_BUCKET) {
      return (import.meta as any).env.VITE_FIREBASE_STORAGE_BUCKET;
    }
  } catch {}
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.VITE_FIREBASE_STORAGE_BUCKET) return process.env.VITE_FIREBASE_STORAGE_BUCKET;
    if (process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET) return process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET;
  }
  return 'saarathi-331b4.firebasestorage.app';
};

const getFirebaseMessagingSenderId = (): string => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_FIREBASE_MESSAGING_SENDER_ID) {
      return (import.meta as any).env.VITE_FIREBASE_MESSAGING_SENDER_ID;
    }
  } catch {}
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.VITE_FIREBASE_MESSAGING_SENDER_ID) return process.env.VITE_FIREBASE_MESSAGING_SENDER_ID;
    if (process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID) return process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  }
  return '404569610018';
};

const getFirebaseAppId = (): string => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_FIREBASE_APP_ID) {
      return (import.meta as any).env.VITE_FIREBASE_APP_ID;
    }
  } catch {}
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.VITE_FIREBASE_APP_ID) return process.env.VITE_FIREBASE_APP_ID;
    if (process.env.EXPO_PUBLIC_FIREBASE_APP_ID) return process.env.EXPO_PUBLIC_FIREBASE_APP_ID;
  }
  return '1:404569610018:web:2f7d67bbb516202dd9b77b';
};

const firebaseConfig = {
  apiKey: getFirebaseApiKey(),
  authDomain: getFirebaseAuthDomain(),
  projectId: getFirebaseProjectId(),
  storageBucket: getFirebaseStorageBucket(),
  messagingSenderId: getFirebaseMessagingSenderId(),
  appId: getFirebaseAppId(),
  measurementId: 'G-YTY130STLF',
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);

let db: Firestore;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  db = getFirestore(app);
}

const storage = getStorage(app);

export interface AppCheckStatus {
  initialized: boolean;
  mode: 'recaptcha-enterprise' | 'recaptcha-v3' | 'debug' | 'unconfigured';
  error?: string;
}

let appCheck: AppCheck | null = null;
const appCheckStatus: AppCheckStatus = {
  initialized: false,
  mode: 'unconfigured',
};

// Initialize Firebase App Check before Firebase AI Logic requests (browser only)
const isTestEnv =
  typeof process !== 'undefined' &&
  (process.env?.NODE_ENV === 'test' || process.env?.VITEST === 'true');

const isProdEnv = (() => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.PROD) return true;
  } catch {}
  return typeof process !== 'undefined' && process.env?.NODE_ENV === 'production';
})();

if (typeof window !== 'undefined' && !isTestEnv) {
  try {
    // Only enable App Check debug token in non-production builds before initializeAppCheck
    if (!isProdEnv && env.firebaseAppCheckDebugToken) {
      (self as unknown as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN =
        env.firebaseAppCheckDebugToken === 'true' ? true : env.firebaseAppCheckDebugToken;
    }

    if (env.firebaseAppCheckSiteKey) {
      const provider =
        env.firebaseAppCheckProvider === 'v3'
          ? new ReCaptchaV3Provider(env.firebaseAppCheckSiteKey)
          : new ReCaptchaEnterpriseProvider(env.firebaseAppCheckSiteKey);

      appCheck = initializeAppCheck(app, {
        provider,
        isTokenAutoRefreshEnabled: true,
      });
      appCheckStatus.initialized = true;
      appCheckStatus.mode =
        !isProdEnv && env.firebaseAppCheckDebugToken
          ? 'debug'
          : env.firebaseAppCheckProvider === 'v3'
          ? 'recaptcha-v3'
          : 'recaptcha-enterprise';
    } else if (!isProdEnv && env.firebaseAppCheckDebugToken) {
      // Debug token configured without a site key; site key is still required to initialize App Check
      appCheckStatus.mode = 'debug';
      appCheckStatus.error = 'VITE_FIREBASE_APPCHECK_SITE_KEY is missing.';
    }
  } catch (err) {
    appCheckStatus.error = err instanceof Error ? err.message : 'App Check initialization failed';
    console.warn('[Firebase] App Check initialization warning:', appCheckStatus.error);
  }
}

// Initialize Firebase AI Logic (Gemini Developer API backend with hybrid support)
let ai: AI | null = null;
try {
  ai = getAI(app, { backend: new GoogleAIBackend() });
} catch (err) {
  console.warn('[Firebase] AI Logic initialization warning:', err);
}

export { app, auth, db, storage, appCheck, appCheckStatus, ai };
