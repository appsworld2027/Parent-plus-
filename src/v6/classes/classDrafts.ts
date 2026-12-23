// Taps on a register that is not finished yet, one draft per class, and the list of classes that have one: a phone's secure store cannot be searched, and signing out must find them all (SO-01).
import type { StorageDriver } from '../../auth/storage';
import { ATTENDANCE_DRAFT_KEY, createAttendanceDrafts } from '../../classes/drafts';
import type { AttendanceDraft } from '../../classes/model';

const LIST = `${ATTENDANCE_DRAFT_KEY}.classes`;
export function createClassDrafts(store: StorageDriver) {
  let queue: Promise<unknown> = Promise.resolve();
  const next = <T,>(work: () => Promise<T>): Promise<T> => { const run = queue.then(work); queue = run.catch(() => undefined); return run; };
  const one = (session: string) => createAttendanceDrafts({ getItem: k => store.getItem(`${k}.${session}`), setItem: (k, v) => store.setItem(`${k}.${session}`, v), removeItem: k => store.removeItem(`${k}.${session}`) });
  const list = async (): Promise<string[]> => { try { const v = JSON.parse(await store.getItem(LIST) ?? '[]') as unknown; return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; } };
  const keep = (ids: string[]) => (ids.length ? store.setItem(LIST, JSON.stringify(ids)) : store.removeItem(LIST));
  return {
    read: (session: string) => next(() => one(session).read()),
    // On the list first: a draft that is not on it could never be found again.
    save: (draft: AttendanceDraft) => next(async () => { const ids = await list(); if (!ids.includes(draft.session)) await keep([...ids, draft.session]); await one(draft.session).save(draft); }),
    clear: (session: string) => next(async () => { await one(session).clear(); await keep((await list()).filter(x => x !== session)); }),
    any: () => next(async () => (await list()).length > 0),
    wipe: () => next(async () => { for (const id of await list()) await one(id).clear(); await store.removeItem(LIST); }),
  };
}
