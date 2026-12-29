// The picture that may go to a parent, by the recording it comes from, and what became of sending it. In memory only and never in the coach's unfinished draft: gone when the check step or "Saved" closes.
import { useSyncExternalStore } from 'react';
import { newId } from '../students/newId';
import type { Picture } from './jpeg';
import type { MomentForShare } from './model';
import { sharePicture, type ShareResult } from './service';
import { seen } from '../shell/seen';
import { sharesChanged } from './shares';

type Job = { moment: MomentForShare; bytes: Uint8Array; caption: string; ordinary: string[]; ids: { media: string; share: string }; still: () => boolean; /** An answer of the last step was lost once: the parent may have it. */ perhaps?: boolean };
type Held = { picture?: Picture; job?: Job; going?: Promise<ShareResult>; result?: ShareResult | 'sending' };
const all = new Map<string, Held>(), hearing = new Set<() => void>();
const put = (id: string, more: Partial<Held>) => { all.set(id, { ...all.get(id), ...more }); hearing.forEach(h => h()); };
export const heldOf = (id: string): Held | undefined => all.get(id);
export const useHeld = (id: string): Held | undefined => useSyncExternalStore(h => { hearing.add(h); return () => { hearing.delete(h); }; }, () => all.get(id), () => all.get(id));
export function setPicture(id: string, picture: Picture) { const was = all.get(id)?.picture; put(id, { picture }); if (was) URL.revokeObjectURL(was.url); }
export function drop(id: string) { const was = all.get(id); if (!was) return; all.delete(id); hearing.forEach(h => h()); if (was.picture) URL.revokeObjectURL(was.picture.url); }
/** The check step closed: what is being sent, or was, stays for the line under "Saved". */
export const dropUnsent = (id: string) => { if (!all.get(id)?.job) drop(id); };

/** Signed out, or another coach. */
let turn = 0; seen.onForget(() => { turn++; [...all.keys()].forEach(drop); });

/** Sends it once, also when asked twice. Tried again, it is the very same picture, words and numbers. */
export async function sendHeld(moment: MomentForShare, caption: string, ordinary: string[]): Promise<ShareResult | null> {
  const id = moment.id, held = all.get(id); if (held?.going) return held.going; const bytes = held?.picture?.bytes; if (!held || (!held.job && !bytes)) return null;
  const mine = turn, job: Job = held.job ?? { moment, bytes: bytes!, caption, ordinary, ids: { media: newId(), share: newId() }, still: () => turn === mine }, going = sharePicture(job); put(id, { job, going, result: 'sending' });
  let result = await going; if (result.state === 'unknown') job.perhaps = true; else if (result.state === 'failed' && result.again && job.perhaps) result = { state: 'unknown' };
  if (result.state !== 'failed' && turn === mine) sharesChanged();
  if (all.get(id)?.job === job) put(id, { result, going: result.state === 'shared' ? going : undefined }); return result;
}
export const sendAgain = (id: string) => { const job = all.get(id)?.job; if (job) void sendHeld(job.moment, job.caption, job.ordinary); };
