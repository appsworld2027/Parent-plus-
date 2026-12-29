// The rules of what stays on this phone: whose it is, how long, and what may never get in. Where it lies is a Shelf: browser.ts (IndexedDB) or memory.ts. Never localStorage, never a cache.
// A row says what is there; the sounds lie beside it, so that a list, a sweep or a sign-out never loads one. Every change is one step: a page that closes in the middle leaves all of it or nothing.

export const DAY_MS = 86_400_000, KEPT_MS = 30 * DAY_MS, UNFINISHED_MS = DAY_MS;
export type PhoneSound = { id: string; blob: Blob; seconds: number };
export type KeptSound = { id: string; seconds: number; name: string; type: string; bytes: number; until: number };
/** With the academy behind it (`review <academy id>`) a coach with two academies has one for each. */
export type DraftSheet = 'record' | 'review' | `record ${string}` | `review ${string}`;
export type Draft<T> = { data: T; sounds: PhoneSound[]; /** When it was begun. */ at: number };
type Part = { id: string; seconds: number; type: string; bytes: number };
/** `at`: when it was kept, the draft was begun, or the coach left ('left': an id and a time, nothing else; it keeps late saves out, also those of another window). `words`: the draft as JSON. */
export type PhoneRow = { key: string; owner: string; kind: 'sound' | 'draft' | 'left'; at: number; name?: string; words?: string; parts: Part[] };
/** A change worked out from the rows as they are: rows and sounds to put, keys to drop. */
export type Change = { put?: PhoneRow[]; drop?: string[]; sounds?: [key: string, bytes: ArrayBuffer][]; dropSounds?: string[] };
export type Shelf = {
  rows(): Promise<PhoneRow[]>; sounds(keys: string[]): Promise<(ArrayBuffer | undefined)[]>;
  /** Asks `work` with the rows of this moment and does what it says in the same step; nobody else can change them between. `work` throws: nothing is done. */
  change(work: (rows: PhoneRow[]) => Change): Promise<void>;
};
export type Why = 'full' | 'blocked' | 'kind' | 'signed-out' | 'failed';
export class PhoneError extends Error { constructor(readonly why: Why, message: string = why) { super(message); this.name = 'PhoneError'; } }

/** Sound and PDF only (V6-GAP-27). */
export const mayStay = (blob: Blob) => /^audio\/|^application\/pdf$/.test(blob.type);
const refuse = (blob: Blob) => { if (!mayStay(blob)) throw new PhoneError('kind', 'Only sound may stay on the phone'); };
/** A file hidden among the words of a draft. */
const holdsFile = (v: unknown): boolean => v instanceof Blob || v instanceof ArrayBuffer || ArrayBuffer.isView(v) || (!!v && typeof v === 'object' && Object.values(v).some(holdsFile)) || (typeof v === 'string' && /data:[\w.+-]+\/[\w.+-]+(;[\w=.+-]+)*,|blob:(https?:|null)/i.test(v));
const wordsOf = (data: unknown) => { try { if (!holdsFile(data)) return JSON.stringify(data ?? null); } catch { /* it leads back into itself */ } throw new PhoneError('kind', 'A draft holds words only'); };
const life = (r: PhoneRow) => (r.kind === 'draft' ? UNFINISHED_MS : KEPT_MS), until = (r: PhoneRow) => r.at + life(r);
const place = (row: string, id: string) => `${row}|${id}`, places = (r: PhoneRow) => r.parts.map(p => place(r.key, p.id));
const away = (rows: PhoneRow[]): Change => ({ drop: rows.map(r => r.key), dropSounds: rows.flatMap(places) });
const bytesOf = async (blob: Blob) => { try { return await blob.arrayBuffer(); } catch { throw new PhoneError('failed', 'The sound could not be read'); } };
/** Nothing can be kept here at all, so there is nothing to find, to ask about or to delete either. */
const blocked = (e: unknown) => e instanceof PhoneError && e.why === 'blocked';

