// The one place on the device where the lab keeps recordings, transcripts and feedback: the browser's own database. Nothing here goes to a server.
// Sound stands as rows of plain samples, written while somebody talks, so a crash loses only the row that was open (CONTRACT.md section 8).
import type { LabError } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { LAB } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Store, Tables } from './tab.ts';
import { toWav } from './wav.ts';

/** A failure with its word of LAB_ERRORS. */
export class LabFault extends Error { constructor(readonly code: LabError) { super(code); this.name = 'LabFault'; } }
export type DeviceStore = Store & {
  /** Adds the sound of a running recording. `n` counts 0, 1, 2. Throws LabFault NO_ROOM when the phone is full; what was written before stays. */ addPiece(recording: string, n: number, samples: Int16Array): Promise<void>;
  /** Seconds of sound kept for a recording. */ seconds(recording: string): Promise<number>; /** Number of sound rows of all recordings. */ pieces(): Promise<number>; close(): void;
};
type Name = keyof Tables | 'pieces';
const TABLES: readonly Name[] = ['recordings', 'transcripts', 'feedback', 'pieces'];
const got = <T>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const piecesOf = (id: string) => IDBKeyRange.bound([id, 0], [id, Infinity]);

export function openStore(name = 'voice-lab', idb: IDBFactory = indexedDB): DeviceStore {
  let opening: Promise<IDBDatabase> | null = null;
  const db = () => opening ??= new Promise<IDBDatabase>((ok, no) => {
    const q = idb.open(name, 1);
    q.onupgradeneeded = () => { const d = q.result; d.createObjectStore('recordings', { keyPath: 'id' }); d.createObjectStore('transcripts', { keyPath: 'id' }).createIndex('of', 'recording'); d.createObjectStore('feedback', { keyPath: 'id' }).createIndex('of', 'transcript'); d.createObjectStore('pieces', { keyPath: ['recording', 'n'] }); };
    q.onsuccess = () => { const d = q.result; d.onversionchange = () => { d.close(); opening = null; }; d.onclose = () => { opening = null; }; ok(d); }; q.onerror = () => { opening = null; no(q.error); };
  });
  /** One step that is done whole or not at all. The promise ends when it is really written. */
  async function step<T>(mode: IDBTransactionMode, names: readonly Name[], run: (at: (n: Name) => IDBObjectStore) => Promise<T>): Promise<T> {
    const start = async () => { const d = await db(); try { return d.transaction(names as Name[], mode); } catch (e) { if ((e as Error).name !== 'InvalidStateError') throw e; opening = null; return (await db()).transaction(names as Name[], mode); /* Safari drops the line to a page that slept */ } };
    const t = await start(), done = new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error); });
    try { const out = await Promise.all([run(n => t.objectStore(n)).catch(e => { try { t.abort(); } catch { /* it has ended */ } throw e; }), done]); return out[0]; }
    catch (e) { if ((e as Error | null)?.name === 'QuotaExceededError' || t.error?.name === 'QuotaExceededError') throw new LabFault('NO_ROOM'); throw e; }
  }
  const dropFeedback = async (at: (n: Name) => IDBObjectStore, transcript: string) => { for (const k of await got(at('feedback').index('of').getAllKeys(transcript))) at('feedback').delete(k); };
  const rows = (id: string) => step('readonly', ['pieces'], at => got(at('pieces').getAll(piecesOf(id)))) as Promise<{ samples: Int16Array }[]>;
  return {
    // A run that ends after its recording was deleted leaves nothing behind: its row is not written.
    put: (table, row) => step('readwrite', ['recordings', 'transcripts', 'feedback'], async at => {
      const of = table === 'transcripts' ? at('recordings').getKey((row as Tables['transcripts']).recording) : table === 'feedback' ? at('transcripts').getKey((row as Tables['feedback']).transcript) : null;
      if (of && (await got(of)) === undefined) return; await got(at(table).put(row));
    }),
    get: (table, id) => step('readonly', [table], async at => (await got(at(table).get(id))) ?? null),
    change: (table, id, to) => step('readwrite', [table], async at => { const now = await got(at(table).get(id)); if (now === undefined) return null; const row = to(now); await got(at(table).put(row)); return row; }),
    all: table => step('readonly', [table], async at => ((await got(at(table).getAll())) as Tables[typeof table][]).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))),
    async sound(id) { const list = await rows(id), all = new Int16Array(list.reduce((n, r) => n + r.samples.length, 0)); let i = 0; for (const r of list) { all.set(r.samples, i); i += r.samples.length; } return toWav(all); },
    remove: (table, id) => step('readwrite', TABLES, async at => {
      at(table).delete(id); if (table === 'transcripts') await dropFeedback(at, id); if (table !== 'recordings') return; at('pieces').delete(piecesOf(id));
      for (const k of await got(at('transcripts').index('of').getAllKeys(id))) { at('transcripts').delete(k); await dropFeedback(at, String(k)); }
    }),
    clear: () => step('readwrite', TABLES, async at => { for (const n of TABLES) at(n).clear(); }),
    addPiece: (recording, n, samples) => step('readwrite', ['recordings', 'pieces'], async at => { if ((await got(at('recordings').getKey(recording))) === undefined) return; await got(at('pieces').put({ recording, n, samples })); }),
    async seconds(id) { return (await rows(id)).reduce((n, r) => n + r.samples.length, 0) / LAB.rate; },
    pieces: () => step('readonly', ['pieces'], at => got(at('pieces').count())),
    close() { void opening?.then(d => d.close()); opening = null; },
  };
}
