// The Voice lab's contract (docs/product/voice-lab/CONTRACT.md): one shape for every engine, one list of errors, limits that fit together. The samples are checked by the typecheck, the rest here.
import { expect, it } from 'vitest';
import client from '../../config/public-client.json';
import { LAB, LAB_ERRORS, PHONE_ERRORS, FAILED, SERVICES, DO, REASONS, DROPS, KINDS, LAB_PATH, WHOLE_OF_A_REQUEST,
  type Feedback, type Provider, type Recorder, type Result, type Sent, type Transcriber, type Transcript } from '../../supabase/functions/_shared/voice-lab/contract';

const option = { id: 'groq-whisper', kind: 'transcriber', name: 'Whisper on Groq', place: 'cloud', service: 'groq', sound: 'leaves', cost: 'Free', limit: '20 a day here', maker: 'https://groq.com', licence: 'MIT', scoreTrusted: false, live: false } as const;
const heard: Transcript = { engine: 'groq-whisper', text: 'Mira was brave', pieces: [{ from: 0, to: 1.5, text: 'Mira was brave' }],
  words: [{ text: 'Mira', from: 0, to: 0.5, timed: 'estimated', score: null }, { text: 'was', from: 0.5, to: 0.8, timed: 'engine', score: 0.4 }, { text: 'brave', from: 0.8, to: 1.5, timed: 'engine', score: 0.9 }], ms: 900, firstMs: null, lagMs: null };
const sent: Sent = { service: 'groq', method: 'POST', url: 'https://api.groq.com/openai/v1/chat/completions', body: '{"model":"m"}', ms: 5, bytes: 13, status: 200, raw: '{}' };

it('one answer shape: an answer or a plain error, never both', () => {
  const answers: Result<Transcript>[] = [{ ok: true, ...heard }, { ok: false, code: 'LIMIT', left: { cloudflare: 3, groq: 0, sarvam: 20 } }];
  for (const a of answers) if (a.ok) expect(a.words.map(w => w.text).join(' ')).toBe(a.text); else expect(LAB_ERRORS[a.code].say).toBeTruthy();
});
it('one interface for every kind', () => {
  const transcriber: Transcriber = { option, status: async () => ({ state: 'needs-key', why: 'No key on the server' }), run: async () => ({ ok: false, code: 'NEEDS_KEY' }) };
  const recorder: Recorder = { option: { ...option, id: 'raw', kind: 'recorder', place: 'phone', service: null, sound: 'stays' }, status: async () => ({ state: 'ready', why: '' }), run: async () => ({ ok: false, code: 'MIC_REFUSED' }) };
  const all: Provider<never, unknown>[] = [transcriber, recorder]; for (const p of all) { expect(KINDS).toContain(p.option.kind); expect(p.option.id).toMatch(LAB.id); }
});
it('every error has a status and words a founder understands; no code stands in both lists', () => {
  for (const [code, e] of Object.entries(LAB_ERRORS)) { expect(e.say, code).toMatch(/^[A-Z].{8,140}[.?]$/); expect(e.say, code).not.toMatch(/HTTP|JSON|null|undefined|API|server error/i); }
  for (const c of PHONE_ERRORS) expect(LAB_ERRORS[c].status, c).toBe(0);
  for (const [c, e] of Object.entries(LAB_ERRORS)) if (e.status === 0) expect(PHONE_ERRORS, c).toContain(c); else expect(e.status, c).toBeGreaterThanOrEqual(400);
  for (const c of FAILED) expect(LAB_ERRORS[c].status, c).toBeGreaterThanOrEqual(400);
});
it('the longest recording fits: 180 seconds of WAV at 16 kHz, 16 bit, one channel', () => {
  expect(44 + LAB.seconds * LAB.rate * 2).toBeLessThanOrEqual(LAB.soundBytes); expect(LAB.pieceSeconds).toBeLessThanOrEqual(3); expect(LAB.usesPerDay).toBe(20);
});
it('the server answers before the page gives up', () => { for (const k of ['transcribe', 'feedback'] as const) expect(LAB.serverMs[k]).toBeLessThan(LAB.pageMs[k]); });
it('what was sent names no key and no account, and the body is the very text that left', () => {
  expect([...WHOLE_OF_A_REQUEST].sort()).toEqual(['body', 'method', 'url']); expect(Object.keys(sent)).not.toContain('headers'); expect(typeof sent.body).toBe('string');
});
it('a feedback line always carries its words and where they stand', () => {
  const words = 'Mira was brave', f: Feedback = { engine: 'groq-feedback', coach: [{ text: 'Mira was brave today.', quote: words, from: 0, to: 14, child: null }], parent: [], children: [{ text: 'Brave.', quote: words, from: 0, to: 14, child: 0 }], next: [], unsure: [], dropped: [{ part: 'next', text: 'Try a cartwheel.', quote: '', why: 'NO_SOURCE' }], withheld: [], labels: [{ label: 'Child A', name: 'Mira' }], sent: [sent], ms: 5 };
  for (const l of [...f.coach, ...f.children]) expect(words.slice(l.from, l.to)).toBe(l.quote); for (const d of f.dropped) expect(DROPS).toHaveProperty(d.why);
});
it('the reasons for a doubt are the founder’s, and one listener alone is said', () => { expect(Object.keys(REASONS).sort()).toEqual(['HEARD_DIFFERENTLY', 'LOUD_NOISE', 'LOW_SCORE', 'NEAR_NAME', 'ONE_LISTENER']); });
it('every door is one address, and every service is counted', () => {
  expect(LAB_PATH).toBe('/functions/v1/voice-lab/'); expect(new Set(DO).size).toBe(DO.length); for (const d of DO) expect(d).toMatch(/^[a-z]+(-[a-z]+)?$/); expect(SERVICES).toEqual(['cloudflare', 'groq', 'sarvam']); expect(client.supabaseUrl).toMatch(/^https:/);
});
