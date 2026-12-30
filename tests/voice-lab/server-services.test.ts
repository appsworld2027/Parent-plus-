// The one optional last argument of services.ts (CONTRACT.md section 5): without it the live app's requests are as before, with it the lab gets another model and the time of each word.
import { expect, it, vi } from 'vitest';
import { hear, hearHindi, think } from '../../supabase/functions/_shared/review/services';
import { ENV, json } from './server-support';
const never = () => new AbortController().signal, bytes = new Uint8Array([1, 2, 3]), fake = (...a: unknown[]) => { const f = vi.fn(async (_u: string | URL | Request, _i?: RequestInit) => json(a[Math.min(f.mock.calls.length, a.length) - 1])); return f; };
const groq = { text: 'Hello all. Bye now.', segments: [{ start: 0, end: 1, text: ' Hello all.' }, { start: 1.2, end: 2, text: ' Bye now.' }], words: [{ word: 'Hello', start: 0, end: 0.4 }, { word: 'all', start: 0.5, end: 1 }, { word: 'Bye', start: 1.2, end: 1.5 }, { word: 'now', start: 1.6, end: 2 }] };
const cf = { success: true, result: { text: 'Hello all.', segments: [{ start: 0, end: 1, text: 'Hello all.', words: [{ word: 'Hello', start: 0, end: 0.4 }, { word: 'all.', start: 0.5, end: 1 }] }] } };
const fields = (f: ReturnType<typeof fake>, n = 0) => [...(f.mock.calls[n][1]!.body as FormData)].map(([k, v]) => [k, typeof v === 'string' ? v : (v as File).name]);

it('Groq, word times: only the wish for them is added to the form; each piece brings its end and its words', async () => {
  const plain = fake(groq), more = fake(groq); const usual = await hear(ENV, ['groq'], bytes, 'wav', 'en', never(), 5000, plain); const r = await hear(ENV, ['groq'], bytes, 'wav', 'en', never(), 5000, more, false, { wordTimes: true });
  expect(fields(plain).map(x => x[0])).toEqual(['file', 'model', 'response_format', 'temperature', 'language']); expect(fields(more)).toEqual([...fields(plain), ['timestamp_granularities[]', 'word'], ['timestamp_granularities[]', 'segment']]);
  expect(Object.keys(usual.pieces[0])).toEqual(['start', 'text', 'noSpeech', 'sure', 'repeats']);
  expect(r.pieces.map(p => [p.end, p.words])).toEqual([[1, [{ text: 'Hello', start: 0, end: 0.4 }, { text: 'all', start: 0.5, end: 1 }]], [2, [{ text: 'Bye', start: 1.2, end: 1.5 }, { text: 'now', start: 1.6, end: 2 }]]]);
});
it('Cloudflare, word times: the request is the same to the letter, they come anyway', async () => {
  const plain = fake(cf), more = fake(cf); const usual = await hear(ENV, ['cloudflare'], bytes, 'wav', undefined, never(), 5000, plain); const r = await hear(ENV, ['cloudflare'], bytes, 'wav', undefined, never(), 5000, more, false, { wordTimes: true });
  expect(more.mock.calls[0][1]!.body).toBe(plain.mock.calls[0][1]!.body); expect(usual.pieces[0]).not.toHaveProperty('words'); expect(r.pieces[0].words).toEqual([{ text: 'Hello', start: 0, end: 0.4 }, { text: 'all.', start: 0.5, end: 1 }]);
});
it('an answer without pieces, or with words that are no words, breaks nothing', async () => {
  const r = await hear(ENV, ['groq'], bytes, 'wav', undefined, never(), 5000, fake({ text: 'Hello', words: [{ word: 'Hello', start: 0, end: 1 }, null, { word: 3 }, { word: 'x', start: 'a', end: 2 }] }), false, { wordTimes: true }); expect(r.pieces).toMatchObject([{ start: 0, text: 'Hello', words: [{ text: 'Hello', start: 0, end: 1 }] }]);
});
it('another model, for sound and for words', async () => {
  const f = fake(groq), t = fake({ choices: [{ finish_reason: 'stop', message: { content: '{"a":1}' } }] }); await hear(ENV, ['groq'], bytes, 'wav', undefined, never(), 5000, f, false, { model: 'other-ear' }); expect(fields(f)).toContainEqual(['model', 'other-ear']);
  const c = fake(cf); await hear(ENV, ['cloudflare'], bytes, 'wav', undefined, never(), 5000, c, false, { model: '@cf/x/ear' }); expect(String(c.mock.calls[0][0])).toMatch(/\/ai\/run\/@cf\/x\/ear$/);
  const q = { name: 'n', system: 'S', user: 'U', schema: { type: 'object' }, tokens: 100, sample: {} }; await think(ENV, ['groq'], q, [], never(), 5000, t); await think(ENV, ['groq'], q, [], never(), 5000, t, { model: 'small' });
  const [a, b] = t.mock.calls.map(c => String(c[1]!.body)); expect(b).toBe(a.replace('"openai/gpt-oss-120b"', '"small"')); expect(b).not.toBe(a);
});
it('Hindi in Urdu letters: the second question has the same wishes', async () => {
  const f = fake({ text: 'آج', segments: [{ start: 0, end: 1, text: 'آج' }] }, { text: 'आज', segments: [{ start: 0, end: 1, text: 'आज' }], words: [{ word: 'आज', start: 0, end: 1 }] });
  const r = await hearHindi(ENV, ['groq'], bytes, 'wav', never(), 5000, async () => true, f, { model: 'm2', wordTimes: true }); expect(r[0].words).toEqual([{ text: 'आज', start: 0, end: 1 }]); expect(fields(f, 1)).toEqual(expect.arrayContaining([['model', 'm2'], ['language', 'hi'], ['timestamp_granularities[]', 'word']]));
});
