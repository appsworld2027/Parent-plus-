// The one unfinished recording of the signed-in coach (4.2, section 5). While the app is open it is all here in memory, also a photo or a video. On the phone's own store go the words and a sound or PDF, never a picture or a video, for 24 hours.
import type { RecordAsk } from '../../shell/sheets';
import { seen } from '../../shell/seen';
import type { CheckValues, Taken } from '../check/types';
import { onThisPhone } from '../store/here';
import { UNFINISHED_MS, mayStay, type PhoneSound } from '../store/store'; // not its index: that one brings the screens' sign-in along

export type Unfinished = { taken: Taken; values: CheckValues | null; ask: Omit<RecordAsk, 'back' | 'way'>; /** The class as it was called, for the question next time. */ className?: string };
type Store = Pick<typeof onThisPhone, 'saveDraft' | 'draft' | 'dropDraft'>;
export function unfinishedStore(phone: Store, now: () => number = Date.now) {
  let here: { owner: string; at: number; what: Unfinished } | null = null, queue: Promise<unknown> = Promise.resolve();
  /** One after the other, so that an older draft never arrives after it was dropped. */
  const next = (work: () => Promise<unknown>) => { queue = queue.then(work).catch(() => undefined); return queue as Promise<void>; };
  const forget = () => { if (here?.what.taken.uri) URL.revokeObjectURL(here.what.taken.uri); here = null; };
  const store = {
    /** Goes to the phone's store: a page that closes loses the picture, not the words. */
    write: (owner: string, { taken, values, ask, className }: Unfinished) => next(() => {
      const sounds: PhoneSound[] = (taken.mode === 'audio' || taken.mode === 'file') && taken.blob && mayStay(taken.blob) ? [{ id: taken.id, blob: taken.blob, seconds: taken.seconds ?? 0 }] : [];
      return phone.saveDraft(owner, 'record', { taken: { ...taken, blob: null, uri: null, sound: null }, values: values && { ...values, share: null }, ask, className }, sounds);
    }),
    /** "Finish later": the original waits in memory too. */
    hold(owner: string, what: Unfinished) { if (here && here.what.taken.uri !== what.taken.uri) forget(); here = { owner, at: now(), what }; return store.write(owner, what); },
    async read(owner: string): Promise<Unfinished | null> {
      if (here && (here.owner !== owner || now() - here.at >= UNFINISHED_MS)) forget(); if (here) return here.what;
      await queue; const kept = await phone.draft<Unfinished>(owner, 'record'); if (!kept?.data?.taken) return null;
      const { taken } = kept.data, sound = kept.sounds.find(s => s.id === taken.id)?.blob ?? null;
      return { ...kept.data, taken: taken.mode === 'text' ? taken : sound ? { ...taken, blob: sound, sound } : { ...taken, lost: true } };
    },
    /** Taken up again: whoever has it now takes its picture away. */
    take() { here = null; },
    drop(owner: string) { forget(); return next(() => phone.dropDraft(owner, 'record')); },
    /** Signed out: the picture goes at once; signing out empties the phone's store itself. */
    forget,
  };
  return store;
}
export const unfinished = unfinishedStore(onThisPhone);
seen.onForget(unfinished.forget);
