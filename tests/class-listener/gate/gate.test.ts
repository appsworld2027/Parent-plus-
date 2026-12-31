// The gate: signing in, the doors, one piece of sound for one press, plain words for every failure (ORDER section 4).
import { describe, expect, it, vi } from 'vitest';
import { say, WORDS } from '../../../listener/gate/words';
import { pressed, FRESH_MS } from '../../../listener/gate/tap';
import { LAB_ERRORS } from '../../../supabase/functions/_shared/voice-lab/contract';
import type { EngineId, Tap, Transcript } from '../../../listener/core/types';
import { bytesOf, fakeRecorder, json, REQUEST, signedIn, wav, world } from './support';

const GROQ: EngineId = 'groq-whisper', press = (r = fakeRecorder(), from = 60, to = 62, engines: EngineId[] = [GROQ]) => pressed({ recorder: r.recorder, classId: 'k1', from, to, engines })!;

describe('signing in', () => {
  it('an admin comes in; the session stays in the store of the phone and is there after a restart', async () => {
    const w = world(); expect(await w.gate.signIn('founder@example.test', 'right')).toEqual({ ok: true, admin: true }); expect(w.kept.size).toBe(1);
    w.calls.length = 0; expect(await w.again().cloud()).toHaveProperty('engines'); expect(w.calls).toHaveLength(1);
  });
  it('an account that is no admin is signed out at once and keeps nothing', async () => {
    const w = world({ admin: false }); expect(await w.gate.signIn('coach@example.test', 'right')).toEqual({ ok: true, admin: false }); expect(w.kept.size).toBe(0); expect(await w.gate.cloud()).toEqual({ ok: false, code: 'SIGN_IN' });
  });
  it('when nobody can say whether it is an admin, nobody comes in', async () => {
    const w = world(); w.answer.with = c => (c.url.endsWith('library_admin_check') ? json({}, 500) : null); expect(await w.gate.signIn('founder@example.test', 'right')).toEqual({ ok: false, code: 'UNAVAILABLE' }); expect(w.kept.size).toBe(0);
  });
  it.each([[400, 'WRONG_PASSWORD'], [429, 'TOO_MANY_TRIES'], [500, 'SIGN_IN_DOWN']])('status %s: %s', async (status, code) => { const w = world(); w.answer.with = () => json({}, status); expect(await w.gate.signIn('a@example.test', 'x')).toEqual({ ok: false, code }); });
  it('no connection', async () => { const w = world(); w.answer.with = () => { throw new Error('net'); }; expect(await w.gate.signIn('a@example.test', 'x')).toEqual({ ok: false, code: 'OFFLINE' }); });
  it('a sign-in that cannot be removed from the phone is said, never passed over; the next try can still do it', async () => {
    const w = await signedIn(); w.store.stuck = true; await expect(w.gate.signOut()).rejects.toThrow(/still on this phone/); expect(w.kept.size).toBeGreaterThan(0); expect(await w.gate.cloud()).toEqual({ ok: false, code: 'SIGN_IN' });
    w.store.stuck = false; await expect(w.gate.signOut()).resolves.toBeUndefined(); expect(w.kept.size).toBe(0);
  });
  it('neither removed nor told to the server: after a restart that sign-in is still over, and a press sends nothing; it is told, and the next try cleans up', async () => {
    const w = await signedIn({ pieces: true }); w.store.stuck = true; w.answer.with = () => { throw new Error('net'); }; await expect(w.gate.signOut()).rejects.toThrow(/still on this phone/); w.answer.with = null; w.calls.length = 0;
    const next = w.again(), r = fakeRecorder(); expect(await next.sound(press(r), GROQ, 'en')).toEqual({ ok: false, code: 'SIGN_IN' }); expect(await next.words(REQUEST)).toEqual({ ok: false, code: 'SIGN_IN' }); expect(w.calls).toHaveLength(0);
    w.store.stuck = false; await expect(next.signOut()).resolves.toBeUndefined(); expect(w.kept.size).toBe(0);
  });
  it('a store that refuses to write as well: it is still told', async () => { const w = await signedIn({ pieces: true }); w.store.stuck = w.store.full = true; await expect(w.gate.signOut()).rejects.toThrow(/still on this phone/); });
  it('the same for somebody who is not an admin', async () => { const w = world({ admin: false }); w.store.stuck = true; expect(await w.gate.signIn('coach@example.test', 'right')).toEqual({ ok: false, code: 'NOT_SIGNED_OUT' }); });
  it('signing out empties the store', async () => { const w = await signedIn(); await w.gate.signOut(); expect(w.kept.size).toBe(0); expect(await w.gate.cloud()).toEqual({ ok: false, code: 'SIGN_IN' }); });
  it('a store that cannot be read means: sign in again', async () => { const w = world(), bad = world(); w.kept.set('listener.signin', '{broken'); expect(await w.again().cloud()).toEqual({ ok: false, code: 'SIGN_IN' }); expect(bad.calls).toHaveLength(0); });
});

