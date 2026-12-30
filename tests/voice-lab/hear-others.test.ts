// The browser's speech service, the cloud engines through our own server, the Hindi model, and the one list of all (VL-B-01, B-10, B-13, B-15).
import { expect, it, vi } from 'vitest';
import type { Lab } from '../../admin/voice-lab/tab';
import { browserSpeech, type Speech } from '../../admin/voice-lab/hear/browser';
import { cloudTranscribers } from '../../admin/voice-lab/hear/cloud';
import { allEngines, transcribers } from '../../admin/voice-lab/hear/list';
import { LAB, LAB_ERRORS, type Failure, type Option, type OptionsAnswer, type Result, type Transcript } from '../../supabase/functions/_shared/voice-lab/contract';
import { spoken } from './hear-sounds';

const how = (signal = new AbortController().signal) => ({ signal }), sound = spoken([[1, 0.3]]), input = { sound, language: 'hi' as const, names: ['Secret Name'] };
const option = (more: Partial<Option> = {}): Option => ({ id: 'groq-whisper', kind: 'transcriber', name: 'Whisper on Groq', place: 'cloud', service: 'groq', sound: 'leaves', cost: 'Free', limit: '20 a day', maker: 'https://groq.com', licence: 'MIT', scoreTrusted: false, live: false, ...more });
const heard: Transcript = { engine: 'groq-whisper', text: 'hello', pieces: [], words: [{ text: 'hello', from: 0, to: 1, timed: 'engine', score: null }], ms: 500, firstMs: null, lagMs: null };
function labOf(o: { options?: { option: Option; status: { state: 'ready' | 'needs-key'; why: string } }[] | Failure; online?: () => boolean; heard?: Result<Transcript> | (() => Promise<Result<Transcript>>) }) {
  const asked: { what: string; body: unknown; signal?: AbortSignal }[] = [];
  const lab = { online: o.online ?? (() => true), ask: async (what: string, body: unknown, signal?: AbortSignal) => {
    asked.push({ what, body, signal }); if (what === 'options') return Array.isArray(o.options) ? { ok: true, options: o.options, left: { cloudflare: 1, groq: 1, sarvam: 1 }, day: '2026-12-30', original: '' } satisfies Result<OptionsAnswer> : o.options ?? { ok: false, code: 'UNAVAILABLE' };
    return typeof o.heard === 'function' ? o.heard() : o.heard ?? { ok: true, ...heard };
  } } as unknown as Lab; return { lab, asked };
}
const ready = { state: 'ready' as const, why: '' };

