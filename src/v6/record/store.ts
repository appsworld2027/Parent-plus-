// What stays on this phone (10-V6.6-CHANGES section 5, V6-R-77): the sound a coach kept (or a PDF they chose) for 30 days, and one unfinished draft of each sheet for 24 hours. One IndexedDB store, the only one of the app.
// A video or a photo is refused here, so that none can get in by mistake. Each row belongs to one coach; nobody else reads it, and signing out deletes it. Never in localStorage or a cache.

export const DAY_MS = 86_400_000, KEPT_MS = 30 * DAY_MS, UNFINISHED_MS = DAY_MS;
export type PhoneSound = { id: string; blob: Blob; seconds: number };
/** `at`: when it was kept, or the draft was begun. */
export type PhoneRow = { key: string; owner: string; kind: 'sound' | 'draft'; at: number; blob?: Blob; seconds?: number; data?: unknown; sounds?: PhoneSound[] };
export type Rows = { get(key: string): Promise<PhoneRow | undefined>; put(row: PhoneRow): Promise<void>; drop(keys: string[]): Promise<void>; list(): Promise<PhoneRow[]> };
/** The review has one for each academy, so that beginning one never deletes the other's. */
export type DraftSheet = 'record' | 'review' | `review ${string}`;

/** Sound and PDF only (V6-GAP-27). */
export const mayStay = (blob: Blob) => /^audio\/|^application\/pdf$/.test(blob.type);
const refuse = (blob: Blob) => { if (!mayStay(blob)) throw new Error('Only sound may stay on the phone'); };
/** A file hidden among the words of a draft. */
const holdsFile = (v: unknown): boolean => v instanceof Blob || v instanceof ArrayBuffer || ArrayBuffer.isView(v) || (Array.isArray(v) ? v.some(holdsFile) : !!v && typeof v === 'object' && Object.values(v).some(holdsFile)) || (typeof v === 'string' && /^(data|blob):/.test(v));
const until = (r: PhoneRow) => r.at + (r.kind === 'draft' ? UNFINISHED_MS : KEPT_MS);

export function phoneStore(open: () => Rows, now: () => number = Date.now) {
  const sound = (owner: string, id: string) => `sound|${owner}|${id}`, draft = (owner: string, sheet: DraftSheet) => `draft|${owner}|${sheet}`;
  /** Reading never stops a screen: a phone without the store has nothing in it. */
  const read = async <T,>(f: (rows: Rows) => Promise<T>, none: T): Promise<T> => { try { return await f(open()); } catch { return none; } };
  const alive = async (rows: Rows, key: string) => { const r = await rows.get(key); if (!r) return null; if (now() >= until(r)) { await rows.drop([key]); return null; } return r; };
  return {
    /** Throws when it could not be kept: then the sheet says so and nothing is saved without the coach knowing. */
    async keep(owner: string, id: string, blob: Blob, seconds: number) { refuse(blob); await open().put({ key: sound(owner, id), owner, kind: 'sound', at: now(), blob, seconds }); },
    sound: (owner: string, id: string) => read(async rows => { const r = await alive(rows, sound(owner, id)); return r?.blob ? { blob: r.blob, seconds: r.seconds ?? 0, until: until(r) } : null; }, null),
    /** Throws when it could not be deleted. */
    async remove(owner: string, id: string) { await open().drop([sound(owner, id)]); },
    /** The words of an unfinished sheet, and its sounds. 24 hours from when it was begun. */
    async saveDraft(owner: string, sheet: DraftSheet, data: unknown, sounds: PhoneSound[]) {
      sounds.forEach(s => refuse(s.blob)); if (holdsFile(data)) throw new Error('A draft holds words only');
      const rows = open(), key = draft(owner, sheet), was = await rows.get(key), at = was && now() < until(was) ? was.at : now(); await rows.put({ key, owner, kind: 'draft', at, data, sounds });
    },
    draft: <T,>(owner: string, sheet: DraftSheet) => read(async rows => { const r = await alive(rows, draft(owner, sheet)); return r ? { data: r.data as T, sounds: r.sounds ?? [], at: r.at } : null; }, null),
    async dropDraft(owner: string, sheet: DraftSheet) { await open().drop([draft(owner, sheet)]); },
    /** What ran out is deleted, whoever kept it. Asked when the app opens and once an hour while it is open. */
    sweep: () => read(async rows => { const old = (await rows.list()).filter(r => now() >= until(r)); if (old.length) await rows.drop(old.map(r => r.key)); }, undefined),
    /** Is a sound or a draft here that signing out would delete? */
    any: (owner?: string) => read(async rows => (await rows.list()).some(r => (!owner || r.owner === owner) && now() < until(r)), false),
    wipe: (owner?: string) => read(async rows => { const mine = (await rows.list()).filter(r => !owner || r.owner === owner); if (mine.length) await rows.drop(mine.map(r => r.key)); }, undefined),
  };
}

const NAME = 'coachplus-on-this-phone', TABLE = 'rows';
/** The browser's own store. A phone's app has none yet, so there nothing can be kept. */
function browserRows(): Rows {
  if (typeof indexedDB === 'undefined') throw new Error('no store');
  const work = async <T,>(mode: IDBTransactionMode, f: (t: IDBObjectStore) => IDBRequest<T> | void): Promise<T> => {
    const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore(TABLE, { keyPath: 'key' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error ?? new Error('busy')); });
    try { return await new Promise<T>((ok, no) => { const t = db.transaction(TABLE, mode), q = f(t.objectStore(TABLE)); t.oncomplete = () => ok(q?.result as T); t.onerror = t.onabort = () => no(t.error ?? new Error('not kept')); }); } finally { db.close(); }
  };
  return { get: key => work('readonly', t => t.get(key)), put: async row => { await work('readwrite', t => t.put(row)); }, drop: async keys => { await work<void>('readwrite', t => { keys.forEach(k => t.delete(k)); }); }, list: () => work('readonly', t => t.getAll()) };
}
export const onThisPhone = phoneStore(browserRows);
