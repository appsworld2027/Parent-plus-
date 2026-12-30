// Sound in, words out: what is refused before anything is sent, how each listener is asked, what comes back, and that every call is counted (VL-B-09, VL-G-01, 02, 06, 07, 08).
import { describe, expect, it, vi } from 'vitest';
import { LAB, LAB_ERRORS } from '../../supabase/functions/_shared/voice-lab/contract';
import { transcriptOf } from '../../supabase/functions/voice-lab/hear/transcript';
import { ENV, json, lab, sound, wav, type Answer } from './server-support';

const groq = (text = ' Mira was brave, aaj accha tha.', words: [string, number, number][] = [['Mira', 0.1, 0.4], ['was', 0.5, 0.7], ['brave', 0.7, 1.1], ['aaj', 1.2, 1.4], ['accha', 1.4, 1.7], ['tha', 1.7, 1.9]]) => ({ text, segments: [{ start: 0, end: 2, text, no_speech_prob: 0.9, avg_logprob: -3, compression_ratio: 1 }], words: words.map(([word, start, end]) => ({ word, start, end })) });
const cf = { success: true, errors: [], result: { text: 'Mira was brave.', segments: [{ start: 0, end: 1.5, text: 'Mira was brave.', words: [{ word: ' Mira', start: 0.1, end: 0.4 }, { word: ' was', start: 0.5, end: 0.7 }, { word: ' brave.', start: 0.7, end: 1.1 }] }] } };
const sarvam = { request_id: 'r', transcript: 'Mira बहुत brave थी।', language_code: 'hi-IN', words: [{ text: 'Mira', start: 0.1, end: 0.4 }, { text: 'बहुत', start: 0.5, end: 0.7 }, { text: 'brave', start: 0.7, end: 1.1 }, { text: 'थी।', start: 1.2, end: 1.4 }] };
const each = [['cloudflare-whisper', 'cloudflare', cf], ['groq-whisper', 'groq', groq()], ['groq-whisper-turbo', 'groq', groq()], ['sarvam-saaras', 'sarvam', sarvam]] as const;
const form = (b: unknown) => Object.fromEntries([...(b as FormData)].filter(([, v]) => typeof v === 'string'));

