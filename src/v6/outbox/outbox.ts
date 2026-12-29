// What a coach saved without a connection: kept on this phone, sent by itself, in order, once. Pure: the store, the lock, the clock and the network are given.
// Only work that stays inside the coach's own space may be kept here. Nothing that reaches a parent ever is: see README.md.
export type Item<D = unknown> = {
  id: string; kind: string; /** What it is about, for example the class. A newer version of the same thing takes its place. */ key: string; owner: string; academy: string; at: number; data: D;
  /** It was on its way before, so it may have arrived without us hearing. */ tried: boolean;
  /** Earlier versions that may have arrived. */ before: D[];
  /** The database's own code for no. Never sent again; the coach is told. */ refused?: string; told?: boolean; /** The database's hint beside the code. */ why?: string;
  /** Holds words of an earlier save as well, which no screen has any more: a refusal keeps it here even while a screen waits. */ joined?: boolean;
  /** When its coach was last seen here, to the day: the seven days of S-46 count from then. */ here?: number;
};
export type NewItem<D = unknown> = Pick<Item<D>, 'kind' | 'key' | 'owner' | 'academy' | 'data'>;
/** Resolves when the server has it. Throws the server's refusal, or whatever a lost connection throws. `left` on a refusal: the part that was not saved, when the rest was. */
export type Sender<D = unknown> = (item: Item<D>) => Promise<unknown>;
export type State = { waiting: number; /** The last try got no answer. */ stuck: boolean; refused: Item[]; /** Kind and key of what is kept, each with a mark that changes when it is replaced or refused. */ kept: Record<string, string> };
export type Store = { read: () => Promise<string | null>; write: (value: string) => Promise<void>; remove: () => Promise<void> };
type Parts = { store: Store; /** One at a time per name, across every tab that shares the store. */ lock: <T>(name: string, work: () => Promise<T>) => Promise<T>; senders: Record<string, Sender>; user: () => Promise<string | null>; online: () => boolean; now?: () => number };

const DAY_MS = 86_400_000;
export const KEEP_FOR_ABSENT_MS = 7 * DAY_MS; // the same seven days as other unsent drafts (S-46)
// Too busy, shutting down, timed out or signed out for a moment: the same request can succeed later.
const LATER = /^(08|53|57)|^(40P01|55P03)$|^PGRST(00\d|30\d)$/;
/** The code of a real "no" from the database, or null when there was no real answer. */
export function refusalOf(e: unknown): string | null {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === 'string' && /^(?=.*\d)([0-9A-Z]{5}|PGRST\d{3})$/.test(code) && !LATER.test(code) ? code : null;
}
const isItem = (v: unknown): v is Item => { const i = v as Partial<Item> | null; return !!i && [i.id, i.kind, i.key, i.owner, i.academy].every(x => typeof x === 'string') && typeof i.at === 'number' && Array.isArray(i.before) && !!i.data; };
function parse(raw: string | null): Item[] { try { const v = JSON.parse(raw ?? '[]') as unknown; return Array.isArray(v) ? v.filter(isItem) : []; } catch { return []; } }
/** What waited in the place of the version before (one tab's own), put beside what is here. It may have been on its way, or stand in a copied tab as well: so it counts as tried, and the same item comes in once. */
export function joinStores(now: string | null, old: string | null): string | null {
  const there = parse(now), more = parse(old).filter(i => !there.some(x => x.id === i.id)).map(i => ({ ...i, tried: true }));
  return more.length ? JSON.stringify([...there, ...more].sort((a, b) => a.at - b.at)) : now;
}
let made = 0;

