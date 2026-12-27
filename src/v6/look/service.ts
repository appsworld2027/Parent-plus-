// The coach's saved look (V6-R-39): library ids only, on the account. A choice that cannot be sent yet is kept on the phone,
// shown as chosen and retried. No screen and no database code here; what the ids look like is decided in src/ui/v6/look.tsx.
import type { CoachLook } from '../../library';
import { firstNameFor } from '../../onboarding/academyNaming';
import { calledFrom } from '../shell/called';
import { specialisationFrom } from './specialisation';
import type { LookStore as ShellLookStore } from '../shell/lane';

/** One text size for everyone since V6.5 (CHG-26, V6-R-72): `coach_look.size_id` is neither read nor written, and what a phone still keeps of it is dropped. */
export type Choice = Exclude<keyof CoachLook, 'textSize'>;
const choicesOf = ({ textSize: _, ...look }: CoachLook = {}): CoachLook => look;
export type LookBackend = {
  load(): Promise<{ row: CoachLook | null; gender: string | null; expertise: string[]; name: string; /** "What kids and parents call you", as it is stored. */ called?: string; /** What the coach calls their classes. */ classes: string[] }>;
  /** 'refused': the database will never accept it. 'offline': try again later. */
  save(patch: CoachLook): Promise<'saved' | 'offline' | 'refused'>;
};
export type LookCache = { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>; removeItem(k: string): Promise<void> };
export type SaveState = 'saved' | 'saving' | 'unsaved' | 'refused';
export type LookState = { coach: { name: string; called?: string; subjects: string[]; gender: string; specialisation?: string }; choices: CoachLook; save: SaveState };
type Later = (fn: () => void) => () => void;

/** One fixed name, with the coach inside, so signing out can remove the copy without knowing who was there (SO-01). */
const KEPT = 'v6look';
const NOTHING: LookState = { coach: { name: '', subjects: [], gender: '' }, choices: {}, save: 'saved' };
const wait: Later = fn => { const t = setTimeout(fn, 5000); return () => clearTimeout(t); };

export function createLookStore({ userId, backend, cache, later = wait }: { userId: string; backend: LookBackend; cache: LookCache; later?: Later }) {
  const listeners = new Set<() => void>();
  let row: CoachLook = {}, pending: CoachLook = {}, coach = NOTHING.coach;
  let loaded = false, sending = false, closed = false, save: SaveState = 'saved', cancel: (() => void) | null = null;
  let state = NOTHING;
  const changed = () => { if (closed) return; state = { coach, choices: { ...row, ...pending }, save }; listeners.forEach(f => f()); };
  const keep = () => { if (closed) return; void cache.setItem(KEPT, JSON.stringify({ userId, row, coach, pending })).catch(() => undefined); };
  const retryLater = () => { cancel?.(); cancel = closed ? null : later(() => { cancel = null; void (loaded ? send() : load()); }); };

  async function send() {
    if (sending || closed || !Object.keys(pending).length) return;
    sending = true;
    while (!closed && Object.keys(pending).length) {
      const sent = { ...pending }; save = 'saving'; changed();
      const result = await backend.save(sent).catch(() => 'offline' as const);
      if (result === 'offline') { save = 'unsaved'; retryLater(); break; }
      // Only what was sent is cleared: a newer choice made meanwhile stays waiting.
      for (const k of Object.keys(sent) as Choice[]) if (pending[k] === sent[k]) delete pending[k];
      if (result === 'saved') { row = { ...row, ...sent }; save = 'saved'; } else save = 'refused';
      keep();
      if (result === 'refused') break;
    }
    sending = false; changed();
  }
  async function load() {
    try {
      const kept = JSON.parse(await cache.getItem(KEPT) ?? 'null');
      if (kept && kept.userId !== userId) await cache.removeItem(KEPT);
      else if (kept) { row = choicesOf(kept.row ?? {}); coach = kept.coach ?? coach; pending = { ...choicesOf(kept.pending), ...pending }; if (Object.keys(pending).length) save = 'unsaved'; changed(); }
    } catch { /* a damaged copy is ignored; the account has the real one */ }
    try {
      const got = await backend.load();
      row = got.row ?? {}; coach = { name: firstNameFor(got.name), ...(calledFrom(got.called, got.name) && { called: calledFrom(got.called, got.name) }), subjects: got.expertise, gender: got.gender ?? '', specialisation: specialisationFrom(got.expertise[0] ?? '', got.classes) }; loaded = true; keep(); changed();
      await send();
    } catch { changed(); retryLater(); }
  }
  return {
    get: () => state,
    subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; },
    load,
    /** The whole look as the screen now has it; only what differs is sent. */
    put(look: CoachLook) {
      const now: CoachLook = { ...row, ...pending };
      const differs = Object.fromEntries(Object.entries(choicesOf(look)).filter(([k, v]) => (v ?? null) !== (now[k as Choice] ?? null))) as CoachLook;
      if (!Object.keys(differs).length) return;
      pending = { ...pending, ...differs }; save = 'saving'; keep(); changed(); void send();
    },
    retry: () => { cancel?.(); cancel = null; void (loaded ? send() : load()); },
    close: () => { closed = true; cancel?.(); },

  };
}

/** One signed-in coach at a time: the shell's `lookStore`, and whether the last choice has reached the account. */
export function createLookService({ backend, cache, later }: { backend: (userId: string) => LookBackend; cache: LookCache; later?: Later }) {
  const listeners = new Set<() => void>();
  let current: { userId: string; store: ReturnType<typeof createLookStore>; loading: Promise<void> } | null = null;
  let signedOut = false;
  const tell = () => listeners.forEach(f => f());
  const open = (userId: string) => {
    current?.store.close();
    const store = createLookStore({ userId, backend: backend(userId), cache, later });
    store.subscribe(tell);
    current = { userId, store, loading: store.load() };
    tell();
    return current;
  };
  const store: ShellLookStore = {
    async load(userId) {
      signedOut = false;
      const c = open(userId); await c.loading;
      const { coach, choices } = c.store.get();
      return { coach, saved: choices };
    },
    async save(userId, look) {
      if (signedOut) return;
      const c = current?.userId === userId ? current : open(userId);
      await c.loading; c.store.put(look); // a store closed by signing out writes and sends nothing
    },
  };
  return {
    store,
    state: () => current?.store.get() ?? NOTHING,
    subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; },
    retry: () => current?.store.retry(),
    /** Signing out (SO-01): nothing about the coach stays on the device, whether or not a look is open. */
    async forget() {
      signedOut = true;
      current?.store.close(); current = null; tell();
      await cache.removeItem(KEPT).catch(() => undefined);
    },
  };
}

/** For review and the screen comparisons, like the parts page (`?v6parts`): `?v6look` opens Make it yours. Never in production. */
export const startRoute = (environment: string, search: string | undefined): 'personalise' | null =>
  environment !== 'production' && new URLSearchParams(search ?? '').has('v6look') ? 'personalise' : null;
