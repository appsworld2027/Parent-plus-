// IndicConformer Hindi on the phone: the cuts, the words, its worker and its memory, with a stand-in for the engine program (the real one is tried by hand, CI never fetches the model).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { openConformer, piecesOf, type Runtime } from '../../admin/voice-lab/hear/conformer';
import { indic, INDIC } from '../../admin/voice-lab/hear/indic';
import type { Boxes } from '../../admin/voice-lab/hear/model';
import type { Port } from '../../admin/voice-lab/hear/phone';
import { serve, type FromWorker, type Tools } from '../../admin/voice-lab/hear/serve';
import { spoken, tone } from './hear-sounds';

const S = 16_000, sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex'), input = (sound = spoken([[1, 0.3]])) => ({ sound, language: 'hi' as const, names: ['Mira'] }), how = (signal = new AbortController().signal) => ({ signal });

it('the program and the engine are the ones we checked, unchanged, with licence and notice; model and words come from a fixed version', () => {
  const at = 'public/admin/voice/onnx/', file = (f: string) => readFileSync(at + f);
  expect(sha(file('ort.wasm.bundle.min.js'))).toBe('51bd7168175767324ab0acfcfc4ca94a096a3826e3ebac9ccc4f195eb865f8dd'); expect(INDIC.map(f => f.url.split('/').at(-1))).toEqual(['model.int8.onnx', 'tokens.txt', 'ort-wasm-simd-threaded.wasm']);
  const wasm = INDIC[2]; expect(wasm).toEqual({ url: `/${at.slice(7)}ort-wasm-simd-threaded.wasm`, bytes: file('ort-wasm-simd-threaded.wasm').length, sha256: sha(file('ort-wasm-simd-threaded.wasm')) }); expect(wasm.sha256).toBe('4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d');
  for (const f of INDIC.slice(0, 2)) expect(f.url).toContain('/resolve/a8ffc1367991f55519533c4f83f5bc383a7a35a4/'); expect(INDIC[0]).toMatchObject({ bytes: 137_507_239, sha256: '00da0b531b40ca5e85047d228be4737d3d2b2a7c3b02cb47b43c74a512a7db3e' }); expect(INDIC[1]).toMatchObject({ bytes: 2700, sha256: '152e58dc9469feb8f74fb006245616ad7cd91b3f7a5ace72ec53f970db10c981' });
  const licence = file('LICENSE.txt').toString(), notice = file('NOTICE.txt').toString(); expect(licence).toContain('MIT License'); expect(licence).toContain('Microsoft Corporation'); expect(licence).toContain('AI4Bharat'); for (const t of ['onnxruntime-web', '1.31.1', 'AI4Bharat', 'a8ffc1367991f55519533c4f83f5bc383a7a35a4']) expect(notice).toContain(t);
});

/* the cuts */
it('sound up to 20 seconds stays whole', () => { for (const s of [0.1, 7, 20]) expect(piecesOf(tone([[s, 0.3]]))).toEqual([{ from: 0, to: s * S }]); });
it('longer sound is cut in the pauses; every sample is in exactly one piece, none longer than 20 s', () => {
  const sound = tone([[14, 0.3], [0.6, 0], [15, 0.3], [0.6, 0], [16, 0.3], [0.6, 0], [6, 0.3]]), p = piecesOf(sound), cuts = p.slice(1).map(x => x.from / S);
  expect(p[0].from).toBe(0); expect(p.at(-1)!.to).toBe(sound.length); p.slice(1).forEach((x, i) => expect(x.from).toBe(p[i].to)); for (const x of p) expect(x.to - x.from).toBeLessThanOrEqual(20 * S);
  expect(cuts).toHaveLength(3); [[14, 14.6], [29.6, 30.2], [46.2, 46.8]].forEach(([a, b], i) => { expect(cuts[i]).toBeGreaterThan(a); expect(cuts[i]).toBeLessThan(b); });
});
it('without any pause it is cut all the same, also three minutes, and the last piece is not a crumb', () => {
  for (const s of [20.1, 24, 41, 180]) { const p = piecesOf(tone([[s, 0.3]])); expect(p.at(-1)!.to).toBe(s * S); for (const x of p) { expect(x.to - x.from).toBeLessThanOrEqual(20 * S); expect(x.to - x.from).toBeGreaterThanOrEqual(4.9 * S); } }
});

