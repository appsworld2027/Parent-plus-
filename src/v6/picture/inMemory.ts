// The picture that may go to a parent, by the recording it comes from, and what became of sending it. In memory only and never in the coach's unfinished draft: gone when the check step closes, and with "Saved" once it went. What has not gone by then waits on Feedback (NotYet.tsx).
import { useSyncExternalStore } from 'react';
import { newId } from '../students/newId';
import type { Picture } from './jpeg';
import type { MomentForShare } from './model';
import { askAbout, sharePicture, type ShareResult } from './service';
import { seen } from '../shell/seen';
import { sharesChanged } from './changed';
import { tellPictureWaits } from './waits';

type Job = { moment: MomentForShare; bytes: Uint8Array; caption: string; ordinary: string[]; ids: { media: string; share: string }; still: () => boolean; /** An answer of the last step was lost once: the parent may have it. */ perhaps?: boolean };
export type Held = { picture?: Picture; job?: Job; going?: Promise<ShareResult>; result?: ShareResult | 'sending'; /** One more with every answer: what was asked before is asked afresh. */ tries?: number; /** The caption as the coach is changing it, after a refusal. */ written?: string; /** "Saved" was closed before it went. */ closed?: boolean };
const all = new Map<string, Held>(), hearing = new Set<() => void>();
/** The closed ones, oldest first; the same list as long as nothing changed. */
let waiting: string[] = [];
/** It has not gone, and something can still be done about it. */
const open = (h: Held) => !!h.job && !!h.result && (h.result === 'sending' || h.result.state === 'unknown' || (h.result.state === 'failed' && (h.result.again || h.result.ask !== undefined)));
const stay = (e: { preventDefault: () => void }) => e.preventDefault();
const changed = () => {
  const now = [...all].filter(([, h]) => h.closed).map(([id]) => id); if (now.join() !== waiting.join()) waiting = now;
  const some = [...all.values()].some(open); tellPictureWaits(some); // signing out asks first (src/v6/outbox/signOut.ts)
  // Closing or reloading the page would lose it: the browser asks first.
  if (typeof window !== 'undefined' && !!window.addEventListener) { window.removeEventListener('beforeunload', stay); if (some) window.addEventListener('beforeunload', stay); }
  hearing.forEach(h => h());
};
const put = (id: string, more: Partial<Held>) => { all.set(id, { ...all.get(id), ...more }); changed(); };
export const heldOf = (id: string): Held | undefined => all.get(id);
export const useHeld = (id: string): Held | undefined => useSyncExternalStore(h => { hearing.add(h); return () => { hearing.delete(h); }; }, () => all.get(id), () => all.get(id));
export const useClosed = (): string[] => useSyncExternalStore(h => { hearing.add(h); return () => { hearing.delete(h); }; }, () => waiting, () => waiting);
export function setPicture(id: string, picture: Picture) { const was = all.get(id)?.picture; put(id, { picture }); if (was) URL.revokeObjectURL(was.url); }
export function drop(id: string) { const was = all.get(id); if (!was) return; all.delete(id); changed(); if (was.picture) URL.revokeObjectURL(was.picture.url); }
/** The check step closed: what is being sent, or was, stays for the line under "Saved". */
export const dropUnsent = (id: string) => { if (!all.get(id)?.job) drop(id); };
export const opened = (id: string) => { if (all.get(id)?.closed) put(id, { closed: false }); };
/** "Saved" closed. null: it is let go, because it went or cannot go. Else it waits, and this is what to tell the coach. */
export function closed(id: string): 'not-yet' | 'not-known' | null { const h = all.get(id); if (!h || !open(h)) { drop(id); return null; } put(id, { closed: true }); return typeof h.result === 'object' && h.result.state === 'failed' ? 'not-yet' : 'not-known'; }
export const writeHeld = (id: string, written: string) => { if (all.has(id)) put(id, { written }); };

/** Signed out, or another coach. */
let turn = 0; seen.onForget(() => { turn++; [...all.keys()].forEach(drop); });

/** One step at a time for a recording, also when asked twice. */
async function run(id: string, job: Job, step: () => Promise<ShareResult>): Promise<ShareResult> {
  const mine = turn, going = step(); put(id, { job, going, result: 'sending' });
  let result = await going; if (result.state === 'unknown') job.perhaps = true; else if (result.state === 'failed' && result.again && job.perhaps) result = { state: 'unknown' };
  if (result.state !== 'failed' && turn === mine) sharesChanged();
  const now = all.get(id); if (now?.job !== job) return result;
  if (result.state === 'shared' && now.closed) drop(id); else put(id, { result, going: result.state === 'shared' ? going : undefined, tries: (now.tries ?? 0) + 1 }); return result;
}
/** Sends it once. Tried again, it is the very same picture, words and numbers. */
export async function sendHeld(moment: MomentForShare, caption: string, ordinary: string[]): Promise<ShareResult | null> {
  const id = moment.id, held = all.get(id); if (held?.going) return held.going; const bytes = held?.picture?.bytes; if (!held || (!held.job && !bytes)) return null;
  const mine = turn, job: Job = held.job ?? { moment, bytes: bytes!, caption, ordinary, ids: { media: newId(), share: newId() }, still: () => turn === mine }; return run(id, job, () => sharePicture(job));
}
const refusedOf = (h: Held | undefined) => (h?.job && !h.going && typeof h.result === 'object' && h.result.state === 'failed' && h.result.ask !== undefined ? { job: h.job, ask: h.result.ask } : null);
/** After a refusal for a name, and only then: nothing of the first try is with a parent. The same picture and numbers, with the coach's caption and answers of now. */
export async function sendChanged(id: string, caption: string, ordinary: string[]): Promise<void> {
  const was = refusedOf(all.get(id)); if (!was) return; const job: Job = { ...was.job, caption, ordinary, perhaps: false }; put(id, { written: undefined }); await run(id, job, () => sharePicture(job));
}
/** The same once more. When the words to ask about could not be read, they are read first: a doubtful caption does not go again without an answer. */
export function sendAgain(id: string): void {
  const held = all.get(id), job = held?.job, was = refusedOf(held); if (!job || held.going) return; if (!was) { void sendHeld(job.moment, job.caption, job.ordinary); return; }
  if (was.ask === null) void run(id, job, async () => { const ask = await askAbout(job.moment, job.caption); return !ask || ask.length ? { state: 'failed', why: 'picture.not-shared-name', again: false, ask } : sharePicture(job); });
}
