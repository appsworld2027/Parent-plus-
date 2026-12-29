// The one unfinished recording of the signed-in coach (4.2, section 5). While the app is open it is all here in memory, also a photo or a video. On the phone's own store go the words and a sound or PDF, never a picture or a video, for 24 hours.
import type { RecordAsk } from '../../shell/sheets';
import { seen } from '../../shell/seen';
import type { CheckValues, Taken } from '../check/types';
import { onThisPhone } from '../store/here';
import { UNFINISHED_MS, mayStay, type PhoneSound } from '../store/store'; // not its index: that one brings the screens' sign-in along
import { alone, openTabs, type Tabs } from './oneTab';

/** One draft for each academy of a coach: a recording begun in one never takes the place of the other's. */
export type Whose = { owner: string; academy: string };
export type Unfinished = { taken: Taken; values: CheckValues | null; ask: Omit<RecordAsk, 'back' | 'way'>; /** The class as it was called, for the question next time. */ className?: string };
type Store = Pick<typeof onThisPhone, 'saveDraft' | 'draft' | 'readDraft' | 'readWords' | 'dropDraft'>;
/** Record opens at once: longer it does not wait for the phone to say what became of a draft it has itself. */ const SOON_MS = 1_500;
/** The phone gave no answer: what was dropped is deleted later, or a finished recording would be offered again after a reload. */
const AGAIN_MS = 15_000;
const idIn = (kept: { data: unknown } | null): string | undefined => (kept?.data as Unfinished | null | undefined)?.taken?.id;
export function unfinishedStore(phone: Store, now: () => number = Date.now, tabs: Tabs = alone) {
  let here: { whose: Whose; at: number; what: Unfinished; /** The phone has it too. */ kept?: boolean } | null = null, queue: Promise<unknown> = Promise.resolve(), left = 0;
  /** Dropped here, though the phone may not have answered: never offered again. */ const gone = new Set<string>(); let written = '';
  let over: ReturnType<typeof setTimeout> | undefined; const sheet = (w: Whose) => `record ${w.academy}` as const, same = (a: Whose, b: Whose) => a.owner === b.owner && a.academy === b.academy;
  /** What this page has: no other tab offers it, drops it or writes over it until it is let go. */
  const mine = new Map<string, () => unknown>(), named = (w: Whose) => `coachplus unfinished ${w.owner} ${w.academy}`, letGo = async (name: string) => { const free = mine.get(name); mine.delete(name); await free?.(); };
  const theirs = async (w: Whose) => !mine.has(named(w)) && await tabs.elsewhere(named(w));
  /** Before the first write. What another tab put aside meanwhile is not written over either, nor what may lie in a store that gives no answer: then this one is not kept yet, and the next write asks again (QA-DEF-15112). */
  const claim = async (w: Whose, id: string) => {
    const name = named(w); if (mine.has(name)) return; const free = await tabs.take(name); if (!free) throw new Error('another tab has it'); mine.set(name, free);
    let there: string | undefined; try { there = idIn(await phone.readWords(w.owner, sheet(w))); } catch (e) { await letGo(name); throw e; } if (there && there !== id && !gone.has(there)) { await letGo(name); throw new Error('another recording waits'); }
  };
  const hold = async (w: Whose, id: string, was: number) => { const stays = () => { if (was !== left) throw new Error('signed out'); }; stays(); await claim(w, id); if (was !== left) await letGo(named(w)); stays(); };
  /** One after the other, so that an older draft never arrives after it was dropped. */
  const next = (work: () => Promise<unknown>): Promise<boolean> => { const run = queue.then(work).then(() => true, () => false); queue = run; return run; };
  const forget = () => { clearTimeout(over); if (here?.what.taken.uri) URL.revokeObjectURL(here.what.taken.uri); here = null; };
  /** What was put aside here may have been taken up in another tab since: changed, saved or thrown away. The phone knows. Not asked for a photo or video, which is only here, nor for what the phone did not keep; a phone that does not answer soon changes nothing. */
  const since = async (was: NonNullable<typeof here>): Promise<'same' | 'open' | 'gone' | Unfinished> => {
    const { whose: w, what: { taken } } = was; if (!was.kept || taken.mode === 'photo' || taken.mode === 'video' || (taken.blob && !mayStay(taken.blob))) return 'same'; let timer: ReturnType<typeof setTimeout> | undefined;
    const look = (async () => { await queue; if (await theirs(w)) return 'open'; const there = await phone.readDraft(w.owner, sheet(w)); if (idIn(there) !== taken.id) return 'gone'; const it = there!.data as Unfinished; if (it.taken.mode === taken.mode && JSON.stringify(it.values) === JSON.stringify(was.what.values && { ...was.what.values, share: null })) return 'same';
      const sound = there!.sounds.find(s => s.id === taken.id)?.blob; return { ...it, taken: it.taken.mode === 'text' ? it.taken /* only the words were kept there */ : sound ? { ...it.taken, blob: sound, sound } : { ...it.taken, blob: taken.blob, sound: taken.sound, uri: taken.uri } /* the phone lost it: the one from here */ }; })();
    try { return await Promise.race([look, new Promise<'same'>(done => { timer = setTimeout(() => done('same'), SOON_MS); })]); } catch { return 'same'; } finally { clearTimeout(timer); }
  };
  const store = {
    /** This page works on it from now on. Said when it begins, so that the first write, perhaps the last thing a page can do, is the write alone. */
    begin(whose: Whose, id: string) { const was = left; return next(() => hold(whose, id, was)); },
    /** Goes to the phone's store: a page that closes loses the picture, not the words. False: the phone did not keep it. */
    write(whose: Whose, { taken, values, ask, className }: Unfinished) { const was = left; written = taken.id; gone.delete(taken.id); return next(async () => {
      await hold(whose, taken.id, was);
      const sounds: PhoneSound[] = (taken.mode === 'audio' || taken.mode === 'file') && taken.blob && mayStay(taken.blob) ? [{ id: taken.id, blob: taken.blob, seconds: taken.seconds ?? 0 }] : [];
      return phone.saveDraft(whose.owner, sheet(whose), { taken: { ...taken, blob: null, uri: null, sound: null }, values: values && { ...values, share: null }, ask, className }, sounds);
    }); },
    /** "Finish later": the original waits in memory too. */
    hold(whose: Whose, what: Unfinished) { if (here && here.what.taken.uri !== what.taken.uri) forget(); here = { whose, at: now(), what }; clearTimeout(over); over = setTimeout(forget, UNFINISHED_MS); /* also in a page that stays open */ const mine_ = here; return store.write(whose, what).then(kept => { mine_.kept = kept; return kept; }); },
    async read(whose: Whose): Promise<Unfinished | null> {
      if (here && (!same(here.whose, whose) || now() - here.at >= UNFINISHED_MS)) forget(); const was = here; if (was) { const now_ = await since(was); if (here !== was) return here?.what ?? null; /* signed out meanwhile */ if (now_ === 'same') return was.what; if (now_ === 'open') return null; if (now_ === 'gone') forget(); else { was.what = now_; return now_; } }
      await queue; if (await theirs(whose)) return null; const kept = await phone.draft<Unfinished>(whose.owner, sheet(whose)); if (!kept?.data?.taken) return null;
      const { taken } = kept.data; if (gone.has(taken.id)) { void store.drop(whose, taken.id); return null; } const sound = kept.sounds.find(s => s.id === taken.id)?.blob ?? null;
      return { ...kept.data, taken: taken.mode === 'text' ? taken : sound ? { ...taken, blob: sound, sound } : { ...taken, lost: true } };
    },
    /** Taken up again: whoever has it now takes its picture away. */
    take() { clearTimeout(over); here = null; },
    /** `id`: only when it is this recording; another one that was begun since stays. */
    drop(whose: Whose, id?: string) {
      gone.add(id ?? written); if (id === undefined || here?.what.taken.id === id) forget();
      const work = async () => { if (await theirs(whose)) return; if (id !== undefined) { const there = idIn(await phone.readWords(whose.owner, sheet(whose))); if (there && there !== id) return; } await phone.dropDraft(whose.owner, sheet(whose)); await letGo(named(whose)); }, was = left, one = id ?? written;
      return next(() => work().catch(work)).then(ok => { if (!ok && one && was === left) setTimeout(() => { if (was === left && gone.has(one)) void store.drop(whose, one); }, AGAIN_MS); return ok; });
    },
    /** The sheet is closed: what was put aside may be taken up in any tab. */
    release(whose: Whose) { return next(() => letGo(named(whose))); },
    /** The sound of a chosen video, taken out after it was put aside. */
    addSound(id: string, sound: Blob) { if (here?.what.taken.id === id) here.what = { ...here.what, taken: { ...here.what.taken, sound } }; },
    /** Signed out: the picture goes at once, and nothing that still waits to be written is; signing out empties the phone's store itself. */
    leave() { left++; forget(); for (const name of [...mine.keys()]) void letGo(name); },
  };
  return store;
}
export const unfinished = unfinishedStore(onThisPhone, Date.now, openTabs);
seen.onForget(unfinished.leave);