/* words */
const TOKENS = '<unk> 0\n▁मी 1\nरा 2\n▁अच्छा 3\n<blk> 4\n';
/** Stands for the maker's program. `said`: the token of each step (40 ms) for each piece in turn; 4 is "nothing". */
function runtime(said: number[][], log: { steps: number[]; opened: number; freed: number } = { steps: [], opened: 0, freed: 0 }): Runtime {
  class Tensor { constructor(public type: string, public data: Float32Array | BigInt64Array | bigint[], public dims: readonly number[]) {} }
  return { env: { wasm: {} }, Tensor, InferenceSession: { create: async () => { log.opened++; return { run: async (f: Record<string, InstanceType<typeof Tensor>>) => {
    log.steps.push(Number(f.length.data[0])); expect(f.audio_signal.dims).toEqual([1, 80, Number(f.length.data[0])]); expect(f.audio_signal.data).toHaveLength(80 * Number(f.length.data[0]));
    const s = said.shift() ?? [4], data = new Float32Array(s.length * 5).fill(Math.log(0.05)); s.forEach((v, t) => { data[t * 5 + v] = Math.log(0.8); }); return { logprobs: { data, dims: [1, s.length, 5] } };
  } }; } } } as unknown as Runtime;
}
const bytes = [new Uint8Array(3), new TextEncoder().encode(TOKENS), new Uint8Array(2)];
it('parts become words with time and score; a repeated sign counts once, after "nothing" again', async () => {
  const e = await openConformer(runtime([[4, 1, 1, 2, 4, 2, 4, 3, 3]]), bytes), w = await e.words(tone([[1, 0.3]])); expect(w.map(x => x.text)).toEqual(['मीरारा', 'अच्छा']);
  expect(w[0].from).toBeCloseTo(0.04); expect(w[0].to).toBeCloseTo(0.24); expect(w[1].from).toBeCloseTo(0.28); for (const x of w) { expect(x.timed).toBe('engine'); expect(x.score).toBeCloseTo(0.8); }
});
it('in a long recording the pieces are heard one after the other and the times go on', async () => {
  const log = { steps: [] as number[], opened: 0, freed: 0 }, sound = tone([[15, 0.3], [0.6, 0], [15, 0.3]]), e = await openConformer(runtime([[1, 2], [3]], log), bytes), w = await e.words(sound), cut = piecesOf(sound)[1].from / S;
  expect(w.map(x => x.text)).toEqual(['मीरा', 'अच्छा']); expect(w[1].from).toBeCloseTo(cut); expect(log.steps).toHaveLength(2); for (const n of log.steps) expect(n).toBeLessThanOrEqual(2000); expect(log.opened).toBe(1);
});
it('nothing heard gives no word; the program gets the engine as bytes and one thread', async () => { const r = runtime([[4, 4]]), e = await openConformer(r, bytes); expect(await e.words(tone([[1, 0]]))).toEqual([]); expect(r.env.wasm).toMatchObject({ numThreads: 1, wasmBinary: bytes[2] }); });

/* the worker's side */
const answers = async (tools: Tools, ...asks: Parameters<ReturnType<typeof serve>>[0][]) => { const got: FromWorker[] = [], hear = serve(m => got.push(m), tools); for (const a of asks) await hear(a); return got; };
it('the worker is up only when its program is; one that cannot be loaded is a plain failure', async () => {
  const ears = { words: async () => [] }; expect(await answers({ up: async () => { throw new Error('gone'); }, open: async () => ears }, { id: 1, do: 'up' })).toEqual([{ id: 1, is: 'failed', code: 'NOT_HERE' }]);
  expect(await answers({ up: async () => {}, open: async () => ears }, { id: 1, do: 'up' })).toMatchObject([{ id: 1, is: 'done' }]);
});
it('an engine that answers later is waited for; it has no live words', async () => {
  const word = { text: 'मीरा', from: 0, to: 1, timed: 'engine' as const, score: 0.9 }, got = await answers({ open: async () => ({ words: async () => { await new Promise(r => setTimeout(r, 5)); return [word]; } }) }, { id: 1, do: 'load', files: [] }, { id: 2, do: 'hear', samples: new Float32Array(9), language: null, keywords: null }, { id: 3, do: 'live', language: null, keywords: null });
  expect(got).toMatchObject([{ id: 1, is: 'done' }, { id: 2, is: 'done', words: [word] }, { id: 3, is: 'failed', code: 'NOT_HERE' }]);
});

