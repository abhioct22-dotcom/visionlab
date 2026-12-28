/**
 * Study content from Dhaara (github.com/abhioct22-dotcom/dhaara): daily case briefs and bare acts.
 * Fetched from Dhaara's public site, with GitHub's raw file host as a fallback, and kept in the
 * Cache API so the last content opened can be read again offline.
 */
import type { ReaderLang } from './types';

export const DHAARA_URL = 'https://dhaara-aca74.web.app/';
const BASES = [
  ...(import.meta.env.VITE_DHAARA_BASE ? [import.meta.env.VITE_DHAARA_BASE as string] : []),
  'https://abhioct22-dotcom.github.io/dhaara/',
  'https://raw.githubusercontent.com/abhioct22-dotcom/dhaara/main/',
];
const CACHE = 'dhaara-content-v1';

/** English and Hindi versions of a string. */
export type Pair = [string, string];

export interface BriefQuestion {
  q: Pair;
  options: Pair[];
  answer: number;
  explain: Pair;
}

export interface BriefItem {
  h: Pair;
  court: Pair;
  cite: string;
  /** Short points. */
  b: Pair[];
  /** Full article: [heading, text] sections. */
  art: [Pair, Pair][];
  why: Pair;
  law: Pair[];
  /** Mains-style question. */
  mq?: Pair;
  qs: BriefQuestion[];
}

export interface BriefDay {
  date: string;
  items: Partial<Record<string, BriefItem>>;
}

export interface Act {
  name: string;
  unit: string;
  secs: Record<string, { h: string; t: string }>;
}
export type Acts = Record<string, Act>;

export const SUBJECTS: Record<string, string> = {
  con: 'Constitution',
  crim: 'Criminal law',
  cpc: 'Civil procedure',
  civ: 'Civil and family law',
  jur: 'Jurisprudence',
  svc: 'Service law',
};

const memo = new Map<string, Promise<unknown>>();

async function getJson<T>(path: string): Promise<T> {
  const hit = memo.get(path);
  if (hit) return hit as Promise<T>;
  const p = (async () => {
    let lastErr: unknown;
    for (const base of BASES) {
      try {
        const res = await fetch(base + path, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const copy = res.clone();
        const data = (await res.json()) as T;
        void caches?.open(CACHE).then((c) => c.put(path, copy)).catch(() => undefined);
        return data;
      } catch (e) {
        lastErr = e;
      }
    }
    try {
      const c = await caches.open(CACHE);
      const r = await c.match(path);
      if (r) return (await r.json()) as T;
    } catch {
      /* no cache */
    }
    throw lastErr instanceof Error ? lastErr : new Error('Could not reach Dhaara');
  })();
  memo.set(path, p);
  p.catch(() => memo.delete(path));
  return p;
}

export async function briefDates(): Promise<string[]> {
  const d = await getJson<{ dates: string[] }>('briefs/index.json');
  return d.dates ?? [];
}

type RawQ = [string, string, Pair[], number, Pair];
interface RawItem extends Omit<BriefItem, 'qs'> {
  qs?: RawQ[];
}

export async function briefDay(date: string): Promise<BriefDay> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Bad date');
  const raw = await getJson<{ items: Record<string, RawItem> }>(`briefs/${date}.json`);
  const items: BriefDay['items'] = {};
  for (const [k, it] of Object.entries(raw.items ?? {})) {
    items[k] = {
      ...it,
      b: it.b ?? [],
      art: it.art ?? [],
      law: it.law ?? [],
      qs: (it.qs ?? [])
        .filter((q) => Array.isArray(q[2]) && typeof q[3] === 'number')
        .map((q) => ({ q: [q[0], q[1]], options: q[2], answer: q[3], explain: q[4] ?? ['', ''] })),
    };
  }
  return { date, items };
}

export function acts(): Promise<Acts> {
  return getJson<Acts>('acts.json');
}

export const pick = (p: Pair | undefined, lang: ReaderLang): string => (p ? (lang === 'hi' && p[1] ? p[1] : p[0]) : '');

/** One block of reading text. */
export interface Block {
  kind: 'title' | 'meta' | 'heading' | 'para';
  text: string;
}

export function briefBlocks(it: BriefItem, lang: ReaderLang): Block[] {
  const out: Block[] = [
    { kind: 'meta', text: pick(it.court, lang) },
    { kind: 'title', text: pick(it.h, lang) },
    { kind: 'meta', text: it.cite },
  ];
  if (it.art.length) {
    for (const [h, t] of it.art) {
      out.push({ kind: 'heading', text: pick(h, lang) });
      for (const para of pick(t, lang).split(/\n+/)) if (para.trim()) out.push({ kind: 'para', text: para.trim() });
    }
  } else {
    for (const b of it.b) out.push({ kind: 'para', text: pick(b, lang) });
  }
  if (it.why) {
    out.push({ kind: 'heading', text: lang === 'hi' ? 'यह क्यों महत्वपूर्ण है' : 'Why it matters' });
    out.push({ kind: 'para', text: pick(it.why, lang) });
  }
  if (it.law.length) {
    out.push({ kind: 'heading', text: lang === 'hi' ? 'संबंधित कानून' : 'Law involved' });
    out.push({ kind: 'para', text: it.law.map((l) => pick(l, lang)).join(' · ') });
  }
  return out.filter((b) => b.text);
}

export function actBlocks(act: Act, sec: string): Block[] {
  const s = act.secs[sec];
  if (!s) return [];
  const out: Block[] = [{ kind: 'heading', text: `${act.unit} ${sec}. ${s.h}` }];
  // Drop the repeated heading at the start of the text and editorial notes.
  const body = s.t.replace(/^\s*\d+[A-Z]*\.\s*[^—]*—/, '');
  for (const para of body.split(/\n+/)) {
    const t = para.trim();
    if (!t || /^(DATE OF ENFORCEMENT|Corresponding Law|Subs\. by|Ins\. by|Vide )/i.test(t)) continue;
    out.push({ kind: 'para', text: t });
  }
  return out;
}

/** Sections in their natural order (1, 2, 2A, 3 ...). */
export function sectionOrder(act: Act): string[] {
  return Object.keys(act.secs).sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));
}

export function wordCount(blocks: Block[]): number {
  return blocks.reduce((n, b) => n + (b.text.match(/\S+/g)?.length ?? 0), 0);
}

/** Split a paragraph into sentences for the line-by-line guide. */
export function sentences(text: string): string[] {
  const parts = text.match(/[^.!?।]+(?:[.!?।]+["'”’)]*|$)\s*/g) ?? [text];
  // Keep abbreviations like "Sec." or "v." with what follows.
  const out: string[] = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    if (prev && (/\b(?:v|vs|No|Sec|S|Art|Cl|J|JJ|Ltd|Co|Mr|Mrs|Dr|Smt|Shri|i\.e|e\.g|viz|etc)\.\s*$/.test(prev) || /\b[A-Z]\.\s*$/.test(prev)))
      out[out.length - 1] = prev + p;
    else out.push(p);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}
