import type { AppData, Settings } from './types';
import { MODULE_IDS } from './types';

const KEY = 'visionlab.data.v1';

export const DEFAULT_SETTINGS: Settings = {
  sessionMinutes: 10,
  checkInMinutes: 5,
  sound: true,
  blockTrials: 15,
  mixedModules: [...MODULE_IDS],
  reduceMotion: false,
  theme: 'light',
};

export function emptyData(): AppData {
  return {
    schemaVersion: 1,
    consentAcceptedAt: null,
    settings: { ...DEFAULT_SETTINGS },
    levels: {},
    protocolLevels: {},
    protocols: {},
    protocolHistory: [],
    sessions: [],
    symptoms: [],
    clinical: [],
    restDay: null,
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyData();
    return normalise(JSON.parse(raw));
  } catch {
    return emptyData();
  }
}

export function normalise(input: unknown): AppData {
  const base = emptyData();
  if (!input || typeof input !== 'object') return base;
  const d = input as Partial<AppData>;
  return {
    schemaVersion: 1,
    consentAcceptedAt: typeof d.consentAcceptedAt === 'string' ? d.consentAcceptedAt : null,
    settings: { ...base.settings, ...(d.settings ?? {}) },
    levels: { ...(d.levels ?? {}) },
    protocolLevels: { ...(d.protocolLevels ?? {}) },
    protocols: d.protocols && typeof d.protocols === 'object' ? d.protocols : {},
    protocolHistory: Array.isArray(d.protocolHistory) ? d.protocolHistory : [],
    sessions: Array.isArray(d.sessions) ? d.sessions : [],
    symptoms: Array.isArray(d.symptoms) ? d.symptoms : [],
    clinical: Array.isArray(d.clinical) ? d.clinical : [],
    restDay: typeof d.restDay === 'string' ? d.restDay : null,
    updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
  };
}

export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Ask the browser not to evict our data under storage pressure (best effort). */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* ignore */
  }
  return false;
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
