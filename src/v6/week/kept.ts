// The week a coach typed stays on the device until it is saved (P280 R2-1). It is kept exactly where the sign-in is kept (the tab on the
// production website, the device elsewhere), because class names can hold children's names: it never outlives the sign-in (P267). It is
// tagged with the coach, so it is never shown to the next person.
import { Platform } from 'react-native';
import { appConfig } from '../../config';
import { webSessionScope } from '../../auth/sessionPolicy';
import { deviceStorage } from '../../deviceStorage';
import { DAYS } from './days';
import type { Sitting } from './week';

const KEY = 'pp.v6.week.v1';
// The same area the sign-in uses (src/auth/client.ts).
const area = () => webSessionScope(appConfig.environment, process.env.EXPO_PUBLIC_WEB_PERSIST_SESSION) === 'persistent' ? globalThis.localStorage : globalThis.sessionStorage;
const store = Platform.OS === 'web' ? {
  getItem: async (k: string) => area().getItem(k),
  setItem: async (k: string, v: string) => { area().setItem(k, v); },
  removeItem: async (k: string) => { area().removeItem(k); },
} : deviceStorage;
const sitting = (s: unknown): s is Sitting => { const x = s as Sitting; return !!x && (DAYS as readonly string[]).includes(x.day) && /^\d\d:\d\d$/.test(x.start) && /^\d\d:\d\d$/.test(x.end) && typeof x.name === 'string'; };

export async function forgetKeptWeek(): Promise<void> { try { await store.removeItem(KEY); } catch { /* a blocked store keeps nothing */ } }
/** `making`: sittings a save had begun with when this was kept, so not known to be there or not. */
export async function keepWeek(user: string, week: readonly Sitting[], making: readonly Sitting[] = [], /** The coach said "later" after it could not be saved: the app opens on Today, and it waits under Classes (QA-DEF-14990). */ aside = false): Promise<void> {
  if (!user || !(week.length + making.length)) return forgetKeptWeek();
  try { await store.setItem(KEY, JSON.stringify({ user, week, ...(making.length ? { making } : {}), ...(aside ? { aside } : {}) })); } catch { /* full or blocked: the week is still in memory */ }
}
type Kept = { user?: string; week?: unknown[]; making?: unknown[]; aside?: unknown };
async function all(user: string): Promise<Kept | null> { try { const kept = JSON.parse((await store.getItem(KEY)) ?? 'null') as Kept | null; return kept?.user === user ? kept : null; } catch { return null; } }
async function kept(user: string, part: 'week' | 'making'): Promise<Sitting[]> { const list = (await all(user))?.[part]; return Array.isArray(list) ? list.filter(sitting) : []; }
export const keptAside = async (user: string) => (await all(user))?.aside === true;
export const keptWeek = (user: string) => kept(user, 'week'), keptMaking = (user: string) => kept(user, 'making');