it('every listening option of the server becomes an engine with its own status; others do not', async () => {
  const { lab } = labOf({ options: [{ option: option(), status: ready }, { option: option({ id: 'sarvam', service: 'sarvam' }), status: { state: 'needs-key', why: 'No key yet.' } }, { option: option({ id: 'groq-feedback', kind: 'feedback' }), status: ready }] });
  const r = await cloudTranscribers(lab); if (!r.ok) throw new Error(r.code); expect(r.list.map(t => t.option.id)).toEqual(['groq-whisper', 'sarvam']); expect(await r.list[1].status()).toEqual({ state: 'needs-key', why: 'No key yet.' });
});
it('sends the engine, the language and the very bytes of the recording; never a name', async () => {
  const { lab, asked } = labOf({ options: [{ option: option(), status: ready }] }), r = await cloudTranscribers(lab); if (!r.ok) throw new Error(r.code); expect(await r.list[0].run(input, how())).toEqual({ ok: true, ...heard });
  const form = asked[1].body as FormData; expect([...form.keys()].sort()).toEqual(['engine', 'language', 'sound']); expect([form.get('engine'), form.get('language')]).toEqual(['groq-whisper', 'hi']); expect(new Uint8Array(await (form.get('sound') as Blob).arrayBuffer())).toEqual(sound); expect((form.get('sound') as Blob).type).toBe('audio/wav');
});
it('not sent at all: offline, too long for this engine, no key, stopped before', async () => {
  const none = new AbortController(); none.abort();
  for (const [code, o, signal, online] of [['OFFLINE', option(), undefined, false], ['TOO_LONG', option({ mostSeconds: 0.5 }), undefined, true], ['STOPPED', option(), none.signal, true]] as const) {
    let on = true; const { lab, asked } = labOf({ options: [{ option: o, status: ready }], online: () => on }), r = await cloudTranscribers(lab); if (!r.ok) throw new Error(r.code); on = online; expect(await r.list[0].run(input, how(signal))).toEqual({ ok: false, code }); expect(asked).toHaveLength(1);
  }
  const { lab, asked } = labOf({ options: [{ option: option(), status: { state: 'needs-key', why: 'x' } }] }), r = await cloudTranscribers(lab); if (!r.ok) throw new Error(r.code); expect(await r.list[0].run(input, how())).toEqual({ ok: false, code: 'NEEDS_KEY' }); expect(asked).toHaveLength(1);
});
it('an answer after Stop is not taken; a failure keeps its code and what is left', async () => {
  const stop = new AbortController(), { lab } = labOf({ options: [{ option: option(), status: ready }], heard: async () => { stop.abort(); return { ok: true, ...heard }; } }), r = await cloudTranscribers(lab); if (!r.ok) throw new Error(r.code); expect(await r.list[0].run(input, how(stop.signal))).toEqual({ ok: false, code: 'STOPPED' });
  const full: Failure = { ok: false, code: 'LIMIT', left: { cloudflare: 1, groq: 0, sarvam: 2 } }, b = labOf({ options: [{ option: option(), status: ready }], heard: full }), q = await cloudTranscribers(b.lab); if (!q.ok) throw new Error(q.code); expect(await q.list[0].run(input, how())).toEqual(full);
});
it('the phone engines stand there also when the server does not answer, and the page learns why the others are missing', async () => {
  const { lab } = labOf({ options: { ok: false, code: 'SLOW' } }), all = await allEngines(lab); expect(all.cloud).toEqual({ ok: false, code: 'SLOW' }); expect(all.list.map(t => t.option.id)).toEqual(['shruti', 'browser-speech', 'indic-hindi']); expect((await transcribers(lab)).map(t => t.option.id)).toEqual(['shruti', 'browser-speech', 'indic-hindi']);
  for (const t of all.list) { const s = await t.status(); expect(t.option.id).toMatch(LAB.id); expect(['ready', 'needs-download', 'not-on-this-phone']).toContain(s.state); if (s.state !== 'ready') expect(s.why).toMatch(/^[A-Z0-9].{15,}\.$/); }
});
it('offline the server is not asked for its list', async () => { const { lab, asked } = labOf({ options: [], online: () => false }); expect((await allEngines(lab)).cloud).toEqual({ ok: false, code: 'OFFLINE' }); expect(asked).toEqual([]); });

