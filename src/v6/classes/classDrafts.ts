// Taps on a register that is not finished yet, one draft per class, and the list of classes that have one: a phone's secure store cannot be searched, and signing out must find them all (SO-01).
import type { StorageDriver } from '../../auth/storage';
import { ATTENDANCE_DRAFT_KEY, createAttendanceDrafts } from '../../classes/drafts';
import type { AttendanceDraft, Marks } from '../../classes/model';

const LIST = `${ATTENDANCE_DRAFT_KEY}.classes`;
export function createClassDrafts(store: StorageDriver) {
  let queue: Promise<unknown> = Promise.resolve();
  const next = <T,>(work: () => Promise<T>): Promise<T> => { const run = queue.then(work); queue = run.catch(() => undefined); return run; };
  const one = (session: string) => createAttendanceDrafts({ getItem: k => store.getItem(`${k}.${session}`), setItem: (k, v) => store.setItem(`${k}.${session}`, v), removeItem: k => store.removeItem(`${k}.${session}`) });
  const list = async (): Promise<string[] | null> => { try { const v = JSON.parse(await store.getItem(LIST) ?? '[]') as unknown; return Array.isArray(v) ? v.filter(x => typeof x === 'string') : null; } catch { return null; } };
  const keep = (ids: string[]) => (ids.length ? store.setItem(LIST, JSON.stringify(ids)) : store.removeItem(LIST));
  const mine = async (id: string, owner?: string) => { const d = await one(id).read(); return !owner || !d || d.owner === owner; };
  return {
    read: (session: string) => next(() => one(session).read()),
    // On the list first: a draft that is not on it could never be found again.
    save: (draft: AttendanceDraft) => next(async () => { const ids = await list() ?? []; if (!ids.includes(draft.session)) await keep([...ids, draft.session]); await one(draft.session).save(draft); }),
    clear: (session: string) => next(async () => { await one(session).clear(); await keep((await list() ?? []).filter(x => x !== session)); }),
    /** Has this coach a register that is not finished? A list or draft that cannot be read counts as yes. */
    any: (owner?: string) => next(async () => { try { const ids = await list(); if (!ids) return true; for (const id of ids) if (await mine(id, owner)) return true; return false; } catch { return true; } }),
    /** Signing out: this coach's own. */
    wipe: (owner?: string) => next(async () => { const left: string[] = []; for (const id of await list() ?? []) if (await mine(id, owner)) await one(id).clear(); else left.push(id); await keep(left); }),
  };
}
/** The taps of a kept draft that may still be shown: when the class was saved or corrected since, a child who has a saved mark keeps that one. */
export const tapsOf = (kept: AttendanceDraft, revision: number, saved: Marks): Marks => (kept.revision === revision ? kept.marks : Object.fromEntries(Object.entries(kept.marks).filter(([id]) => !saved[id])));