describe('what the cloud offers', () => {
  it('three listeners and two AIs; what is missing is greyed out with the reason; the count left today is known', async () => {
    const w = await signedIn({ env: { GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' }, used: { groq: 3 } }), c = await w.gate.cloud(); if ('ok' in c) throw new Error(c.code);
    expect(c.engines.map(e => [e.id, e.ready, e.stays, e.cost])).toEqual([['cloudflare-whisper', false, 'leaves', 'free'], ['groq-whisper', true, 'leaves', 'free'], ['sarvam-saaras', false, 'leaves', 'paid']]);
    expect(c.engines[2].why).toMatch(/no working key/); expect(c.ais.map(a => a.id)).toEqual(['cloudflare-feedback', 'groq-feedback']); expect(w.gate.left()).toEqual({ cloudflare: 20, groq: 17, sarvam: 20 });
  });
  it('a service whose free day is used up is greyed out', async () => { const w = await signedIn({ used: { groq: 20 } }), c = await w.gate.cloud(); if ('ok' in c) throw new Error(c.code); expect(c.engines[1]).toMatchObject({ ready: false, why: LAB_ERRORS.LIMIT.say }); });
  it('an answer in another form is no answer', async () => { const w = await signedIn(); w.answer.with = () => json({ ok: true }); expect(await w.gate.cloud()).toEqual({ ok: false, code: 'BAD_ANSWER' }); });
});

describe('sound: one press, one piece', () => {
  it('the real server function takes what the gate sends, and the times are those of the class', async () => {
    const w = await signedIn(), r = fakeRecorder(), t = await w.gate.sound(press(r), GROQ, 'hinglish') as Transcript;
    expect(t).toMatchObject({ classId: 'k1', engine: GROQ, stays: 'leaves', from: 60, to: 62, gaps: [] }); expect(t.utterances.flatMap(u => u.words.map(x => x.text))).toEqual(['Mira', 'was', 'brave.']); expect(t.utterances[0].words[0].from).toBeCloseTo(60.1, 3); expect(t.utterances[0].words[0].score).toBeNull();
    expect(w.calls).toHaveLength(1); expect(w.gate.left()?.groq).toBe(19); expect(r.read).toEqual({ cut: 1, bytes: 1 });
  });
  it('the request holds the engine, the language and the piece, and nothing else', async () => {
    const w = await signedIn(), r = fakeRecorder(); await w.gate.sound(press(r), GROQ, 'hi'); const { body, headers } = w.calls[0], type = Object.entries(headers).find(([k]) => k.toLowerCase() === 'content-type')![1];
    const form = await new Response(body as BodyInit, { headers: { 'Content-Type': type } }).formData() as unknown as Map<string, unknown>; expect([...form.keys()]).toEqual(['engine', 'language', 'sound']); expect(form.get('engine')).toBe(GROQ); expect(form.get('language')).toBe('hi');
    expect(new Uint8Array(await (form.get('sound') as File).arrayBuffer())).toEqual(wav(2)); expect(bytesOf(body).length).toBeLessThan(wav(2).length + 600);
  });
  it('without a press nothing is read and nothing is sent: none, an invented one, a copy', async () => {
    const w = await signedIn(), r = fakeRecorder(), real = press(r), made: Tap = { classId: 'k1', from: 0, to: 2, engines: [GROQ] };
    for (const t of [undefined, null, {}, made, { ...real }, Object.create(real), JSON.parse(JSON.stringify(real))]) expect(await w.gate.sound(t as Tap, GROQ, 'en')).toEqual({ ok: false, code: 'NO_TAP' });
    expect(w.calls).toHaveLength(0); expect(r.read).toEqual({ cut: 0, bytes: 0 });
  });
  it('a press counts once for each engine it named, also when both calls come together or the first one failed', async () => {
    const w = await signedIn(), r = fakeRecorder(), t = press(r), both = await Promise.all([w.gate.sound(t, GROQ, 'en'), w.gate.sound(t, GROQ, 'en')]); expect(both.filter(x => 'ok' in x)).toEqual([{ ok: false, code: 'NO_TAP' }]);
    expect(await w.gate.sound(t, 'cloudflare-whisper', 'en')).toEqual({ ok: false, code: 'NO_TAP' }); expect(w.calls).toHaveLength(1);
    const u = press(r); w.answer.with = () => { throw new Error('net'); }; expect(await w.gate.sound(u, GROQ, 'en')).toEqual({ ok: false, code: 'OFFLINE' }); w.answer.with = null; expect(await w.gate.sound(u, GROQ, 'en')).toEqual({ ok: false, code: 'NO_TAP' });
  });
  it('an old press does not count', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); try { const w = await signedIn({ now: () => 0 }), r = fakeRecorder(), t = press(r); vi.setSystemTime(Date.now() + FRESH_MS + 1); expect(await w.gate.sound(t, GROQ, 'en')).toEqual({ ok: false, code: 'NO_TAP' }); expect(w.calls).toHaveLength(0); expect(r.read.bytes).toBe(0); } finally { vi.useRealTimers(); }
  });
  it('a press cannot be changed afterwards, and it holds at most 180 seconds', () => {
    const r = fakeRecorder(), t = press(r); expect(Object.isFrozen(t) && Object.isFrozen(t.engines)).toBe(true);
    for (const [from, to] of [[0, 181], [5, 5], [9, 2], [-1, 3], [NaN, 4], [0, Infinity]]) expect(pressed({ recorder: r.recorder, classId: 'k1', from, to, engines: [GROQ] })).toBeNull();
    expect(pressed({ recorder: r.recorder, classId: 'k1', from: 0, to: 9, engines: [] })).toBeNull(); expect(pressed({ recorder: r.recorder, classId: 'k1', from: 0, to: 9, engines: ['shruti'] })).toBeNull();
  });
  it('Saaras takes 30 seconds: a longer piece is refused here and not sent, the others still get it', async () => {
    const w = await signedIn(), r = fakeRecorder(), t = press(r, 0, 40, ['sarvam-saaras', GROQ]); expect(await w.gate.sound(t, 'sarvam-saaras', 'en')).toEqual({ ok: false, code: 'TOO_LONG' }); expect(w.calls).toHaveLength(0); expect(await w.gate.sound(t, GROQ, 'en')).toHaveProperty('utterances');
  });
  it('several engines get the same bytes, cut once', async () => { const w = await signedIn(), r = fakeRecorder(), t = press(r, 0, 3, [GROQ, 'cloudflare-whisper']); await Promise.all([w.gate.sound(t, GROQ, 'en'), w.gate.sound(t, 'cloudflare-whisper', 'en')]); expect(r.read).toEqual({ cut: 1, bytes: 1 }); expect(w.calls).toHaveLength(2); });
  it.each([['more sound than was pressed for', () => wav(9)], ['another format', () => wav(2, { rate: 8000 })], ['two channels', () => wav(2, { channels: 2 })], ['not a sound', () => new Uint8Array(900)], ['nothing', () => new Uint8Array(0)]])('%s: not sent', async (_n, make) => {
    const w = await signedIn(), r = fakeRecorder(make); expect(await w.gate.sound(press(r), GROQ, 'en')).toEqual({ ok: false, code: 'NO_PIECE' }); expect(w.calls).toHaveLength(0);
  });
  it('the file of the piece does not stay behind: gone once every engine can be given its bytes, also when it could not be read or sent', async () => {
    const w = await signedIn(), r = fakeRecorder(), t = press(r, 0, 3, [GROQ, 'cloudflare-whisper']); await Promise.all([w.gate.sound(t, GROQ, 'en'), w.gate.sound(t, 'cloudflare-whisper', 'en')]); expect(w.calls).toHaveLength(2); expect(r.dropped).toEqual(['k1/cut-0-3.wav']); expect(r.made.size).toBe(0);
    const u = fakeRecorder(); u.recorder.bytes = async () => { throw new Error('disk'); }; expect(await w.gate.sound(press(u), GROQ, 'en')).toEqual({ ok: false, code: 'NO_PIECE' }); expect(u.made.size).toBe(0);
    const v = fakeRecorder(); w.answer.with = () => { throw new Error('net'); }; await w.gate.sound(press(v), GROQ, 'en'); expect(v.made.size).toBe(0);
  });
  it('a file that cannot be removed at once is tried again, and nobody is troubled', async () => {
    const w = await signedIn(), r = fakeRecorder(), drop = r.recorder.drop, onLeft = vi.fn(); let tries = 0; r.recorder.drop = async (c, n) => { if (++tries < 3) throw new Error('busy'); return drop(c, n); };
    expect(await w.gate.sound(pressed({ recorder: r.recorder, classId: 'k1', from: 60, to: 62, engines: [GROQ], onLeft })!, GROQ, 'en')).toHaveProperty('utterances'); await vi.waitFor(() => expect(r.made.size).toBe(0), 3000); expect(tries).toBe(3); expect(onLeft).not.toHaveBeenCalled();
  });
  it('nothing is sent before the file is gone', async () => {
    const w = await signedIn(), r = fakeRecorder(), drop = r.recorder.drop; let go = () => {}; const wait = new Promise<void>(ok => { go = ok; }), asked = vi.fn(); r.recorder.drop = async (c, n) => { asked(); await wait; return drop(c, n); };
    const answer = w.gate.sound(press(r), GROQ, 'en'); await vi.waitFor(() => expect(asked).toHaveBeenCalledOnce()); await new Promise(ok => { setTimeout(ok, 30); }); expect(w.calls).toHaveLength(0); go(); expect(await answer).toHaveProperty('utterances'); expect(w.calls).toHaveLength(1); expect(r.made.size).toBe(0);
  });
  it('a removal that never answers holds nothing up for ever: each try has its time, then it is told and the piece is sent', async () => {
    const w = await signedIn(), r = fakeRecorder(), onLeft = vi.fn(), drop = vi.fn(() => new Promise<void>(() => undefined)); r.recorder.drop = drop; vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try { let a: unknown = null; void w.gate.sound(pressed({ recorder: r.recorder, classId: 'k1', from: 60, to: 62, engines: [GROQ], onLeft })!, GROQ, 'en').then(x => { a = x; }); await vi.advanceTimersByTimeAsync(10_000); expect(drop).toHaveBeenCalledTimes(3); expect(onLeft).toHaveBeenCalledOnce(); vi.useRealTimers(); await vi.waitFor(() => expect(a).toHaveProperty('utterances')); } finally { vi.useRealTimers(); }
  });
  it('a file that stays after every try is told, once, also when reading or sending failed', async () => {
    for (const fails of ['nothing', 'reading', 'sending']) {
      const w = await signedIn(), r = fakeRecorder(), onLeft = vi.fn(); r.recorder.drop = async () => { throw new Error('busy'); }; if (fails === 'reading') r.recorder.bytes = async () => { throw new Error('disk'); }; if (fails === 'sending') w.answer.with = () => { throw new Error('net'); };
      await w.gate.sound(pressed({ recorder: r.recorder, classId: 'k1', from: 60, to: 62, engines: [GROQ], onLeft })!, GROQ, 'en'); await vi.waitFor(() => expect(onLeft, fails).toHaveBeenCalledOnce(), 3000);
    }
  });
  it('a file that cannot be removed does not spoil the answer', async () => { const w = await signedIn(), r = fakeRecorder(); r.recorder.drop = async () => { throw new Error('busy'); }; expect(await w.gate.sound(press(r), GROQ, 'en')).not.toHaveProperty('ok'); });
  it('a piece that cannot be cut', async () => { const w = await signedIn(), r = fakeRecorder(() => { throw new Error('disk'); }); expect(await w.gate.sound(press(r), GROQ, 'en')).toEqual({ ok: false, code: 'NO_PIECE' }); expect(w.calls).toHaveLength(0); });
  it('the server says no: its code and the count', async () => { const w = await signedIn({ used: { groq: 20 } }); expect(await w.gate.sound(press(), GROQ, 'en')).toEqual({ ok: false, code: 'LIMIT', left: 0 }); });
  it('an answer in another form, an unknown code, a page of a proxy', async () => {
    for (const [r, code] of [[() => json({ ok: true, words: 'x' }), 'BAD_ANSWER'], [() => json({ ok: false, code: 'ODD' }, 502), 'PROVIDER'], [() => new Response('<html>', { status: 502 }), 'PROVIDER'], [() => new Response('<html>'), 'BAD_ANSWER']] as const) { const w = await signedIn(); w.answer.with = r; expect(await w.gate.sound(press(), GROQ, 'en')).toEqual({ ok: false, code }); }
  });
});

describe('time limits', () => {
  it.each([['sound', 65_000], ['words', 45_000], ['cloud', 12_000]] as const)('%s waits %s ms and then says so, also when the answer began and stopped', async (what, ms) => {
    const w = await signedIn(); vi.useFakeTimers(); try {
      // The head of the answer comes, its text never does.
      w.answer.with = c => ({ ok: true, status: 200, json: () => new Promise((_, no) => c.signal!.addEventListener('abort', () => no(new Error('aborted')))) }) as unknown as Response;
      let out: unknown = null; void (what === 'sound' ? w.gate.sound(press(), GROQ, 'en') : what === 'words' ? w.gate.words(REQUEST) : w.gate.cloud()).then(r => { out = r; });
      await vi.advanceTimersByTimeAsync(ms - 100); expect(out).toBeNull(); await vi.advanceTimersByTimeAsync(200); expect(out).toEqual({ ok: false, code: 'SLOW' });
    } finally { vi.useRealTimers(); }
  });
});

describe('words for the summary', () => {
  const good = { ok: true, engine: 'x', lines: [{ part: 'child', child: 'Child A', text: 'Did a forward roll.', quote: 'did a forward roll', n: 1 }], dropped: [], sent: '{}', ms: 5, left: { cloudflare: 20, groq: 18, sarvam: 20 } };
  it('goes to class-summary with these fields only', async () => {
    const w = await signedIn(); w.answer.with = () => json(good); const r = await w.gate.words({ ...REQUEST, names: ['Mira'], sound: 'x' } as never); expect(r).toEqual({ ...good, left: 18 }); expect(w.calls).toHaveLength(1); expect(w.calls[0].url).toBe('https://x.test/functions/v1/voice-lab/class-summary'); expect(JSON.parse(String(w.calls[0].body))).toEqual(REQUEST);
  });
  it('a number as the count is taken too', async () => { const w = await signedIn(); await w.gate.cloud(); w.answer.with = () => json({ ...good, left: 7 }); expect(await w.gate.words(REQUEST)).toMatchObject({ left: 7 }); expect(w.gate.left()?.groq).toBe(7); });
  it('a server from before this door (it answers INVALID to an unknown one) is said plainly', async () => { const w = await signedIn(); w.answer.with = () => json({ ok: false, code: 'INVALID' }, 400); expect(await w.gate.words(REQUEST)).toEqual({ ok: false, code: 'NOT_THERE_YET' }); expect(say('NOT_THERE_YET')).toMatch(/not there yet/i); });
  it('a child who is not hidden stays on the phone, and so does the whole request', async () => { const w = await signedIn(); for (const children of [['Mira'], ['Child A', 'Kabir']]) expect(await w.gate.words({ ...REQUEST, children })).toEqual({ ok: false, code: 'NAMES_NOT_HIDDEN' }); expect(w.calls).toHaveLength(0); });
  it('bad form and too much', async () => { const w = await signedIn(); w.answer.with = () => json({ ok: true, lines: 3 }); expect(await w.gate.words(REQUEST)).toEqual({ ok: false, code: 'BAD_ANSWER' }); w.calls.length = 0; expect(await w.gate.words({ ...REQUEST, passages: [{ n: 1, text: 'x'.repeat(100_001) }] })).toEqual({ ok: false, code: 'TOO_LARGE' }); expect(w.calls).toHaveLength(0); });
  it('a failure after the prompt had left says what had left, whichever way the server writes it', async () => {
    const w = await signedIn(), ask = async (sent: unknown) => { w.answer.with = () => json({ ok: false, code: 'BAD_ANSWER', left: 6, sent }, 502); return w.gate.words(REQUEST); };
    expect(await ask('the prompt')).toEqual({ ok: false, code: 'BAD_ANSWER', left: 6, sent: 'the prompt' }); expect(await ask([{ url: 'u', body: 'one' }, { url: 'u', body: 'two' }])).toMatchObject({ sent: 'one\n\ntwo' });
    for (const none of [undefined, '', [], 5, [{ body: 5 }]]) expect(await ask(none)).toEqual({ ok: false, code: 'BAD_ANSWER', left: 6 });
    w.answer.with = () => json({ ok: true, lines: 3, sent: 'the prompt' }); expect(await w.gate.words(REQUEST)).toEqual({ ok: false, code: 'BAD_ANSWER', sent: 'the prompt' });
  });
  it('a failure of sound carries no prompt', async () => { const w = await signedIn(); w.answer.with = () => json({ ok: false, code: 'FULL', sent: 'x' }, 502); expect(await w.gate.sound(press(), GROQ, 'en')).toEqual({ ok: false, code: 'FULL' }); });
  it('a sign-in the server refuses is over', async () => { const w = await signedIn(); w.answer.with = () => json({ ok: false, code: 'SIGN_IN' }, 401); /* It had left by then, unlike a request without a sign-in (above): so it says what left. */ expect(await w.gate.words(REQUEST)).toEqual({ ok: false, code: 'SIGN_IN', sent: String(w.calls[0].body) }); await Promise.resolve(); w.answer.with = null; expect(await w.again().cloud()).toEqual({ ok: false, code: 'SIGN_IN' }); });
});

it('every code has plain words, an unknown one too', () => { for (const c of [...Object.keys(LAB_ERRORS), ...Object.keys(WORDS), 'SOMETHING']) expect(say(c)).toMatch(/^[A-Z].{8,}[.]$/s); });
