// The week a coach typed stays on the device until it is saved (P280 R2-1), also after the app is closed. It is tagged with the coach,
// so it is never shown to the next person, and a sign-out removes it.
import { Platform } from 'react-native';
import { deviceStorage } from '../../deviceStorage';
import { DAYS, type Sitting } from './week';

const KEY = 'pp.v6.week.v1';
// On the web the device storage used elsewhere lasts only as long as the tab; this has to outlast it.
const store = Platform.OS === 'web' ? {
  getItem: async (k: string) => globalThis.localStorage.getItem(k),
  setItem: async (k: string, v: string) => { globalThis.localStorage.setItem(k, v); },
  removeItem: async (k: string) => { globalThis.localStorage.removeItem(k); },
} : deviceStorage;
const sitting = (s: unknown): s is Sitting => { const x = s as Sitting; return !!x && (DAYS as readonly string[]).includes(x.day) && /^\d\d:\d\d$/.test(x.start) && /^\d\d:\d\d$/.test(x.end) && typeof x.name === 'string'; };

export async function forgetKeptWeek(): Promise<void> { try { await store.removeItem(KEY); } catch { /* a blocked store keeps nothing */ } }
export async function keepWeek(user: string, week: readonly Sitting[]): Promise<void> {
  if (!user || !week.length) return forgetKeptWeek();
  try { await store.setItem(KEY, JSON.stringify({ user, week })); } catch { /* full or blocked: the week is still in memory */ }
}
export async function keptWeek(user: string): Promise<Sitting[]> {
  try {
    const kept = JSON.parse((await store.getItem(KEY)) ?? 'null') as { user?: string; week?: unknown[] } | null;
    return kept?.user === user && Array.isArray(kept.week) ? kept.week.filter(sitting) : [];
  } catch { return []; }
}
