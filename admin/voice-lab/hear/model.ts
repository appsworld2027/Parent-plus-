// A model from its maker: downloaded once in pieces that are kept, so that a stopped download goes on; used only when its SHA-256 is the one we checked.
import type { LabError } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

export type Model = { /** At a fixed version. */ url: string; bytes: number; sha256: string };
type Box = { match(url: string): Promise<Response | undefined>; put(url: string, r: Response): Promise<void>; delete(url: string): Promise<boolean> };
/** The browser's Cache Storage, or null where it is blocked. */
export type Boxes = { open(name: string): Promise<Box> };
export const BOX = 'voice-lab-models';
export type Got = { ok: true; bytes: Uint8Array } | { ok: false; code: LabError };
export type Fetching = { fetch: typeof fetch; boxes: Boxes | null; signal: AbortSignal; progress?(part: number): void; /** Bytes written to the device at a time. */ piece?: number };

const open = async (boxes: Boxes | null): Promise<Box | null> => { try { return (await boxes?.open(BOX)) ?? null; } catch { return null; } };
const partOf = (m: Model, n: number) => `${m.url}?part=${n}`;
const right = async (m: Model, b: Uint8Array) => b.length === m.bytes && [...new Uint8Array(await crypto.subtle.digest('SHA-256', b as BufferSource))].map(x => x.toString(16).padStart(2, '0')).join('') === m.sha256;
const read = async (box: Box, url: string) => { const r = await box.match(url); return r ? new Uint8Array(await r.arrayBuffer()) : null; };
const dropParts = async (m: Model, box: Box | null) => { for (let n = 0; box && (await box.delete(partOf(m, n))); n++); };

/** Whether it lies on the device whole. Its bytes are checked again each time before they are used. */
export async function isKept(m: Model, boxes: Boxes | null): Promise<boolean> { try { return !!(await (await open(boxes))?.match(m.url)); } catch { return false; } }
export async function forget(m: Model, boxes: Boxes | null): Promise<void> { const box = await open(boxes); await box?.delete(m.url); await dropParts(m, box); }

export async function getModel(m: Model, f: Fetching): Promise<Got> {
  const box = await open(f.boxes), piece = f.piece ?? 4_000_000, no = (code: LabError): Got => ({ ok: false, code: f.signal.aborted ? 'STOPPED' : code });
  if (f.signal.aborted) return no('STOPPED');
  try { const kept = box && (await read(box, m.url)); if (kept) { if (await right(m, kept)) { f.progress?.(1); return { ok: true, bytes: kept }; } await box!.delete(m.url); } } catch { /* unreadable storage: fetch it */ }

  const all = new Uint8Array(m.bytes); let have = 0, parts = 0;
  try { for (let p: Uint8Array | null; box && (p = await read(box, partOf(m, parts))) && have + p.length <= m.bytes; parts++) { all.set(p, have); have += p.length; } } catch { have = parts = 0; }
  const ask = (from: number) => f.fetch(m.url, { credentials: 'omit', signal: f.signal, ...(from ? { headers: { range: `bytes=${from}-` } } : {}) });
  try {
    if (have < m.bytes) {
      let r = have ? await ask(have).catch(() => null) : await ask(0); f.signal.throwIfAborted();
      if (have && r?.status !== 206) { await dropParts(m, box); have = parts = 0; if (!r?.ok) r = await ask(0); }
      if (!r?.ok || !r.body) return no('DOWNLOAD');
      const reader = r.body.getReader(); let saved = have, room = !!box;
      const save = async () => { if (!room || have === saved) return; try { await box!.put(partOf(m, parts), new Response(all.slice(saved, have))); parts++; saved = have; } catch { room = false; await dropParts(m, box); } };
      for (;;) {
        const { done, value } = await reader.read(); if (done) break; f.signal.throwIfAborted();
        if (have + value.length > m.bytes) { void reader.cancel().catch(() => {}); await dropParts(m, box); return no('WRONG_FILE'); }
        all.set(value, have); have += value.length; f.progress?.(have / m.bytes); if (have - saved >= piece) await save();
      }
      if (have < m.bytes) { await save(); return no('DOWNLOAD'); }
    }
  } catch { return no('DOWNLOAD'); }
  if (!(await right(m, all))) { await dropParts(m, box); return no('WRONG_FILE'); }
  // The pieces go first: a phone with little room need not hold the file twice.
  await dropParts(m, box); try { await box?.put(m.url, new Response(all.slice())); } catch { /* no room: it works now and is fetched again next time */ }
  return { ok: true, bytes: all };
}
