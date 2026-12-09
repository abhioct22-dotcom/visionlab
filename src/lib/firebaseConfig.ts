/**
 * Firebase web app config (public identifiers, not secrets).
 * Paste the values from Firebase console → Project settings → Your apps → Web app.
 * While apiKey is empty, cloud sync is hidden and the app works fully offline/local.
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyC5VvHZwHzoHMGfowPwMgDHe0uEATN0w4o',
  authDomain: 'visionlab-a6474.firebaseapp.com',
  projectId: 'visionlab-a6474',
  storageBucket: 'visionlab-a6474.firebasestorage.app',
  messagingSenderId: '331186812925',
  appId: '1:331186812925:web:8aa933627e1b0512efcb94',
};

export const SYNC_AVAILABLE = FIREBASE_CONFIG.apiKey.length > 0;
