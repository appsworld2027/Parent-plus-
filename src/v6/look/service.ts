// The one place that turns subject, gender and the coach's saved ids into the look (V6-R-06, 34). No screen, no database code.
// Choices belong to the coach's account (V6-R-39); a choice that cannot be sent yet stays visible, is kept on the phone and is retried.
import { createLibrary, LOOK, type CoachLook, type ThemeCopy } from '../../library';

export type Choice = keyof CoachLook;
export type Row = Partial<Record<Choice, string | null>>;
export type LookBackend = {
  load(): Promise<{ row: Row | null; gender: string | null; expertise: string[] }>;
  /** 'refused': the database will never accept it. 'offline': try again later. */
  save(patch: Row): Promise<'saved' | 'offline' | 'refused'>;
};
export type LookCache = { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>; removeItem(k: string): Promise<void> };
export type SaveState = 'saved' | 'saving' | 'unsaved' | 'refused';
export type ResolvedCoachLook = ReturnType<typeof lookFor>;
export type LookState = { ready: boolean; subject: string; gender: string | null; choices: Row; look: ResolvedCoachLook; save: SaveState };

const EMPTY: Row = { theme: null, palette: null, avatar: null, tone: null, font: null, textSize: null };
// V6-R-46: gender sets the starting avatar only; with none chosen it is the neutral one.
const startingAvatar = (gender: string | null) => gender === 'F' ? 'f1' : gender === 'M' ? 'm1' : 'n1';

export function lookFor({ subject, gender, choices, themeCopy }: { subject: string; gender: string | null; choices: Row; themeCopy?: ThemeCopy }) {
  return createLibrary({ subject, subjectName: subject, themeCopy, saved: { ...choices, avatar: choices.avatar ?? startingAvatar(gender) } }).look;
}
/** What choosing one thing changes. A new theme goes back to its first colours; theme and colours are saved together so they always match. */
export function patchFor(choice: Row, now: ResolvedCoachLook): Row {
  if (choice.theme) return { theme: choice.theme, palette: LOOK.palettes.find(p => p.subject === now.palette.subject && p.default)!.id };
  if (choice.palette) return { theme: now.theme.id, palette: choice.palette };
  return choice;
}

const wait = (fn: () => void) => { const t = setTimeout(fn, 5000); return () => clearTimeout(t); };

export function createLookStore({ userId, backend, cache, later = wait }: { userId: string; backend: LookBackend; cache: LookCache; later?: (fn: () => void) => () => void }) {
  const key = `v6look.${userId}`, listeners = new Set<() => void>();
  let row: Row = {}, pending: Row = {}, gender: string | null = null, expertise: string[] = [];
  let ready = false, loaded = false, sending = false, closed = false, save: SaveState = 'saved', cancel: (() => void) | null = null;
  const subject = () => expertise[0] ?? LOOK.fallback.theme.split('.')[0];
  const view = (): LookState => { const choices = { ...row, ...pending }; return { ready, subject: subject(), gender, choices, look: lookFor({ subject: subject(), gender, choices }), save }; };
  let state = view();
  const changed = () => { if (closed) return; state = view(); listeners.forEach(f => f()); };
  const keep = () => { void cache.setItem(key, JSON.stringify({ row, gender, expertise, pending })).catch(() => undefined); };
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
    if (!ready) {
      try {
        const kept = JSON.parse(await cache.getItem(key) ?? 'null');
        if (kept) { row = kept.row ?? {}; gender = kept.gender ?? null; expertise = kept.expertise ?? []; pending = { ...kept.pending, ...pending }; if (Object.keys(pending).length) save = 'unsaved'; ready = true; changed(); }
      } catch { /* a damaged copy is ignored; the account has the real one */ }
    }
    try {
      const got = await backend.load();
      row = got.row ?? {}; gender = got.gender; expertise = got.expertise; loaded = true; ready = true; keep(); changed();
      await send();
    } catch { ready = true; changed(); retryLater(); }
  }
  const choose = (patch: Row) => { pending = { ...pending, ...patch }; save = 'saving'; keep(); changed(); void send(); };
  return {
    get: () => state,
    subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; },
    load,
    choose: (choice: Row) => choose(patchFor(choice, state.look)),
    reset: () => choose({ ...EMPTY }),
    retry: () => { cancel?.(); cancel = null; void (loaded ? send() : load()); },
    close: () => { closed = true; cancel?.(); },
  };
}
export type LookStore = ReturnType<typeof createLookStore>;
