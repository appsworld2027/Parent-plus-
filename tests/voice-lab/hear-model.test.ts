// The model comes once, goes on after a stop, and is used only when it is the file we checked (VL-B-11).
import { createHash } from 'node:crypto';
import { beforeEach, expect, it } from 'vitest';
import { forget, getModel, isKept, type Boxes, type Model } from '../../admin/voice-lab/hear/model';

const bytes = Uint8Array.from({ length: 10_000 }, (_, i) => (i * 7) % 251), model: Model = { url: 'https://maker.test/model.cact', bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
function boxes(full = false): Boxes & { inside: Map<string, Uint8Array> } {
  const inside = new Map<string, Uint8Array>();
  return { inside, open: async () => ({ match: async u => (inside.has(u) ? new Response(inside.get(u)!.slice()) : undefined), put: async (u, r) => { if (full) throw new DOMException('full', 'QuotaExceededError'); inside.set(u, new Uint8Array(await r.arrayBuffer())); }, delete: async u => inside.delete(u) }) };
}
type Asked = { range: string | null; credentials?: string };
/** Gives the file in pieces of 1000; breaks off after `most` bytes; with `parts` it understands "from here on". */
const maker = (file: Uint8Array, o: { most?: number; parts?: boolean; status?: number } = {}, asked: Asked[] = []) => (async (_u: string, init: RequestInit) => {
  const range = new Headers(init.headers).get('range'); asked.push({ range, credentials: init.credentials }); if (o.status) return new Response('', { status: o.status });
  const from = o.parts && range ? Number(/bytes=(\d+)-/.exec(range)![1]) : 0; let at = from; const end = Math.min(file.length, from + (o.most ?? Infinity));
  return new Response(new ReadableStream({ pull(c) { init.signal?.throwIfAborted(); if (at >= end) { if (end < file.length) c.error(new TypeError('cut off')); else c.close(); return; } c.enqueue(file.slice(at, at + 1000)); at += 1000; } }), { status: from ? 206 : 200, headers: from ? { 'content-range': `bytes ${from}-${file.length - 1}/${file.length}` } : {} });
}) as unknown as typeof fetch;
let box: ReturnType<typeof boxes>; const never = new AbortController().signal;
const get = (f: typeof fetch, more: Partial<Parameters<typeof getModel>[1]> = {}) => getModel(model, { fetch: f, boxes: box, signal: never, piece: 2000, ...more });
beforeEach(() => { box = boxes(); });

it('downloads once with progress, then never asks again', async () => {
  const seen: number[] = [], asked: Asked[] = []; expect(await isKept(model, box)).toBe(false);
  const r = await get(maker(bytes, {}, asked), { progress: p => seen.push(p) }); expect(r.ok && r.bytes).toEqual(bytes);
  expect(seen[0]).toBeLessThan(0.3); expect(seen.at(-1)).toBe(1); expect([...seen].sort((a, b) => a - b)).toEqual(seen); expect(asked).toEqual([{ range: null, credentials: 'omit' }]);
  expect(await isKept(model, box)).toBe(true); const again = await get(maker(bytes, {}, asked)); expect(again.ok && again.bytes).toEqual(bytes); expect(asked).toHaveLength(1); expect(box.inside.size).toBe(1);
});
it('goes on where it was cut off', async () => {
  expect(await get(maker(bytes, { most: 5000, parts: true }))).toEqual({ ok: false, code: 'DOWNLOAD' }); expect(await isKept(model, box)).toBe(false);
  const asked: Asked[] = [], r = await get(maker(bytes, { parts: true }, asked)); expect(asked[0].range).toBe('bytes=4000-'); expect(r.ok && r.bytes).toEqual(bytes); expect(box.inside.size).toBe(1);
});
it('begins again when the maker cannot go on in the middle', async () => {
  await get(maker(bytes, { most: 5000 })); const r = await get(maker(bytes)); expect(r.ok && r.bytes).toEqual(bytes);
});
it('begins again when asking for the rest is refused', async () => {
  await get(maker(bytes, { most: 5000 })); const whole = maker(bytes);
  const r = await get(((u: string, i: RequestInit) => (new Headers(i.headers).has('range') ? Promise.reject(new TypeError('refused')) : whole(u, i))) as typeof fetch); expect(r.ok && r.bytes).toEqual(bytes);
});
it('refuses another file and keeps nothing of it', async () => {
  const other = bytes.slice(); other[5000] ^= 1; expect(await get(maker(other))).toEqual({ ok: false, code: 'WRONG_FILE' }); expect(box.inside.size).toBe(0);
  expect(await get(maker(bytes.slice(0, 9000)))).toEqual({ ok: false, code: 'DOWNLOAD' }); expect(await get(maker(new Uint8Array(20_000)))).toEqual({ ok: false, code: 'WRONG_FILE' }); expect(box.inside.size).toBe(0);
});
it('a kept file that has changed is not used, and is fetched again', async () => {
  await get(maker(bytes)); const [at] = box.inside.keys(); box.inside.get(at)![3] ^= 1; const asked: Asked[] = [], r = await get(maker(bytes, {}, asked)); expect(asked).toHaveLength(1); expect(r.ok && r.bytes).toEqual(bytes);
});
it('works without room or storage; it is then not kept', async () => {
  box = boxes(true); const r = await get(maker(bytes)); expect(r.ok && r.bytes).toEqual(bytes); expect(await isKept(model, box)).toBe(false);
  const without = await getModel(model, { fetch: maker(bytes), boxes: null, signal: never }); expect(without.ok).toBe(true); expect(await isKept(model, null)).toBe(false);
});
it('stopped, refused, offline: said plainly', async () => {
  const stop = new AbortController(); stop.abort(); expect(await get(maker(bytes), { signal: stop.signal })).toEqual({ ok: false, code: 'STOPPED' });
  expect(await get(maker(bytes, { status: 429 }))).toEqual({ ok: false, code: 'DOWNLOAD' }); expect(await get((() => Promise.reject(new TypeError('no net'))) as unknown as typeof fetch)).toEqual({ ok: false, code: 'DOWNLOAD' });
});
it('can be forgotten', async () => { await get(maker(bytes)); await forget(model, box); expect(box.inside.size).toBe(0); });