const EVERYBODY = '*';
export function phoneStore(shelf: Shelf, now: () => number = Date.now) {
  const soundKey = (owner: string, id: string) => `sound|${owner}|${id}`, draftKey = (owner: string, sheet: DraftSheet) => `draft|${owner}|${sheet}`;
  /** Who left, seen from this window, and when each coach came. A save of somebody who left is refused, whether it was begun before or after; a mark on the shelf tells the other windows. */
  const gone = new Set<string>(), came = new Map<string, number>(); let line: Promise<unknown> = Promise.resolve();
  const markKey = (owner = EVERYBODY) => `left|${owner}`, mark = (owner?: string): PhoneRow => ({ key: markKey(owner), owner: owner ?? EVERYBODY, kind: 'left', at: now(), parts: [] });
  const isGone = (owner: string) => !owner || gone.has(owner) || (gone.has(EVERYBODY) && !came.has(owner));
  const still = (owner: string, rows: PhoneRow[]) => { if (isGone(owner) || rows.some(r => r.kind === 'left' && (r.owner === owner || r.owner === EVERYBODY) && r.at > (came.get(owner) ?? -1))) throw new PhoneError('signed-out'); };
  /** One save after the other, so the last words win. */
  const inLine = <T,>(work: () => Promise<T>): Promise<T> => { const run = line.then(work); line = run.catch(() => undefined); return run; };
  const read = async <T,>(work: () => Promise<T>, none: T): Promise<T> => { try { return await work(); } catch { return none; } };
  const find = async (key: string, owner: string) => { const r = (await shelf.rows()).find(x => x.key === key); return r && r.owner === owner && now() < until(r) ? r : null; };
  const blobs = async (r: PhoneRow) => { const all = await shelf.sounds(places(r)); return r.parts.flatMap((p, i) => (all[i] ? [{ id: p.id, seconds: p.seconds, blob: new Blob([all[i]!], { type: p.type }) }] : [])); };
  const drop = (key: string) => shelf.change(rows => away(rows.filter(r => r.key === key))).catch(e => { if (!blocked(e)) throw e; });
  const store = {
    async keep(owner: string, id: string, blob: Blob, seconds: number, name = '') {
      const key = soundKey(owner, id); still(owner, []); refuse(blob); const bytes = await bytesOf(blob);
      await shelf.change(rows => { still(owner, rows); return { put: [{ key, owner, kind: 'sound', at: now(), name, parts: [{ id, seconds, type: blob.type, bytes: bytes.byteLength }] }], sounds: [[place(key, id), bytes]] }; });
    },
    sound: (owner: string, id: string) => read(async () => { const r = await find(soundKey(owner, id), owner), s = r && (await blobs(r))[0]; return r && s ? { blob: s.blob, seconds: s.seconds, name: r.name ?? '', until: until(r) } : null; }, null),
    kept: (owner: string) => read(async (): Promise<KeptSound[]> => (await shelf.rows()).filter(r => r.kind === 'sound' && r.owner === owner && now() < until(r)).sort((a, b) => b.at - a.at).map(r => ({ ...r.parts[0]!, name: r.name ?? '', until: until(r) })), []),
    remove: (owner: string, id: string) => drop(soundKey(owner, id)),
    /** `begun`: a draft that moves to another place keeps its own 24 hours. It can never make them longer. */
    async saveDraft(owner: string, sheet: DraftSheet, data: unknown, sounds: PhoneSound[], begun = Infinity) {
      const key = draftKey(owner, sheet); still(owner, []); if (now() - begun >= UNFINISHED_MS) throw new PhoneError('failed', 'Its 24 hours are over'); sounds.forEach(s => refuse(s.blob)); const words = wordsOf(data);
      await inLine(async () => {
        // A recording that went on under the same id is longer, so it is written again.
        const was = await find(key, owner), there = new Set(was?.parts.filter(p => sounds.some(s => s.id === p.id && s.blob.size === p.bytes)).map(p => p.id)), fresh = new Map(await Promise.all(sounds.filter(s => !there.has(s.id)).map(async s => [s.id, await bytesOf(s.blob)] as const)));
        await shelf.change(rows => {
          still(owner, rows); const old = rows.find(r => r.key === key), alive = old && now() < until(old) ? old : null, held = new Map(alive?.parts.map(p => [p.id, p]));
          // Another window dropped the draft between: its sounds are gone with it, so this save cannot stand on them.
          const parts = sounds.map(s => { const bytes = fresh.get(s.id); if (!bytes && !held.has(s.id)) throw new PhoneError('failed', 'The draft changed meanwhile'); return { id: s.id, seconds: s.seconds, type: s.blob.type, bytes: bytes?.byteLength ?? held.get(s.id)!.bytes }; });
          return { put: [{ key, owner, kind: 'draft', at: Math.min(alive?.at ?? now(), begun, now()), words, parts }], sounds: [...fresh].map(([id, b]) => [place(key, id), b]), dropSounds: old?.parts.filter(p => !sounds.some(s => s.id === p.id)).map(p => place(key, p.id)) ?? [] };
        });
      });
    },
    draft: <T,>(owner: string, sheet: DraftSheet) => read(async (): Promise<Draft<T> | null> => { const r = await find(draftKey(owner, sheet), owner); return r ? { data: JSON.parse(r.words ?? 'null') as T, sounds: await blobs(r), at: r.at } : null; }, null),
    /** The same, but throws when the store could not be read: that is not the same as "nothing there", and nobody may write over what could not be read (QA-DEF-15112). Null: nothing there, no store at all, or words nobody can read any more. */
    async readDraft(owner: string, sheet: DraftSheet): Promise<Draft<unknown> | null> { const w = await store.readWords(owner, sheet); return w && { data: w.data, sounds: await blobs(w.row), at: w.row.at }; },
    /** Its words without its sounds, for whoever only asks which one it is. Throws in the same way. */
    async readWords(owner: string, sheet: DraftSheet): Promise<{ data: unknown; row: PhoneRow } | null> {
      try { const row = await find(draftKey(owner, sheet), owner); if (!row) return null; try { return { data: JSON.parse(row.words ?? 'null'), row }; } catch { return null; } } catch (e) { if (blocked(e)) return null; throw e; }
    },
    /** After the saves that were begun before it, so none of them brings the draft back. */
    dropDraft: (owner: string, sheet: DraftSheet) => inLine(() => drop(draftKey(owner, sheet))),
    /** Is a sound or a draft here that signing out would delete? Throws when that cannot be read: then the coach is asked. */
    async any(owner?: string) { try { return (await shelf.rows()).some(r => r.kind !== 'left' && (!owner || r.owner === owner) && now() < until(r)); } catch (e) { if (blocked(e)) return false; throw e; } },
    /** The store of this phone answers now. False: a private window, the phone's app, or it cannot be read, so "not here" may not be said as if it were known. */
    can: () => read(async () => { await shelf.rows(); return true; }, false),
    /** Signed out: this coach's, or everybody's. Nothing of theirs gets in any more until they come again. Throws when something may still be there. */
    async wipe(owner?: string) { gone.add(owner ?? EVERYBODY); if (owner) came.delete(owner); else came.clear(); await shelf.change(rows => ({ ...away(rows.filter(r => r.kind !== 'left' && (!owner || r.owner === owner))), put: [mark(owner)] })).catch(e => { if (!blocked(e)) throw e; }); },
    /** This coach signed in, in this window. Asks nothing of the phone. */
    arrive(owner: string) { gone.delete(owner); came.set(owner, now()); },
    /** This coach signed in: what another one left on this phone goes. */
    async only(owner: string) { await shelf.change(rows => away(rows.filter(r => (r.kind === 'left' ? r.owner === owner && r.at <= (came.get(owner) ?? -1) : r.owner !== owner)))).catch(e => { if (!blocked(e)) throw e; }); },
    /** Deletes what ran out, whoever's it is, and answers when the next one does. A phone whose clock stood too late when it was kept: the time counts from now. */
    sweep: () => read(async () => {
      const time = now(), over = (r: PhoneRow) => time >= until(r), wrong = (r: PhoneRow) => r.at > time; let rows = await shelf.rows();
      if (rows.some(r => over(r) || wrong(r))) { await shelf.change(all => ({ ...away(all.filter(over)), put: all.filter(wrong).map(r => ({ ...r, at: time })) })); rows = await shelf.rows(); }
      return rows.length ? Math.min(...rows.map(until)) : null;
    }, null),
    of: (owner: string) => ({
      keep: (id: string, blob: Blob, seconds: number, name?: string) => store.keep(owner, id, blob, seconds, name), sound: (id: string) => store.sound(owner, id), kept: () => store.kept(owner), remove: (id: string) => store.remove(owner, id),
      saveDraft: (sheet: DraftSheet, data: unknown, sounds: PhoneSound[], begun?: number) => store.saveDraft(owner, sheet, data, sounds, begun), draft: <T,>(sheet: DraftSheet) => store.draft<T>(owner, sheet), dropDraft: (sheet: DraftSheet) => store.dropDraft(owner, sheet), can: store.can,
    }),
  };
  return store;
}
export type OnePhone = ReturnType<ReturnType<typeof phoneStore>['of']>;
