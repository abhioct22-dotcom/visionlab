import { FIREBASE_CONFIG } from './firebaseConfig';
import { normalise } from './storage';
import type { AppData } from './types';

/**
 * Optional cloud backup with Google sign-in. Firebase is loaded lazily, only when sync is configured, so the
 * app stays small and fully usable offline. Data lives in Firestore at users/{uid}/backup/main, readable and
 * writable only by that signed-in user (see firestore.rules).
 */
type Fb = {
  auth: import('firebase/auth').Auth;
  db: import('firebase/firestore').Firestore;
  authMod: typeof import('firebase/auth');
  fsMod: typeof import('firebase/firestore');
};
let fb: Promise<Fb> | null = null;

function load(): Promise<Fb> {
  fb ??= (async () => {
    const [{ initializeApp }, authMod, fsMod] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
    const app = initializeApp(FIREBASE_CONFIG);
    const auth = authMod.getAuth(app);
    await authMod.setPersistence(auth, authMod.browserLocalPersistence);
    const db = fsMod.initializeFirestore(app, { localCache: fsMod.persistentLocalCache() });
    return { auth, db, authMod, fsMod };
  })();
  return fb;
}

export interface SyncUser {
  uid: string;
  name: string | null;
  email: string | null;
}

export async function watchUser(cb: (u: SyncUser | null) => void): Promise<() => void> {
  const { auth, authMod } = await load();
  // Completes a redirect sign-in if one was started.
  authMod.getRedirectResult(auth).catch(() => undefined);
  return authMod.onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, name: u.displayName, email: u.email } : null));
}

export async function signIn(): Promise<void> {
  const { auth, authMod } = await load();
  const provider = new authMod.GoogleAuthProvider();
  try {
    await authMod.signInWithPopup(auth, provider);
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    if (code.includes('popup-blocked') || code.includes('operation-not-supported') || code.includes('web-storage-unsupported')) {
      await authMod.signInWithRedirect(auth, provider);
    } else if (!code.includes('popup-closed') && !code.includes('cancelled-popup')) {
      throw e;
    }
  }
}

export async function signOut(): Promise<void> {
  const { auth, authMod } = await load();
  await authMod.signOut(auth);
}

export async function pull(uid: string): Promise<AppData | null> {
  const { db, fsMod } = await load();
  const snap = await fsMod.getDoc(fsMod.doc(db, 'users', uid, 'backup', 'main'));
  if (!snap.exists()) return null;
  const raw = snap.data() as { json?: string };
  return raw.json ? normalise(JSON.parse(raw.json)) : null;
}

export async function push(uid: string, data: AppData): Promise<void> {
  const { db, fsMod } = await load();
  // Stored as one JSON string: one small document per user, well under Firestore's 1 MiB limit.
  await fsMod.setDoc(fsMod.doc(db, 'users', uid, 'backup', 'main'), {
    json: JSON.stringify(data),
    updatedAt: data.updatedAt ?? new Date().toISOString(),
    schemaVersion: data.schemaVersion,
  });
}

function unionBy<T>(a: T[], b: T[], key: (x: T) => string): T[] {
  const m = new Map<string, T>();
  for (const x of a) m.set(key(x), x);
  for (const x of b) if (!m.has(key(x))) m.set(key(x), x);
  return [...m.values()];
}

/** Merges two copies: history lists are combined by id; settings, levels and protocols come from the newer copy. */
export function merge(local: AppData, remote: AppData): AppData {
  const newer = (remote.updatedAt ?? '') > (local.updatedAt ?? '') ? remote : local;
  const clinicalNewest = (x: AppData) => new Map(x.clinical.map((c) => [c.id, c]));
  const clinical = unionBy(newer.clinical, [...clinicalNewest(local).values(), ...clinicalNewest(remote).values()], (c) => c.id);
  return {
    ...newer,
    consentAcceptedAt: local.consentAcceptedAt ?? remote.consentAcceptedAt,
    sessions: unionBy(local.sessions, remote.sessions, (s) => s.id).sort((a, b) => a.startedAt.localeCompare(b.startedAt)),
    symptoms: unionBy(local.symptoms, remote.symptoms, (s) => s.id).sort((a, b) => a.at.localeCompare(b.at)),
    clinical,
    protocolHistory: unionBy(local.protocolHistory, remote.protocolHistory, (h) => `${h.mode}|${h.at}|${h.action}`).sort((a, b) => a.at.localeCompare(b.at)),
    restDay: [local.restDay, remote.restDay].filter(Boolean).sort().pop() ?? null,
    updatedAt: new Date().toISOString(),
  };
}