/* on the page */
const FILES = [[1, 1, 1], [2, 2], [3]].map((b, i) => ({ url: `https://maker.test/${i}`, body: Uint8Array.from(b) })).map(f => ({ ...f, bytes: f.body.length, sha256: sha(f.body) }));
type Fate = 'hears' | 'no-program' | 'no-start' | 'dies' | 'waits';
function lab(o: { kept?: boolean; fate?: Fate; fetch?: typeof fetch; box?: boolean } = {}) {
  const inside = new Map(o.kept === false ? [] : FILES.map(f => [f.url, f.body.slice()] as const)), made: { got: string[]; ended: boolean }[] = [], asked: string[] = [], state = { fate: o.fate ?? 'hears' as Fate, open: 0 };
  const boxes: Boxes = { open: async () => ({ match: async u => (inside.has(u) ? new Response(inside.get(u)!.slice()) : undefined), put: async (u, r) => { inside.set(u, new Uint8Array(await r.arrayBuffer())); }, delete: async u => inside.delete(u) }) };
  const start = (): Port => {
    const me = { got: [] as string[], ended: false }; made.push(me); let engine = false;
    const p: Port = { onmessage: null, onerror: null, end: () => { me.ended = true; if (engine) state.open--; engine = false; }, post: m => { me.got.push(m.do); setTimeout(() => {
      if (me.ended) return; const say = (a: object) => p.onmessage?.({ id: m.id, ...a } as FromWorker), done = (words: unknown[] = []) => say({ is: 'done', words, ms: 5 });
      if (m.do === 'up') return state.fate === 'no-program' ? say({ is: 'failed', code: 'NOT_HERE' }) : done(); if (m.do === 'load') { if (state.fate === 'no-start') return say({ is: 'failed', code: 'NOT_HERE' }); engine = true; state.open++; return done(); }
      if (state.fate === 'dies') return p.onerror?.(); if (state.fate === 'waits') return; done([{ text: 'मीरा', from: 0, to: 0.5, timed: 'engine', score: 0.9 }]);
    }); } }; return p;
  };
  const get = (async (u: string, i: RequestInit) => { asked.push(u); return o.fetch ? o.fetch(u, i) : new Response(FILES.find(f => f.url === u)!.body.slice()); }) as typeof fetch;
  return { made, asked, state, inside, engine: indic({ files: FILES, fetch: get, boxes: o.box === false ? null : boxes, start, can: () => '', now: () => 0 }) };
}
it('says before the download what it is: size, Hindi only, memory, sound stays, licence, no live words', async () => {
  const { engine, asked, made } = lab({ kept: false }), o = engine.option; expect(o).toMatchObject({ id: 'indic-hindi', place: 'phone', sound: 'stays', service: null, cost: 'Free', live: false, scoreTrusted: false, download: 6 }); expect(o.licence).toContain('MIT'); expect(engine.live).toBeUndefined(); expect(indic().option.download).toBe(152_358_791);
  for (const t of ['Hindi only', 'English words in Hindi letters', '900 MB of memory', 'older phones', 'iPhone']) expect(o.limit).toContain(t); expect(await engine.status()).toMatchObject({ state: 'needs-download', why: expect.stringMatching(/come once and then stay on this phone/) }); expect(asked).toEqual([]); expect(made).toEqual([]);
});
it('looking at it never starts the engine, only its small program, so that it also runs without a net', async () => { const l = lab(); expect(await l.engine.status()).toEqual({ state: 'ready', why: '' }); await l.engine.status(); await vi.waitFor(() => expect(l.made.map(m => m.got)).toEqual([['up']])); expect(l.asked).toEqual([]); });
it('hears, then gives the memory back; the next run opens it again and asks no address', async () => {
  const l = lab(); await l.engine.status(); for (let i = 0; i < 2; i++) { const r = await l.engine.run(input(), how()); expect(r).toMatchObject({ ok: true, engine: 'indic-hindi', text: 'मीरा', ms: 5, firstMs: null }); expect(l.state.open).toBe(0); }
  expect(l.made.filter(m => m.got.includes('load')).every(m => m.ended)).toBe(true); expect(l.made.filter(m => !m.ended).map(m => m.got)).toEqual([['up']]); expect(l.asked).toEqual([]);
});
it('two runs at once: never two engines in memory', async () => { const l = lab(); let most = 0; const watch = setInterval(() => { most = Math.max(most, l.state.open); }, 0), r = await Promise.all([l.engine.run(input(), how()), l.engine.run(input(), how())]); clearInterval(watch); expect(r.map(x => x.ok)).toEqual([true, true]); expect(most).toBeLessThanOrEqual(1); expect(l.state.open).toBe(0); });
it('too little memory, a worker that dies or a program that is missing: a plain reason, nothing stays open', async () => {
  for (const fate of ['no-start', 'dies'] as const) {
    const l = lab({ fate }); expect((await l.engine.status()).state).toBe('ready'); expect(await l.engine.run(input(), how()), fate).toEqual({ ok: false, code: 'NOT_HERE' }); expect(l.state.open).toBe(0); expect(l.made.filter(m => m.got.includes('load')).every(m => m.ended)).toBe(true);
    const s = await l.engine.status(); expect(s.state).toBe('not-on-this-phone'); for (const t of ['too little free memory', 'Your recording is safe', 'reload the page']) expect(s.why).toContain(t);
  }
  const l = lab({ fate: 'no-program' }); await l.engine.status(); await vi.waitFor(() => expect(l.made[0].ended).toBe(true)); l.state.fate = 'hears'; expect((await l.engine.run(input(), how())).ok).toBe(true); expect(l.made[0].got).toEqual(['up']);
});
it('Stop ends it at once and is no fault of the phone', async () => {
  const l = lab({ fate: 'waits' }), stop = new AbortController(), r = l.engine.run(input(), how(stop.signal)); await vi.waitFor(() => expect(l.made[0].got).toContain('hear')); stop.abort(); expect(await r).toEqual({ ok: false, code: 'STOPPED' }); expect(l.state.open).toBe(0); expect((await l.engine.status()).state).toBe('ready');
});
it('a changed file is refused, both fresh from the maker and kept here; a kept one is not fetched again without a tap on Download', async () => {
  const bad = lab({ kept: false, fetch: (async () => new Response(new Uint8Array(3))) as typeof fetch }); expect(await bad.engine.run(input(), how())).toEqual({ ok: false, code: 'WRONG_FILE' }); expect(bad.state.open).toBe(0); expect(bad.made).toEqual([]);
  const l = lab(); await l.engine.status(); l.inside.set(FILES[0].url, new Uint8Array(3)); expect(await l.engine.run(input(), how())).toEqual({ ok: false, code: 'WRONG_FILE' }); expect(l.asked).toEqual([]); expect(l.made.flatMap(m => m.got)).not.toContain('load');
  expect((await l.engine.status()).state).toBe('needs-download'); expect((await l.engine.run(input(), how())).ok).toBe(true); expect(l.asked).toEqual([FILES[0].url]); expect((await l.engine.status()).state).toBe('ready');
});
it('files the phone threw away meanwhile are not fetched without a tap', async () => { const l = lab(); await l.engine.status(); l.inside.clear(); expect(await l.engine.run(input(), how())).toEqual({ ok: false, code: 'DOWNLOAD' }); expect(l.asked).toEqual([]); expect((await l.engine.status()).state).toBe('needs-download'); });
it('no room on the device: it works while the page is open', async () => { const l = lab({ kept: false, box: false }); await l.engine.status(); for (let i = 0; i < 2; i++) expect((await l.engine.run(input(), how())).ok).toBe(true); expect(l.asked).toHaveLength(3); expect((await l.engine.status()).state).toBe('ready'); });
it('a file that is no sound is refused before anything starts; an old browser says why', async () => {
  const l = lab(); expect(await l.engine.run(input(new Uint8Array(9)), how())).toEqual({ ok: false, code: 'NOT_SOUND' }); expect(l.made).toEqual([]); const old = indic({ files: FILES, can: () => 'Too old.' }); expect(await old.status()).toEqual({ state: 'not-on-this-phone', why: 'Too old.' }); expect(await old.run(input(), how())).toEqual({ ok: false, code: 'NOT_HERE' });
});

it('without a net the first run hears; the second says that its program is missing and never blames the memory; with the net back it hears', async () => {
  const l = lab(); await l.engine.status(); await vi.waitFor(() => expect(l.made.map(m => m.got)).toEqual([['up']])); const first = l.engine.run(input(), how()); l.state.fate = 'no-program'; expect((await first).ok).toBe(true);
  const s = await l.engine.status(); expect(s.state).not.toBe('ready'); expect(s.why).toContain('needs a connection'); expect(s.why).not.toContain('memory'); expect(await l.engine.run(input(), how())).toEqual({ ok: false, code: 'OFFLINE' }); expect((await l.engine.status()).why).not.toContain('memory'); expect(l.asked).toEqual([]); expect(l.state.open).toBe(0);
  l.state.fate = 'hears'; expect((await l.engine.status()).state).toBe('ready'); expect((await l.engine.run(input(), how())).ok).toBe(true);
});
it('stands by only when its files are here', async () => { const none = lab({ kept: false }); await none.engine.standBy(); expect(none.made).toEqual([]); const l = lab(); await l.engine.standBy(); expect(l.made.map(m => m.got)).toEqual([['up']]); expect(l.state.open).toBe(0); });
