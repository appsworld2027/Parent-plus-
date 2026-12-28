// The browser's own store (IndexedDB), the only one of the app. Two tables of one store: what is there, and the sounds. The sounds lie there as plain bytes: Safari loses or refuses files kept as they are.
// The phone's app has no such store yet, and a private window may have none: then nothing is kept, and whoever asks hears 'blocked'.
import { PhoneError, type PhoneRow, type Shelf } from './store';

export const NAME = 'coachplus-on-this-phone';
const ROWS = 'rows', SOUNDS = 'sounds', PATIENCE = 8_000, /** A long sound on a slow phone. */ WRITING = 20_000;
const reason = (e: unknown): PhoneError => {
  if (e instanceof PhoneError) return e; const name = (e as { name?: string } | null)?.name ?? '', text = String((e as { message?: string } | null)?.message ?? name);
  return new PhoneError(name === 'QuotaExceededError' ? 'full' : 'failed', text);
};
const open = () => new Promise<IDBDatabase>((ok, no) => {
  let request: IDBOpenDBRequest, late = false; const none = (e?: unknown) => no(new PhoneError((e as { name?: string } | null)?.name === 'QuotaExceededError' ? 'full' : 'blocked', String((e as { message?: string } | null)?.message ?? 'no store')));
  try { if (typeof indexedDB === 'undefined' || !indexedDB) return none(); request = indexedDB.open(NAME, 1); } catch (e) { return none(e); }
  // Safari sometimes never answers. A screen must not wait for that.
  const timer = setTimeout(() => { late = true; no(new PhoneError('failed', 'no answer')); }, PATIENCE);
  request.onupgradeneeded = () => { request.result.createObjectStore(ROWS, { keyPath: 'key' }); request.result.createObjectStore(SOUNDS); };
  request.onsuccess = () => { clearTimeout(timer); const db = request.result; if (late) return db.close(); db.onversionchange = () => db.close(); ok(db); };
  request.onerror = () => { clearTimeout(timer); const e = request.error; if (e?.name === 'InvalidStateError' || e?.name === 'SecurityError' || e?.name === 'NotSupportedError') none(e); else no(reason(e)); };
});
/** One step over both tables. It counts as done only when the browser says that all of it is written. */
async function step<T>(mode: IDBTransactionMode, work: (rows: IDBObjectStore, sounds: IDBObjectStore, done: (value: T) => void, fail: (e: unknown) => void) => void): Promise<T> {
  const db = await open(); let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<T>((ok, no) => {
      const t = db.transaction([ROWS, SOUNDS], mode, { durability: 'strict' }); let value: T, why: unknown;
      t.oncomplete = () => ok(value); t.onabort = () => no(reason(why ?? t.error));
      const fail = (e: unknown) => { why ??= e; try { t.abort(); } catch { /* it is over already: it says itself how it ended */ return; } no(reason(why)); };
      // A page the phone had put to sleep may never hear the end. What is given up is undone, so "not kept" stays true.
      timer = setTimeout(() => fail(new PhoneError('failed', 'no end')), mode === 'readonly' ? PATIENCE : WRITING);
      try { work(t.objectStore(ROWS), t.objectStore(SOUNDS), v => { value = v; }, fail); } catch (e) { fail(e); }
    });
  } catch (e) { throw reason(e); } finally { clearTimeout(timer); db.close(); }
}
export const browserShelf = (): Shelf => ({
  rows: () => step<PhoneRow[]>('readonly', (rows, _, done) => { const q = rows.getAll(); q.onsuccess = () => done(q.result as PhoneRow[]); }),
  sounds: keys => step<(ArrayBuffer | undefined)[]>('readonly', (_, sounds, done) => { const out: (ArrayBuffer | undefined)[] = keys.map(() => undefined); done(out); keys.forEach((k, i) => { const q = sounds.get(k); q.onsuccess = () => { out[i] = q.result as ArrayBuffer | undefined; }; }); }),
  change: work => step<void>('readwrite', (rows, sounds, _, fail) => { const q = rows.getAll(); q.onsuccess = () => { try { const c = work(q.result as PhoneRow[]); c.drop?.forEach(k => rows.delete(k)); c.dropSounds?.forEach(k => sounds.delete(k)); c.put?.forEach(r => rows.put(r)); c.sounds?.forEach(([k, b]) => sounds.put(b, k)); } catch (e) { fail(e); } }; }),
});
