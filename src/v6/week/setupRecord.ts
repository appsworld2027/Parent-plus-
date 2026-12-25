// V6-R-57: when, and by which way, classes were set up. Told to the server after the classes are saved, in the background: the coach never waits for it and is never told that it failed.
// What the server has not heard stays on the device in the place of the sign-in, as in kept.ts, tagged with the coach: ids, days, times and the way, no names. It is sent again, under the same id, at the next opening.
import { Platform } from 'react-native';
import { appConfig } from '../../config';
import { supabase } from '../../auth/client';
import { webSessionScope } from '../../auth/sessionPolicy';
import { deviceStorage } from '../../deviceStorage';
import { newRequestKey } from '../../messages/rules';
import type { WeekFrom } from '../coachType';
import { DAYS, nameKey, type Sitting } from './week';

/** One weekly sitting of a saved class. day: 0 Monday to 6 Sunday. */
export type SetupItem = { batch: string; day: number; start: string };
type Setup = { user: string; id: string; academy: string; way: WeekFrom; items: SetupItem[] };
type Answer = { error: { code?: string } | null; status?: number };
export type SetupClient = { rpc(fn: string, args: Record<string, unknown>): PromiseLike<Answer>; auth: { getSession(): Promise<{ data: { session: { user: { id: string } } | null } }> } };

const KEY = 'pp.v6.setups.v1', MOST_ITEMS = 210, MOST_KEPT = 50, UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
// The same area the sign-in uses (kept.ts).
const area = () => webSessionScope(appConfig.environment, process.env.EXPO_PUBLIC_WEB_PERSIST_SESSION) === 'persistent' ? globalThis.localStorage : globalThis.sessionStorage;
const store = Platform.OS === 'web' ? {
  getItem: async (k: string) => area().getItem(k),
  setItem: async (k: string, v: string) => { area().setItem(k, v); },
  removeItem: async (k: string) => { area().removeItem(k); },
} : deviceStorage;
const isItem = (i: SetupItem | null) => !!i && UUID.test(i.batch) && Number.isInteger(i.day) && i.day >= 0 && i.day < 7 && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(i.start);
const isSetup = (s: Setup | null) => !!s && typeof s.user === 'string' && UUID.test(s.id) && UUID.test(s.academy) && ['voice', 'photo', 'text', 'manual'].includes(s.way) && Array.isArray(s.items) && s.items.length > 0 && s.items.every(isItem);
async function readAll(): Promise<Setup[]> { try { const v = JSON.parse((await store.getItem(KEY)) ?? '[]') as unknown; return Array.isArray(v) ? (v as Setup[]).filter(isSetup) : []; } catch { return []; } }
let turn: Promise<unknown> = Promise.resolve();
/** One change after the other, so that two at once do not lose each other's record. */
const change = (how: (all: Setup[]) => Setup[]): Promise<void> => {
  const next = turn.then(async () => { try { const all = how(await readAll()).slice(-MOST_KEPT); await (all.length ? store.setItem(KEY, JSON.stringify(all)) : store.removeItem(KEY)); } catch { /* full or blocked: it is still sent once from memory */ } });
  turn = next; return next;
};
const forget = (id: string) => change(all => all.filter(s => s.id !== id));

/** The server will say the same every time. Anything else, also a call that went out without the sign-in, is tried again. */
const forGood = (r: Answer) => r.status !== 401 && ['42501', '22023', '22P02', '23503', '23514'].includes(r.error?.code ?? '');
async function send(user: string, setups: readonly Setup[], client: SetupClient | null): Promise<void> {
  try {
    if (!client || !setups.length || (await client.auth.getSession()).data.session?.user.id !== user) return;
    for (const s of setups) {
      const r = await client.rpc('record_class_setup', { p_id: s.id, p_academy: s.academy, p_way: s.way, p_items: s.items });
      if (r.error && !forGood(r)) return; // no connection, or not in this database yet: all of them wait for the next opening
      await forget(s.id);
    }
  } catch { /* as above */ }
}
/** At every opening of the app: what the server has not heard yet. */
export async function sendKeptSetups(user: string, client = supabase as unknown as SetupClient | null): Promise<void> {
  await turn; return send(user, (await readAll()).filter(s => s.user === user), client);
}
/** After the classes are saved. Never fails; nothing needs to wait for it. */
export async function recordSetup({ user, academy, way, items }: { user: string; academy: string; way: WeekFrom; items: readonly SetupItem[] }, client = supabase as unknown as SetupClient | null): Promise<void> {
  const plain = items.map(({ batch, day, start }) => ({ batch, day, start })).filter(isItem), setups: Setup[] = [];
  for (let i = 0; i < plain.length; i += MOST_ITEMS) setups.push({ user, id: newRequestKey(), academy, way, items: plain.slice(i, i + MOST_ITEMS) });
  if (!user || !setups.length) return;
  await change(all => [...all, ...setups]); await send(user, setups, client);
}
/** The saved classes the sittings went into, found by name as saveWeek does (save.ts). A sitting whose class is not there was not saved. */
export function setupItems(week: readonly Sitting[], batches: readonly { id: string; name: string; archived_at: string | null }[]): SetupItem[] {
  const live = new Map<string, string>(); for (const b of batches) if (!b.archived_at && !live.has(nameKey(b.name))) live.set(nameKey(b.name), b.id);
  return week.flatMap(s => { const batch = live.get(nameKey(s.name)); return batch ? [{ batch, day: DAYS.indexOf(s.day), start: s.start }] : []; });
}
