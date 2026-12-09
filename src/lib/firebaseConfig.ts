/**
 * Firebase web app config (public identifiers, not secrets).
 * Paste the values from Firebase console → Project settings → Your apps → Web app.
 * While apiKey is empty, cloud sync is hidden and the app works fully offline/local.
 */
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const SYNC_AVAILABLE = FIREBASE_CONFIG.apiKey.length > 0;
