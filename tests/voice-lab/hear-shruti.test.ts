// Shruti on the phone: page, worker and engine together, with a stand-in for the maker's engine (the real one is tried by hand, CI never fetches the model).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { serve, type FromWorker, type ToWorker } from '../../admin/voice-lab/hear/serve';
import type { Port } from '../../admin/voice-lab/hear/phone';
import { NEEDLE, shruti, SHRUTI } from '../../admin/voice-lab/hear/shruti';
import type { Boxes } from '../../admin/voice-lab/hear/model';
import { talking, type Heard, type Needle } from '../../admin/voice-lab/hear/needle';
import { spoken, tone } from './hear-sounds';

const file = new Uint8Array(2000).fill(7), model = { url: 'https://maker.test/m', bytes: file.length, sha256: createHash('sha256').update(file).digest('hex') };
type Said = { word: string; start: number; end: number; probability: number };
const w = (word: string, start: number, end: number, probability = 0.9): Said => ({ word, start, end, probability });
type Calls = { heard: { samples: number; language: string | null; keywords: string | null }[]; fed: number[]; stops: number };
/** The engine: gives `answers` in turn for whole recordings; live it writes one word a second. */
function engine(answers: Said[][], calls: Calls): Needle {
  let second = 0; const live = (n: number): Heard => { const words = Array.from({ length: n }, () => w(`w${second}`, second, ++second)); return { words, pending: 'maybe', received: second }; };
  return { hear: (s, language, keywords) => { calls.heard.push({ samples: s.length, language, keywords }); return { words: answers.shift() ?? [], pending: '', received: 0 }; }, feed: s => { calls.fed.push(s.length); return live(Math.floor(s.length / 16000)); }, stop: () => { calls.stops++; second = 0; return { words: [], pending: '', received: 0 }; } };
}
const program = new Uint8Array([1, 2, 3]), engineFile = { url: '/needle.wasm', bytes: 3, sha256: createHash('sha256').update(program).digest('hex') };
/** Cache Storage in memory. */
function boxes(...kept: [string, Uint8Array][]): Boxes & { inside: Map<string, Uint8Array> } {
  const inside = new Map(kept); return { inside, open: async () => ({ match: async u => (inside.has(u) ? new Response(inside.get(u)!.slice()) : undefined), put: async (u, r) => { inside.set(u, new Uint8Array(await r.arrayBuffer())); }, delete: async u => inside.delete(u) }) };
}
const both: [string, Uint8Array][] = [[model.url, file], [engineFile.url, program]];
function lab(o: { answers?: Said[][]; kept?: boolean; boxes?: Boxes | null; fetch?: typeof fetch; broken?: boolean; slow?: boolean; /** No net: a worker started now finds no program. */ net?: { gone: boolean }; now?: () => number } = {}) {
  const calls: Calls = { heard: [], fed: [], stops: 0 }, made: { ended: boolean; got: string[] }[] = [], loaded: Uint8Array[][] = [], asked: string[] = [];
  const start = (): Port => {
    const me = { ended: false, got: [] as string[] }, gone = !!o.net?.gone; made.push(me); if (gone) setTimeout(() => { if (!me.ended) port.onerror?.(); }); const port: Port = { post: m => { me.got.push(m.do); if (gone) return; const copy = structuredClone(m); setTimeout(() => { if (!me.ended && !(o.slow && m.do === 'hear' && made[0] === me)) hear(copy); }); }, onmessage: null, onerror: null, end: () => { me.ended = true; } };
    const hear = serve((m: FromWorker) => { const copy = structuredClone(m); setTimeout(() => { if (!me.ended) port.onmessage?.(copy); }); }, { open: async b => { loaded.push(b); if (o.broken) throw new Error('no engine'); return engine(o.answers ?? [], calls); } }) as (m: ToWorker) => void;
    return port;
  };
  const get = (async (u: string, i: RequestInit) => { asked.push(u); return u === engineFile.url ? new Response(program.slice()) : o.fetch ? o.fetch(u, i) : new Response(file.slice()); }) as typeof fetch;
  return { calls, made, loaded, asked, hearing: shruti({ files: [model, engineFile], fetch: get, boxes: o.boxes !== undefined ? o.boxes : boxes(...(o.kept === false ? [] : both)), start, can: () => '', now: o.now ?? (() => performance.now()) }) };
}
const how = (signal = new AbortController().signal) => ({ signal }), talk = spoken([[0.5, 0], [2, 0.3], [0.5, 0]]);

