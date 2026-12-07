import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const requiredFirebaseValues = [
  config.apiKey,
  config.authDomain,
  config.projectId,
  config.appId,
];
const hasFirebaseConfiguration = requiredFirebaseValues.some(Boolean);
export const firebaseConfigurationError =
  hasFirebaseConfiguration && requiredFirebaseValues.some((value) => !value);
export const firebaseConfigured =
  !firebaseConfigurationError && requiredFirebaseValues.every(Boolean);
export const demoModeEnabled =
  import.meta.env.DEV &&
  import.meta.env.VITE_DEMO_MODE !== 'false' &&
  !firebaseConfigurationError;

const firebaseApp = firebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(config)
  : null;

export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;
export const firestore = firebaseApp ? getFirestore(firebaseApp) : null;