describe('what comes back', () => {
  it.each(each)('%s: words with their times, no score of its own, one request used', async (engine, service, said) => {
    const w = lab({ answer: () => json(said) }), r = await w.ask('transcribe', sound(wav(2), engine)); expect(r.body).toMatchObject({ ok: true, engine, firstMs: null, lagMs: null, left: { [service]: 19 } }); expect(w.caught).toHaveLength(1); expect(w.used[service]).toBe(1);
    expect(r.body.text).toBe(r.body.words.map((x: any) => x.text).join(' ')); expect(r.body.words[0]).toEqual({ text: 'Mira', from: 0.1, to: 0.4, timed: 'engine', score: null }); expect(r.body.words.every((x: any) => x.timed === 'engine' && x.score === null)).toBe(true); expect(r.body.pieces[0].text).toBe(r.body.text);
  });
  it('stops and commas stay with their word', async () => { const r = await lab({ answer: () => json(groq()) }).ask('transcribe', sound()); expect(r.body.text).toBe('Mira was brave, aaj accha tha.'); expect(r.body.words[2].text).toBe('brave,'); });
  it('a silence in the middle is not sent, and the times are those of the recording', async () => {
    const w = lab({ answer: () => json(groq(' One two.', [['One', 0.2, 0.6], ['two', 2, 2.4]])) }), r = await w.ask('transcribe', sound(wav(8, { quiet: [[1, 7]] }))); const file = (w.caught[0].body as FormData).get('file') as File; expect(file.size).toBeLessThan(wav(3).length);
    expect(r.body.words[0].from).toBeCloseTo(0.2, 1); expect(r.body.words[1].from).toBeGreaterThan(6.7); expect(r.body.words[1].to).toBeLessThanOrEqual(8);
  });
  it('a word the engine gave no time for lies between its neighbours, by its length, and says so', () => {
    const t = transcriptOf('x', [{ start: 0, end: 4, text: 'aa bb cccccc dd', noSpeech: null, sure: null, repeats: null, words: [{ text: 'aa', start: 0, end: 1 }, { text: 'dd', start: 3, end: 4 }] }], 4, s => s, 1)!; expect(t.words.map(x => [x.from, x.to, x.timed])).toEqual([[0, 1, 'engine'], [1, 1.5, 'estimated'], [1.5, 3, 'estimated'], [3, 4, 'engine']]);
  });
  it('no times at all, a word cut in pieces, a stop alone, times that run backwards', () => {
    const p = (text: string, words: [string, number, number][], more = {}) => ({ start: 0, end: 2, text, noSpeech: null, sure: null, repeats: null, words: words.map(([t, start, end]) => ({ text: t, start, end })), ...more });
    expect(transcriptOf('x', [p('ab cd', [])], 2, s => s, 1)!.words.map(x => [x.from, x.to, x.timed])).toEqual([[0, 1, 'estimated'], [1, 2, 'estimated']]);
    expect(transcriptOf('x', [p('क्लास अच्छी थी ।', [['क्ला', 0, 0.5], ['स', 0.5, 0.8], ['अच्छी', 1, 1.5], ['थी', 1.5, 2]])], 2, s => s, 1)!.words.map(x => [x.text, x.from, x.to])).toEqual([['क्लास', 0, 0.8], ['अच्छी', 1, 1.5], ['थी।', 1.5, 2]]);
    const odd = transcriptOf('x', [p('a1 b1 c1', [['a1', 1, 0.5], ['b1', 0.2, 9], ['c1', -1, 3]]), p('Later on', [], { start: 1, end: null })], 2, s => s, 1)!; let last = 0; for (const x of odd.words) { expect(x.from).toBeGreaterThanOrEqual(last); expect(x.to).toBeGreaterThanOrEqual(x.from); expect(x.to).toBeLessThanOrEqual(2); last = x.from; }
  });
  it('sentences Whisper learned from films, and loops, are left out; the rest keeps its own times', async () => {
    const r = await lab({ answer: () => json({ text: 'x', segments: [{ start: 0, end: 1, text: 'Thanks for watching!' }, { start: 1, end: 2, text: 'Good class.' }], words: [{ word: 'Good', start: 1.1, end: 1.4 }, { word: 'class', start: 1.5, end: 1.9 }] }) }).ask('transcribe', sound()); expect(r.body.text).toBe('Good class.'); expect(r.body.words[0].from).toBe(1.1);
  });
});
describe('how each is asked', () => {
  it.each([['auto', undefined, 'unknown'], ['hinglish', undefined, 'hi-IN'], ['en', 'en', 'en-IN'], ['hi', 'hi', 'hi-IN']])('%s: Whisper is told %s, Saaras %s', async (language, whisper, saaras) => {
    const w = lab({ answer: u => json(u.includes('cloudflare') ? cf : u.includes('groq') ? groq() : sarvam) }); for (const [engine] of each) await w.ask('transcribe', sound(wav(2), engine, language));
    expect(JSON.parse(String(w.caught[0].body)).language).toBe(whisper); expect(form(w.caught[1].body)).toEqual({ model: 'whisper-large-v3', response_format: 'verbose_json', temperature: '0', 'timestamp_granularities[]': 'segment', ...(whisper && { language: whisper }) }); expect(form(w.caught[2].body).model).toBe('whisper-large-v3-turbo');
    expect(w.caught[3]).toMatchObject({ url: 'https://api.sarvam.ai/speech-to-text', method: 'POST', headers: { 'api-subscription-key': ENV.SARVAM_API_KEY } }); expect(form(w.caught[3].body)).toEqual({ model: 'saaras:v4', mode: 'codemix', language_code: saaras, timestamp_granularity: 'word' });
  });
  it('Hindi in Urdu letters: the second question counts too, and the words are those of the second (VL-G-02)', async () => {
    let n = 0; const w = lab({ answer: () => json(n++ ? groq('आज अच्छा था', []) : groq('آج اچھا تھا', [])) }), r = await w.ask('transcribe', sound()); expect(r.body).toMatchObject({ ok: true, text: 'आज अच्छा था', left: { groq: 18 } }); expect([w.caught.length, w.used.groq]).toEqual([2, 2]);
  });
  it('one request left: the second question is not sent, the first answer stays', async () => { const w = lab({ used: { groq: 19 }, answer: () => json(groq('آج اچھا تھا', [])) }), r = await w.ask('transcribe', sound()); expect(r.body).toMatchObject({ ok: true, text: 'آج اچھا تھا', left: { groq: 0 } }); expect([w.caught.length, w.used.groq]).toEqual([1, 20]); });
});
describe('refused before anything is counted or sent', () => {
  const video = Uint8Array.from([0, 0, 0, 16, ...[...'ftypisom'].map(c => c.charCodeAt(0)), 0, 0, 0, 0, 0, 0, 0, 44, ...[...'moov'].map(c => c.charCodeAt(0)), 0, 0, 0, 36, ...[...'hdlr'].map(c => c.charCodeAt(0)), 0, 0, 0, 0, 0, 0, 0, 0, ...[...'vide'].map(c => c.charCodeAt(0)), ...Array(12).fill(0)]);
  it.each([['silence', wav(5, { quiet: [[0, 5]] }), 'NO_SPEECH'], ['too long', wav(182), 'TOO_LONG'], ['too large', wav(190), 'TOO_LARGE'], ['no sound', new TextEncoder().encode('hello hello hello'), 'NOT_SOUND'], ['a video', video, 'NOT_SOUND'], ['an MP3', Uint8Array.from([0xff, 0xfb, 0x90, 0, ...Array(400).fill(0)]), 'NOT_SOUND'], ['an empty WAV', wav(0), 'NOT_SOUND'], ['two channels', wav(1, { channels: 2 }), 'NOT_SOUND'], ['another rate', wav(1, { rate: 44100 }), 'NOT_SOUND'], ['24 bit', wav(1, { width: 24 }), 'NOT_SOUND'], ['nothing', new Uint8Array(0), 'NOT_SOUND']])('%s (VL-G-07, VL-B-09)', async (_w, bytes, code) => {
    const w = lab(), r = await w.ask('transcribe', sound(bytes)); expect(r.body).toEqual({ ok: false, code }); expect(r.status).toBe(LAB_ERRORS[code as 'TOO_LONG'].status); expect([w.db, w.caught]).toEqual([[], []]);
  });
  it('180 seconds go; Saaras takes 30', async () => { const w = lab({ answer: u => json(u.includes('sarvam') ? sarvam : groq()) }); expect((await w.ask('transcribe', sound(wav(LAB.seconds)))).body.ok).toBe(true); expect((await w.ask('transcribe', sound(wav(31), 'sarvam-saaras'))).body.code).toBe('TOO_LONG'); expect((await w.ask('transcribe', sound(wav(30), 'sarvam-saaras'))).body.ok).toBe(true); expect(w.used).toEqual({ cloudflare: 0, groq: 1, sarvam: 1 }); });
  it('a file with a second, false head is as long as its sound, not as it says (VL-B-09)', async () => {
    /** The head that counts, then one that claims `rate`, then the sound. */
    const two = (seconds: number, rate: number) => { const b = wav(seconds), extra = b.slice(12, 36), out = new Uint8Array(b.length + 24); new DataView(extra.buffer).setUint32(12, rate, true); out.set(b.subarray(0, 36)); out.set(extra, 36); out.set(b.subarray(36), 60); new DataView(out.buffer).setUint32(4, out.length - 8, true); return out; };
    const w = lab({ answer: u => json(u.includes('sarvam') ? sarvam : groq()) }); for (const [bytes, engine] of [[two(120, LAB.rate * 8), 'sarvam-saaras'], [two(31, LAB.rate * 2), 'sarvam-saaras'], [two(182, LAB.rate * 8), 'groq-whisper']] as const) expect((await w.ask('transcribe', sound(bytes, engine))).body, engine).toEqual({ ok: false, code: 'TOO_LONG' }); expect([w.db, w.caught]).toEqual([[], []]);
    expect((await w.ask('transcribe', sound(two(20, LAB.rate / 8), 'sarvam-saaras'))).body.ok).toBe(true);
  });
  it('a head of an odd length, behind which a second, shorter sound could be hidden, is no sound', async () => {
    const b = wav(40), out = new Uint8Array(b.length + 2); out.set(b.subarray(0, 36)); out.set(b.subarray(36), 38); new DataView(out.buffer).setUint32(16, 17, true); new DataView(out.buffer).setUint32(4, out.length - 8, true);
    const w = lab(); expect((await w.ask('transcribe', sound(out, 'sarvam-saaras'))).body).toEqual({ ok: false, code: 'NOT_SOUND' }); expect([w.db, w.caught]).toEqual([[], []]);
  });
  it('an engine or a language nobody knows, a field nobody asked for, two sounds, no sound', async () => {
    const two = sound(); two.append('sound', new Blob([wav(1) as BlobPart])); const none = new FormData(); none.append('engine', 'groq-whisper'); none.append('language', 'auto'); const word = new FormData(); word.append('engine', 'groq-whisper'); word.append('language', 'auto'); word.append('sound', 'x');
    const w = lab(); for (const b of [sound(wav(1), 'shruti'), sound(wav(1), 'groq-whisper', 'fr'), sound(wav(1), 'groq-whisper', 'auto', { names: 'Mira' }), two, none, word, '{}']) expect((await w.ask('transcribe', b)).body).toEqual({ ok: false, code: 'INVALID' }); expect([w.db, w.caught]).toEqual([[], []]);
  });
  it.each([...each.map(([e, s]) => [e, `${s.toUpperCase()}_ZDR_CONFIRMED`]), ['cloudflare-whisper', 'CLOUDFLARE_API_TOKEN'], ['groq-whisper', 'GROQ_API_KEY'], ['sarvam-saaras', 'SARVAM_API_KEY']])('%s without %s: needs key', async (engine, setting) => { for (const v of [undefined, '', ...(setting.endsWith('CONFIRMED') ? ['no', 'YES', 'true'] : [])]) { const w = lab({ env: { ...ENV, [setting]: v } }); expect((await w.ask('transcribe', sound(wav(2), engine))).body).toEqual({ ok: false, code: 'NEEDS_KEY' }); expect([w.db, w.caught]).toEqual([[], []]); } });
});
describe('counting (VL-G-01, 02)', () => {
  it('the 21st is not sent, and the page hears what is left', async () => { const w = lab({ answer: () => json(groq()) }); for (let i = 0; i < 20; i++) expect((await w.ask('transcribe', sound(wav(1)))).body.left.groq).toBe(19 - i); const r = await w.ask('transcribe', sound(wav(1), 'groq-whisper-turbo')); expect(r.body).toEqual({ ok: false, code: 'LIMIT', left: { cloudflare: 20, groq: 0, sarvam: 20 } }); expect(w.caught).toHaveLength(20); });
  it('the count cannot be made: nothing is sent', async () => { for (const db of [async () => { throw new Error('x'); }, async () => ({ ok: false, code: 'PGRST202', hint: '', body: null }), async () => ({ ok: true, code: '', hint: '', body: 5 })]) { const w = lab({ db }); expect((await w.ask('transcribe', sound())).body).toEqual({ ok: false, code: 'UNAVAILABLE' }); expect(w.caught).toEqual([]); } });
  const boom = () => { throw new TypeError('network secret'); };
  it.each<[string, Answer, string]>([['full', () => json({ error: { message: 'secret' } }, 429), 'FULL'], ['away', () => json({}, 503), 'FULL'], ['at fault', () => json({}, 500), 'PROVIDER'], ['refusing', () => json({}, 401), 'PROVIDER'], ['not reachable', boom, 'PROVIDER'], ['without JSON', () => new Response('<html>secret'), 'BAD_ANSWER'], ['with nothing of use', () => json({ x: 'secret' }), 'BAD_ANSWER'], ['empty', () => new Response(null, { status: 204 }), 'BAD_ANSWER']])('a service that is %s: counted, and no word of the service in the answer', async (_w, answer, code) => {
    for (const [engine, service] of each) { const w = lab({ answer }), r = await w.ask('transcribe', sound(wav(1), engine)); expect(r.body, engine).toEqual({ ok: false, code, left: { cloudflare: 20, groq: 20, sarvam: 20, [service]: 19 } }); expect([w.caught.length, w.used[service]]).toEqual([1, 1]); }
  });
  it('nobody spoke: said so, used, and no invented sentence', async () => { for (const text of ['', ' Thank you.', 'Thanks for watching!']) { const w = lab({ answer: () => json({ text, segments: text ? [{ start: 0, end: 1, text }] : [] }) }), r = await w.ask('transcribe', sound()); expect(r.body).toMatchObject({ ok: false, code: 'NO_SPEECH', left: { groq: 19 } }); expect(r.text).not.toMatch(/thank/i); } });
});
describe('a slow service (VL-G-08)', () => {
  it.each([['stops when told', true], ['never lets go', false]])('one that %s ends before the page gives up', async (_w, listens) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }); try {
      let got: any, at = 0; const began = Date.now(), w = lab({ answer: (_u, i) => new Promise((_ok, no) => { if (listens) i.signal!.addEventListener('abort', () => no(new Error('stopped'))); }) }); void w.ask('transcribe', sound(wav(1))).then(r => { got = r; at = Date.now() - began; });
      for (let i = 0; i < 50; i++) await new Promise(ok => setImmediate(ok)); await vi.advanceTimersByTimeAsync(LAB.serverMs.transcribe + 10); expect(got.body).toMatchObject({ ok: false, code: 'SLOW', left: { groq: 19 } }); expect(at).toBeLessThan(LAB.pageMs.transcribe); expect(w.caught).toHaveLength(1);
    } finally { vi.useRealTimers(); }
  });
});