/* the browser's speech service */
type Result1 = { isFinal: boolean; 0: { transcript: string } };
class Fake implements Speech {
  static all: Fake[] = []; lang = ''; continuous = true; interimResults = false; maxAlternatives = 5; started = 0; ended = ''; onresult: Speech['onresult'] = null; onerror: Speech['onerror'] = null; onend: Speech['onend'] = null; onspeechstart: Speech['onspeechstart'] = null;
  constructor() { Fake.all.push(this); } start() { this.started++; } stop() { this.ended = 'stop'; setTimeout(() => this.onend?.()); } abort() { this.ended = 'abort'; setTimeout(() => this.onend?.()); }
  say(text: string, final = false) { const r: Result1 = { isFinal: final, 0: { transcript: text } }; this.onresult?.({ resultIndex: 0, results: [r] }); }
}
const speech = (make: (new () => Speech) | null = Fake, now = () => performance.now()) => { Fake.all = []; return browserSpeech({ make: () => make, now }); };
it('says before the first use that sound may leave the phone; says why it cannot take a recording', async () => {
  const b = speech(); expect(b.option).toMatchObject({ id: 'browser-speech', place: 'browser', sound: 'may-leave', live: true, scoreTrusted: false, service: null, ownMicrophone: true }); expect(b.option.limit).toMatch(/microphone only/i); expect(await b.status()).toEqual({ state: 'ready', why: '' });
  expect(await b.run(input, how())).toEqual({ ok: false, code: 'NOT_HERE' }); expect((await speech(null).status()).state).toBe('not-on-this-phone'); expect(await speech(null).live!({ language: 'en', names: [] }, () => {}, how())).toEqual({ ok: false, code: 'NOT_HERE' }); expect(Fake.all).toEqual([]);
});
it('live: guesses are replaced, finished phrases stay, a pause does not end the talk', async () => {
  let now = 0; const b = speech(Fake, () => now), seen: string[] = [], sure: (number | undefined)[] = [], l = await b.live!({ language: 'hinglish', names: [] }, t => { seen.push(t.text); sure.push(t.settled); }, how()); if (!l.ok) throw new Error(l.code);
  const first = Fake.all[0]; expect(first).toMatchObject({ lang: 'hi-IN', continuous: false, interimResults: true, started: 1 }); now = 1000; first.onspeechstart?.(); now = 1700; first.say('Mira'); now = 2000; first.say('Mira was brave', true); first.onend?.();
  expect(Fake.all).toHaveLength(2); now = 3000; Fake.all[1].say('today'); expect(seen).toEqual(['Mira', 'Mira was brave', 'Mira was brave today']); expect(sure).toEqual([0, 3, 3]);
  const end = l.hearing.finish(); Fake.all[1].say('today again', true); const r = await end; if (!r.ok) throw new Error(r.code);
  expect(r).toMatchObject({ engine: 'browser-speech', text: 'Mira was brave today again', firstMs: 700, lagMs: null }); for (const w of r.words) expect(w).toMatchObject({ timed: 'estimated', score: null }); expect(r.words.at(-1)!.to).toBeLessThanOrEqual(3.001); expect(Fake.all).toHaveLength(2);
});
it('the language it listens for', async () => { for (const [language, lang] of [['auto', 'en-IN'], ['en', 'en-IN'], ['hi', 'hi-IN']] as const) { const b = speech(); const l = await b.live!({ language, names: [] }, () => {}, how()); if (l.ok) l.hearing.cancel(); expect(Fake.all[0].lang).toBe(lang); } });
it('what went wrong is said; silence only begins again', async () => {
  for (const [error, code] of [['not-allowed', 'MIC_REFUSED'], ['audio-capture', 'MIC_NONE'], ['network', 'PROVIDER'], ['service-not-allowed', 'NOT_HERE'], ['language-not-supported', 'NOT_HERE']] as const) {
    const l = await speech().live!({ language: 'en', names: [] }, () => {}, how()); if (!l.ok) throw new Error(l.code); Fake.all[0].onerror?.({ error }); Fake.all[0].onend?.(); expect(await l.hearing.finish(), error).toEqual({ ok: false, code }); expect(Fake.all).toHaveLength(1); expect(LAB_ERRORS[code].say).toBeTruthy();
  }
  const l = await speech().live!({ language: 'en', names: [] }, () => {}, how()); if (!l.ok) throw new Error(l.code); Fake.all[0].onerror?.({ error: 'no-speech' }); Fake.all[0].onend?.(); expect(Fake.all).toHaveLength(2); expect(await l.hearing.finish()).toEqual({ ok: false, code: 'NO_SPEECH' });
});
it('a service that ends at once again and again is not asked for ever', async () => {
  const l = await speech(Fake, () => 0).live!({ language: 'en', names: [] }, () => {}, how()); if (!l.ok) throw new Error(l.code); for (let i = 0; i < 20; i++) Fake.all.at(-1)!.onend?.(); expect(Fake.all.length).toBeLessThan(8); expect(await l.hearing.finish()).toEqual({ ok: false, code: 'PROVIDER' });
});
it('Stop and cancel end it; words after that change nothing', async () => {
  const stop = new AbortController(), seen: string[] = [], l = await speech().live!({ language: 'en', names: [] }, t => seen.push(t.text), how(stop.signal)); if (!l.ok) throw new Error(l.code); stop.abort(); await vi.waitFor(() => expect(Fake.all[0].ended).toBe('abort')); Fake.all[0].say('late'); expect(seen).toEqual([]); expect(await l.hearing.finish()).toEqual({ ok: false, code: 'STOPPED' });
});
it('a service that never answers the end does not hold the page', async () => {
  vi.useFakeTimers(); try { const l = await speech().live!({ language: 'en', names: [] }, () => {}, how()); if (!l.ok) throw new Error(l.code); Fake.all[0].stop = () => {}; Fake.all[0].say('half a word'); const r = l.hearing.finish(); await vi.advanceTimersByTimeAsync(4000); expect(await r).toMatchObject({ ok: true, text: 'half a word' }); } finally { vi.useRealTimers(); }
});