it('the engine and the model are the ones we checked, unchanged, with licence and notice', () => {
  const sha = (f: string) => createHash('sha256').update(readFileSync(`public/admin/voice/needle/${f}`)).digest('hex');
  expect(sha('needle.js')).toBe('a675c66f506a1b6f922d852c0cc0b82a843ce9d0fab6a80a408106f516df126f'); expect(sha('needle.wasm')).toBe('a6f87da3e7a9e83c13982979f115cf0afa4b1a63641e58f31aa87dec8afd13d2');
  expect(readFileSync('public/admin/voice/needle/LICENSE.txt', 'utf8')).toContain('Apache License'); expect(readFileSync('public/admin/voice/needle/NOTICE.txt', 'utf8')).toContain('Cactus Compute');
  expect(SHRUTI).toEqual({ url: 'https://huggingface.co/udgamlabs/Shruti/resolve/29e4af5a84e9cd9361f161f6ee7f1b137e2c1072/shruti.cact', bytes: 29_546_527, sha256: 'b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065' });
});
it('the engine can reach files and memory only: no function of it sends anything', () => {
  const names = WebAssembly.Module.imports(new WebAssembly.Module(readFileSync('public/admin/voice/needle/needle.wasm'))); expect(names).toHaveLength(16);
  const js = readFileSync('public/admin/voice/needle/needle.js', 'utf8'), given = /var wasmImports=\{([^}]*)\}/.exec(js)![1]; expect(given.split(',').map(x => x.split(':')[1]).sort().join(' ')).toBe('___cxa_throw ___syscall_fcntl64 ___syscall_ioctl ___syscall_openat ___syscall_rmdir ___syscall_unlinkat __abort_js __munmap_js _clock_time_get _emscripten_resize_heap _environ_get _environ_sizes_get _fd_close _fd_read _fd_seek _fd_write');
  expect(js).not.toMatch(/WebSocket|sendBeacon|EventSource|RTCPeer|\beval\(|new Function/);
});
it('says what it is: the sound stays, the size, free', async () => {
  const { hearing } = lab({ kept: false }); expect(hearing.option).toMatchObject({ id: 'shruti', kind: 'transcriber', place: 'phone', service: null, sound: 'stays', live: true, scoreTrusted: true, download: 2003 });
  expect(await hearing.status()).toMatchObject({ state: 'needs-download' }); expect(await lab().hearing.status()).toEqual({ state: 'ready', why: '' });
  const old = shruti({ files: [model, engineFile], boxes: boxes(...both), start: () => { throw new Error(); }, can: () => 'This browser is too old.', now: () => 0 }); expect(await old.status()).toEqual({ state: 'not-on-this-phone', why: 'This browser is too old.' });
});
it('hears a recording: words with time and score, text, pieces at pauses', async () => {
  const { hearing, calls } = lab({ answers: [[w('Mira', 0.5, 0.9, 0.95), w('was', 0.9, 1.1, 0.4), w('brave', 2.0, 2.4)]] });
  const r = await hearing.run({ sound: talk, language: 'auto', names: ['Mira', ' ', 'Aarav\nX'] }, how()); if (!r.ok) throw new Error(r.code);
  expect(r).toMatchObject({ engine: 'shruti', text: 'Mira was brave', firstMs: null, lagMs: null, pieces: [{ from: 0.5, to: 1.1, text: 'Mira was' }, { from: 2, to: 2.4, text: 'brave' }] }); expect(r.words[1]).toEqual({ text: 'was', from: 0.9, to: 1.1, timed: 'engine', score: 0.4 });
  expect(calls.heard[0]).toEqual({ samples: 48000, language: null, keywords: 'Mira\nAarav X' });
});
it('the language is told only when it is one of the two', async () => {
  const { hearing, calls } = lab({ answers: [[w('a', 0.5, 2.5)], [w('a', 0.5, 2.5)], [w('a', 0.5, 2.5)]] }); for (const language of ['en', 'hi', 'hinglish'] as const) await hearing.run({ sound: talk, language, names: [] }, how());
  expect(calls.heard.map(c => c.language)).toEqual(['en', 'hi', null]); expect(calls.heard[0].keywords).toBeNull();
});
it('the engine is asked once: a stretch it left out is not asked again, for in noise that gave words nobody said', async () => {
  const { hearing, calls } = lab({ answers: [[w('one', 0.5, 2.5)], [w('invented', 0.2, 1.2)]] }), r = await hearing.run({ sound: spoken([[0.5, 0], [2, 0.3], [0.5, 0], [3, 0.3], [0.5, 0]]), language: 'auto', names: [] }, how());
  expect(r.ok && r.text).toBe('one'); expect(calls.heard).toHaveLength(1);
});
it('no words: no speech, never a sentence of ours', async () => { expect(await lab().hearing.run({ sound: spoken([[3, 0]]), language: 'auto', names: [] }, how())).toEqual({ ok: false, code: 'NO_SPEECH' }); });
it('a file it cannot read, a broken engine, another model: refused', async () => {
  expect(await lab().hearing.run({ sound: new Uint8Array(9), language: 'auto', names: [] }, how())).toEqual({ ok: false, code: 'NOT_SOUND' });
  expect(await lab({ broken: true }).hearing.run({ sound: talk, language: 'auto', names: [] }, how())).toEqual({ ok: false, code: 'NOT_HERE' });
  const wrong = lab({ kept: false, fetch: (async () => new Response(new Uint8Array(2000))) as typeof fetch }); expect(await wrong.hearing.run({ sound: talk, language: 'auto', names: [] }, how())).toEqual({ ok: false, code: 'WRONG_FILE' }); expect(wrong.loaded).toEqual([]);
});
it('after a failure it can be tried again', async () => {
  let n = 0; const l = lab({ kept: false, answers: [[w('a', 0.5, 2.5)]], fetch: (async () => (n++ ? new Response(file.slice()) : new Response('', { status: 429 }))) as typeof fetch });
  expect(await l.hearing.run({ sound: talk, language: 'auto', names: [] }, how())).toEqual({ ok: false, code: 'DOWNLOAD' }); expect((await l.hearing.run({ sound: talk, language: 'auto', names: [] }, how())).ok).toBe(true);
});
it('Stop during the download ends the download; no worker was needed for it', async () => {
  let ended = false; const l = lab({ kept: false, answers: [[w('a', 0.5, 2.5)]], fetch: ((_u: string, i: RequestInit) => new Promise((_, no) => i.signal!.addEventListener('abort', () => { ended = true; no(new Error('ended')); }))) as unknown as typeof fetch }), stop = new AbortController(), r = l.hearing.run({ sound: talk, language: 'auto', names: [] }, how(stop.signal));
  await new Promise(d => setTimeout(d, 20)); stop.abort(); expect(await r).toEqual({ ok: false, code: 'STOPPED' }); expect(ended).toBe(true); expect(l.loaded).toEqual([]);
  const gone = new AbortController(); gone.abort(); expect(await l.hearing.run({ sound: talk, language: 'auto', names: [] }, how(gone.signal))).toEqual({ ok: false, code: 'STOPPED' });
});
it('Stop while it listens ends the worker at once; the spare, which has its program, does the next run', async () => {
  const l = lab({ slow: true, answers: [[w('a', 0.5, 2.5)]] }), stop = new AbortController(), r = l.hearing.run({ sound: talk, language: 'auto', names: [] }, how(stop.signal)); await vi.waitFor(() => expect(l.made[0].got).toContain('hear')); expect(l.made).toHaveLength(2); expect(l.made[1].got).toEqual(['up']);
  stop.abort(); expect(await r).toEqual({ ok: false, code: 'STOPPED' }); expect(l.made.map(m => m.ended)).toEqual([true, false]); expect((await l.hearing.run({ sound: talk, language: 'auto', names: [] }, how())).ok).toBe(true); expect(l.made[1].got).toEqual(['up', 'load', 'hear']); expect(l.asked).toEqual([]);
});
it('ready only after the engine has answered; the model comes from the device, nothing is asked', async () => {
  const l = lab(); expect(await l.hearing.status()).toEqual({ state: 'ready', why: '' }); expect(l.made[0].got).toEqual(['up', 'load']); expect(l.loaded[0].map(b => b.length)).toEqual([2000, 3]); expect(l.asked).toEqual([]); await l.hearing.status(); expect(l.loaded).toHaveLength(1);
  expect(await lab({ broken: true }).hearing.status()).toEqual({ state: 'not-on-this-phone', why: 'The engine did not start here. Reload the page to try again.' });
});
it('a kept model that has changed is not used, and looking at the state fetches nothing', async () => {
  const l = lab({ boxes: boxes([model.url, new Uint8Array(2000)], [engineFile.url, program]) }); expect(await l.hearing.status()).toMatchObject({ state: 'needs-download' }); expect(l.asked).toEqual([]); expect(l.loaded).toEqual([]);
});
it('no room on the device: it works from memory while the page is open, also after Stop', async () => {
  const l = lab({ boxes: null, slow: true, answers: [[w('a', 0.5, 2.5)]] }); expect(await l.hearing.status()).toMatchObject({ state: 'needs-download' }); const stop = new AbortController(), r = l.hearing.run({ sound: talk, language: 'auto', names: [] }, how(stop.signal));
  await vi.waitFor(() => expect(l.made[0]?.got).toContain('hear')); stop.abort(); await r; expect(await l.hearing.status()).toEqual({ state: 'ready', why: '' }); expect((await l.hearing.run({ sound: talk, language: 'auto', names: [] }, how())).ok).toBe(true); expect(l.asked).toHaveLength(2);
});
it('two runs at once wait for each other; the model is loaded once', async () => {
  const l = lab({ answers: [[w('one', 0.5, 2.5)], [w('two', 0.5, 2.5)]] }), go = () => l.hearing.run({ sound: talk, language: 'auto', names: [] }, how()); const r = await Promise.all([go(), go()]);
  expect(r.map(x => x.ok && x.text)).toEqual(['one', 'two']); expect(l.loaded).toHaveLength(1); expect(l.made.map(m => m.got.filter(x => x === 'hear').length)).toEqual([2, 0]);
});
it('the time shown is the listening, without the download', async () => {
  const l = lab({ kept: false, answers: [[w('a', 0.5, 2.5)]], fetch: (async () => { await new Promise(d => setTimeout(d, 300)); return new Response(file.slice()); }) as unknown as typeof fetch }), r = await l.hearing.run({ sound: talk, language: 'auto', names: [] }, how()); expect(r.ok && r.ms).toBeLessThan(250);
});
const pcm = (at: number, seconds: number, loud = 0.3) => ({ at, samples: Int16Array.from(tone([[seconds, loud]]), x => x * 32767) });
it('live: words while I talk, the unsure tail without score, first word and lag', async () => {
  const l = lab(), seen: string[] = [], sure: (number | undefined)[] = [], started = await l.hearing.live!({ language: 'auto', names: ['Mira'] }, t => { seen.push(t.text); sure.push(t.settled); }, how()); if (!started.ok) throw new Error(started.code);
  const h = started.hearing; h.feed(pcm(0, 0.5)); h.feed(pcm(0.5, 0.75)); await vi.waitFor(() => expect(seen).toEqual(['w0 maybe']));
  h.feed(pcm(1.25, 1)); await vi.waitFor(() => expect(seen).toHaveLength(2)); expect(seen[1]).toBe('w0 w1 maybe'); expect(sure).toEqual([1, 2]); expect(l.calls.fed).toEqual([20000, 16000]);
  const r = await h.finish(); if (!r.ok) throw new Error(r.code); expect(r).toMatchObject({ engine: 'shruti', text: 'w0 w1' }); expect(r.firstMs).toBeGreaterThan(0); expect(r.lagMs).not.toBeNull();
  expect(await h.finish()).toEqual(r);
});
it('live: sound that waited is heard in one go, and the talk is cut at a pause so that it does not fall behind', () => {
  const calls: Calls = { heard: [], fed: [], stops: 0 }, s = talking(engine([], calls), null, null), add = (seconds: number, loud: number) => s.add(Float32Array.from(tone([[seconds, loud]])));
  for (let i = 0; i < 6; i++) add(1, 0.3); expect(s.due()).toBe(true); expect(s.pass().covered).toBe(6); expect(calls).toMatchObject({ fed: [96000], stops: 0 }); expect(s.due()).toBe(false);
  add(1, 0); s.pass(); expect(calls.stops).toBe(1); add(1, 0.3); const last = s.pass(); expect(last.words.filter(x => x.timed === 'engine').map(x => x.from)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(last.covered).toBe(8);
  add(40, 0.3); s.pass(); expect(calls.fed.at(-1)).toBe(20 * 16000); expect(calls.stops).toBe(2); expect(s.due()).toBe(true); add(0.5, 0.3); expect(s.end()).toHaveLength(48);
});
it('live: cancel gives the engine free for the next run; nothing said gives no speech', async () => {
  const l = lab({ answers: [[w('a', 0.5, 2.5)]] }), one = await l.hearing.live!({ language: 'auto', names: [] }, () => {}, how()); if (!one.ok) throw new Error(one.code); one.hearing.cancel(); expect(await one.hearing.finish()).toEqual({ ok: false, code: 'STOPPED' });
  const two = await l.hearing.live!({ language: 'auto', names: [] }, () => {}, how()); if (!two.ok) throw new Error(two.code); expect(await two.hearing.finish()).toEqual({ ok: false, code: 'NO_SPEECH' });
  expect((await l.hearing.run({ sound: talk, language: 'auto', names: [] }, how())).ok).toBe(true);
});

/* without a net (VL-B-10) */
const once = { sound: talk, language: 'auto' as const, names: [] };
it('stood by as the page opened: the net goes, only then somebody looks, and it hears', async () => {
  const net = { gone: false }, l = lab({ net, answers: [[w('a', 0.5, 2.5)]] }); await l.hearing.standBy(); expect(l.made.map(m => m.got)).toEqual([['up']]); expect(l.loaded).toEqual([]); net.gone = true;
  expect(await l.hearing.status()).toEqual({ state: 'ready', why: '' }); expect((await l.hearing.run(once, how())).ok).toBe(true); expect(l.asked).toEqual([]);
});
it('nothing stands by for a model that is not here', async () => { const l = lab({ kept: false }); await l.hearing.standBy(); expect(l.made).toEqual([]); expect(l.asked).toEqual([]); });
it('its program is missing and there is no net: says that, not that it cannot start; with the net back it is ready', async () => {
  const net = { gone: true }, l = lab({ net, answers: [[w('a', 0.5, 2.5)]] }), s = await l.hearing.status(); expect(s.state).not.toBe('ready'); expect(s.why).toContain('needs a connection'); expect(s.why).toContain('model is safe'); expect(s.why).not.toMatch(/Reload|did not start/);
  expect(await l.hearing.run(once, how())).toEqual({ ok: false, code: 'OFFLINE' }); expect(l.loaded).toEqual([]); net.gone = false; expect(await l.hearing.status()).toEqual({ state: 'ready', why: '' }); expect((await l.hearing.run(once, how())).ok).toBe(true);
});
it('Stop while its program is still on the way ends the wait', async () => {
  const l = lab(), silent = shruti({ files: [model, engineFile], boxes: boxes(...both), start: () => ({ post() {}, onmessage: null, onerror: null, end() {} }), can: () => '', now: () => 0 }), stop = new AbortController(), r = silent.run(once, how(stop.signal)); await new Promise(d => setTimeout(d, 20)); stop.abort(); expect(await r).toEqual({ ok: false, code: 'STOPPED' }); expect(l.made).toEqual([]);
});