export function createOutbox({ store, lock, senders, user, online, now = Date.now }: Parts) {
  let who: string | null = null, stuck = false, state: State = { waiting: 0, stuck: false, refused: [], kept: {} }, going: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>(), arrivals = new Set<(i: Item) => void>();
  /** Items a screen is waiting for: it tells the coach itself. */
  const asked = new Map<string, null | { sent: true } | { error: unknown }>();
  const show = (items: Item[]) => {
    const mine = items.filter(i => i.owner === who), waiting = mine.filter(i => !i.refused).length; if (!waiting) stuck = false;
    state = { waiting, stuck, refused: mine.filter(i => i.refused && !i.told), kept: Object.fromEntries(mine.map(i => [`${i.kind} ${i.key}`, `${i.id} ${i.refused ?? ''}`])) }; listeners.forEach(f => f());
  };
  const lastHere = (i: Item) => Math.max(i.at, i.here ?? 0), inTime = (i: Item) => now() - lastHere(i) <= KEEP_FOR_ABSENT_MS;
  const change = (edit: (items: Item[]) => Item[]) => lock('write', async () => {
    const was = parse(await store.read()), next = edit(was);
    if (next.length) await store.write(JSON.stringify(next)); else await store.remove();
    show(next);
  });
  // A name for each coach: another one's tab that waits for an answer holds nobody up.
  const run = async () => { if (!online()) return; const first = await user(); if (!first) throw new Error('Not signed in'); await lock(`send.${first}`, () => sendAll(first)); };
  const sendAll = async (coach: string) => {
    const seen = new Set<string>();
    for (;;) {
      if (!online()) return;
      const me = await user(); if (!me) throw new Error('Not signed in'); if (me !== coach) return;
      const item = parse(await store.read()).find(i => i.owner === me && !i.refused && !seen.has(i.id)); if (!item) return;
      seen.add(item.id); who = me; await change(all => all.map(i => i.id === item.id ? { ...i, tried: true } : i));
      try { const send = senders[item.kind]; if (!send) continue; await send(item); }
      catch (error) {
        const code = refusalOf(error);
        if (!code) { stuck = true; await change(all => all); return; } // no answer: everything after it waits as well
        const here = asked.has(item.id); if (here) asked.set(item.id, { error });
        const hint = (error as { hint?: unknown }).hint, why = typeof hint === 'string' ? { why: hint } : {};
        await change(all => here && !item.joined ? all.filter(i => i.id !== item.id) : all.map(i => i.id === item.id ? { ...i, refused: code, ...why, data: (error as { left?: unknown }).left ?? i.data } : i)); continue;
      }
      stuck = false; if (asked.has(item.id)) asked.set(item.id, { sent: true }); else arrivals.forEach(f => f(item));
      await change(all => all.filter(i => i.id !== item.id)); // by id: a newer version saved meanwhile stays
    }
  };
  const flush = () => { const next = going.then(run).catch(async () => { stuck = true; await change(all => all); }).catch(() => undefined); going = next; return next; };
  const newId = () => `${now().toString(36)}-${(made++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const place = (item: NewItem) => (i: Item) => i.kind === item.kind && i.key === item.key && i.owner === item.owner;
  type Join<D> = (old: D, more: D, refused: boolean) => D;
  const put = async <D,>(item: NewItem<D>, join?: Join<D>, held?: string): Promise<'saved' | 'kept' | 'gone'> => {
    const id = newId(), fresh = (before: unknown[], old?: Item): Item => ({ ...item, data: old && join ? join(old.data as D, item.data, !!old.refused) : item.data, ...(old && join && { joined: true }), id, at: now(), tried: false, before });
    if (!held) who = item.owner; if (online()) asked.set(id, null); let gone = false; // what was held may outlast the sign-in: then it is not this coach's turn
    try {
      try {
        await change(all => { const old = all.find(place(item)); gone = !!held && old?.id !== held; if (gone) return all; return [...all.filter(i => i !== old), fresh(old && !old.refused ? [...old.before, ...(old.tried ? [old.data] : [])] : [], old && old.academy === item.academy ? old : undefined)]; });
      } catch (full) { if (held) { await flush(); return 'kept'; } if (!online()) throw full; await senders[item.kind](fresh([])); return 'saved'; } // no room on the phone: straight to the server, or say so
      if (gone) return 'gone'; if (!online()) return 'kept';
      await flush(); const end = asked.get(id); if (end && 'error' in end) throw end.error; return end ? 'saved' : 'kept';
    } finally { asked.delete(id); }
  };
  return {
    state: () => state,
    subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; },
    /** Items that arrived later, not while their screen was waiting. */
    onSent: (f: (i: Item) => void) => { arrivals.add(f); return () => { arrivals.delete(f); }; },
    flush,
    /** On the phone first, then on its way. 'kept': it goes by itself later. Throws a refusal, which is then not kept. */
    keep: <D,>(item: NewItem<D>, /** What is kept about the same thing is not replaced but joined, in one step. */ join?: Join<D>) => put(item, join) as Promise<'saved' | 'kept'>,
    /** `keep` in the place of what `hold` put there, and of that alone. 'gone': it was sent, replaced or taken away meanwhile; then nothing is put. */
    replace: <D,>(held: string, item: NewItem<D>) => put(item, undefined, held),
    /** On the phone at once and not sent yet, for a save that must look something up first: `replace` with this id then puts what was found in its place. A page that ends before that loses nothing: the next one sends it as it is. null: no room on the phone. */
    async hold<D>(item: NewItem<D>): Promise<string | null> {
      const id = newId(); who = item.owner;
      try { await change(all => { const old = all.find(place(item)); return [...all.filter(i => i !== old), { ...item, id, at: now(), tried: false, before: old && !old.refused ? [...old.before, ...(old.tried ? [old.data] : [])] : [] }]; }); return id; } catch { return null; }
    },
    /** What is kept about one thing, waiting or refused. */
    async find(kind: string, key: string, owner: string): Promise<Item | null> { return parse(await store.read().catch(() => null)).find(i => i.kind === kind && i.key === key && i.owner === owner) ?? null; },
    all: async (kind: string, owner: string): Promise<Item[]> => parse(await store.read().catch(() => null)).filter(i => i.kind === kind && i.owner === owner),
    /** The coach has seen the refusal. Their work stays, for the screen to show again. */
    told: (id: string) => change(all => all.map(i => i.id === id ? { ...i, told: true } : i)),
    drop: (id: string) => change(all => all.filter(i => i.id !== id)),
    /** At the start of the app and when another tab changed the store. */
    async refresh(owner?: string) { who = owner ?? await user(); await change(all => all.flatMap(i => (i.owner !== who ? (inTime(i) ? [i] : []) : [now() - lastHere(i) < DAY_MS ? i : { ...i, here: now() }]))); },
    /** Nobody is signed in: everything stays locked to its coach, up to seven days after they were last here (S-46, SS-05, SS-06). */
    sweep: () => change(all => all.filter(inTime)),
    /** Would signing out lose something? A store that cannot be read counts as yes. */
    async unsent(owner?: string, /** Kinds whose words count until they are saved, also when the refusal was told. */ holds: readonly string[] = ['review', 'capture']) { try { const raw = await store.read(); if (raw === null) return false; return !Array.isArray(JSON.parse(raw)) || parse(raw).some(i => (!i.told || holds.includes(i.kind)) && (!owner || i.owner === owner)); } catch { return true; } },
    /** Signing out (SO-01): this coach's own work. What another coach left waiting here is theirs (S-46). Nobody known, or a store that cannot be read: everything. */
    async wipe(owner?: string) {
      const all = () => lock('write', async () => { await store.remove(); show([]); });
      if (owner) await change(items => items.filter(i => i.owner !== owner)).catch(all); else await all();
    },
  };
}
export type Outbox = ReturnType<typeof createOutbox>;
