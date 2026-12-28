// V6.6 (10-V6.6-CHANGES 6.5): which service may be asked, in which order, and how. No service is asked here: every answer is written in this file.
import { describe, expect, test, vi } from 'vitest';
import { hear, hearHindi, readServices, ServiceFault, sortOrder, think, type Env } from '../supabase/functions/_shared/review/services';

const FULL: Env = { REVIEW_WORDS_AI: 'on', REVIEW_SORT_AI: 'on', MOMENT_NOTES_AI: 'on', CLOUDFLARE_ACCOUNT_ID: 'acc0000000000000000000000000000f', CLOUDFLARE_API_TOKEN: 'cf-token', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'groq-key', GROQ_ZDR_CONFIRMED: 'yes' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const never = () => new AbortController().signal, question = { name: 'class_notes', system: 'S', user: 'U', schema: { type: 'object' }, tokens: 4000, sample: { sample: true } };
const chat = (content: unknown, finish = 'stop') => json({ choices: [{ finish_reason: finish, message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] });
const heardCf = json({ result: { text: 'Good class.', transcription_info: { duration: 3 }, segments: [{ start: 0.2, end: 2, text: 'Good class.', no_speech_prob: 0.01, avg_logprob: -0.2, compression_ratio: 1 }] }, success: true, errors: [] });
const fake = (...answers: (() => Response | Promise<Response>)[]) => { const f = vi.fn(async (_u: string | URL | Request, _i?: RequestInit) => answers[Math.min(f.mock.calls.length, answers.length) - 1]()); return f; };

describe('who may be asked', () => {
  test('nothing is set: off', () => { for (const job of ['words', 'sort', 'moment'] as const) expect(readServices({}, job)).toEqual({ state: 'OFF', services: [] }); });
  test('the key of the live app alone switches nothing on', () => { for (const job of ['words', 'sort', 'moment'] as const) { expect(readServices({ GROQ_API_KEY: 'k' }, job).state).toBe('OFF'); expect(readServices({ GROQ_API_KEY: 'k', REVIEW_WORDS_AI: 'on', REVIEW_SORT_AI: 'on', MOMENT_NOTES_AI: 'on' }, job)).toEqual({ state: 'SETUP', services: [] }); } });
  test('each job has its own switch, and only the word "on" is on', () => {
    expect(readServices({ ...FULL, REVIEW_WORDS_AI: '' }, 'words').state).toBe('OFF'); expect(readServices({ ...FULL, REVIEW_WORDS_AI: '' }, 'sort').state).toBe('ON'); for (const v of ['true', '1', 'ON', 'yes', ' on']) expect(readServices({ ...FULL, REVIEW_SORT_AI: v }, 'sort').state).toBe('OFF');
  });
  test('Cloudflare first, Groq behind it; pictures only to Cloudflare', () => { expect(readServices(FULL, 'words').services).toEqual(['cloudflare', 'groq']); expect(readServices(FULL, 'sort').services).toEqual(['cloudflare', 'groq']); expect(readServices(FULL, 'moment').services).toEqual(['cloudflare']); expect(readServices({ ...FULL, MOMENT_NOTES_SERVICES: 'groq' }, 'moment')).toEqual({ state: 'SETUP', services: [] }); });
  test('a service without zero data retention confirmed is left out, each for itself; only "yes" is yes', () => {
    expect(readServices({ ...FULL, CLOUDFLARE_ZDR_CONFIRMED: undefined }, 'words').services).toEqual(['groq']); expect(readServices({ ...FULL, GROQ_ZDR_CONFIRMED: '' }, 'sort').services).toEqual(['cloudflare']);
    for (const v of ['true', 'on', 'no', 'YES', '1']) expect(readServices({ ...FULL, CLOUDFLARE_ZDR_CONFIRMED: v, GROQ_ZDR_CONFIRMED: v }, 'sort')).toEqual({ state: 'SETUP', services: [] });
  });
  test('half a key is no key; an account that is no id is refused', () => { expect(readServices({ ...FULL, CLOUDFLARE_API_TOKEN: '' }, 'sort').services).toEqual(['groq']); expect(readServices({ ...FULL, CLOUDFLARE_ACCOUNT_ID: 'x/../y' }, 'sort').services).toEqual(['groq']); });
  test('a setting chooses the services and their order; a name nobody knows is left out', () => { expect(readServices({ ...FULL, REVIEW_SORT_SERVICES: 'groq, cloudflare' }, 'sort').services).toEqual(['groq', 'cloudflare']); expect(readServices({ ...FULL, REVIEW_SORT_SERVICES: 'gemini,groq,groq' }, 'sort').services).toEqual(['groq']); });
  test('the stand-in stands alone, needs no key, and is never a silent backup', () => { expect(readServices({ REVIEW_SORT_AI: 'on', REVIEW_SORT_SERVICES: 'stand-in' }, 'sort')).toEqual({ state: 'ON', services: ['stand-in'] }); expect(readServices({ ...FULL, REVIEW_SORT_SERVICES: 'cloudflare,stand-in' }, 'sort').services).toEqual(['cloudflare']); });
  test('asked straight, without the confirmation, the code refuses and nothing leaves', async () => {
    const f = fake(() => chat({})), env = { ...FULL, CLOUDFLARE_ZDR_CONFIRMED: undefined, GROQ_ZDR_CONFIRMED: undefined };
    for (const s of ['cloudflare', 'groq'] as const) { await expect(think(env, [s], question, [], never(), 5000, f)).rejects.toMatchObject({ kind: 'fault' }); await expect(hear(env, [s], new Uint8Array(3), 'webm', undefined, never(), 5000, f)).rejects.toMatchObject({ kind: 'fault' }); }
    expect(f).not.toHaveBeenCalled();
  });
});

describe('how they are asked', () => {
  test('Cloudflare, words to lines: model, form, no thinking, the account in the address only', async () => {
    const f = fake(() => chat({ lines: [] })); expect(await think(FULL, ['cloudflare'], question, [], never(), 5000, f)).toEqual({ lines: [] });
    const [url, init] = f.mock.calls[0], body = JSON.parse(String(init!.body)); expect(url).toBe(`https://api.cloudflare.com/client/v4/accounts/${FULL.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`); expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer cf-token');
    expect(body).toMatchObject({ model: '@cf/google/gemma-4-26b-a4b-it', temperature: 0, max_completion_tokens: 4000, chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_schema', json_schema: { name: 'class_notes', strict: true, schema: { type: 'object' } } }, messages: [{ role: 'system', content: 'S' }, { role: 'user', content: 'U' }] }); expect(JSON.stringify(body)).not.toContain('cf-token');
  });
  test('Cloudflare, pictures: as data, never as an address', async () => { const f = fake(() => chat({ title: 'x' })); await think(FULL, ['cloudflare'], question, [Uint8Array.from([255, 216])], never(), 5000, f); expect(JSON.parse(String(f.mock.calls[0][1]!.body)).messages[1].content).toEqual([{ type: 'text', text: 'U' }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,/9g=' } }]); });
  test('Groq never gets a picture', async () => { const f = fake(() => chat({})); await expect(think(FULL, ['groq'], question, [new Uint8Array(2)], never(), 5000, f)).rejects.toMatchObject({ kind: 'fault' }); expect(f).not.toHaveBeenCalled(); });
  test('Groq, words to lines', async () => {
    const f = fake(() => chat({ lines: [] })); await think(FULL, ['groq'], question, [], never(), 5000, f); const [url, init] = f.mock.calls[0]; expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(JSON.parse(String(init!.body))).toMatchObject({ model: 'openai/gpt-oss-120b', reasoning_effort: 'low', include_reasoning: false, max_completion_tokens: 4000, response_format: { type: 'json_schema', json_schema: { strict: true } } });
  });
  test('Cloudflare, sound: base64, silence filtered, no loops, no names given as a hint', async () => {
    const f = fake(() => heardCf.clone()); expect((await hear(FULL, ['cloudflare'], Uint8Array.from([1, 2, 3]), 'webm', 'hi', never(), 5000, f)).pieces).toEqual([{ start: 0.2, text: 'Good class.', noSpeech: 0.01, sure: -0.2, repeats: 1 }]);
    expect(f.mock.calls[0][0]).toBe(`https://api.cloudflare.com/client/v4/accounts/${FULL.CLOUDFLARE_ACCOUNT_ID}/ai/run/@cf/openai/whisper-large-v3-turbo`); expect(JSON.parse(String(f.mock.calls[0][1]!.body))).toEqual({ audio: 'AQID', task: 'transcribe', vad_filter: true, condition_on_previous_text: false, language: 'hi' });
  });
  test('Groq, sound: a file of the right kind, with its parts', async () => {
    const f = fake(() => json({ text: 'Hello all.', segments: [{ start: 1, text: ' Hello all.', no_speech_prob: 0, avg_logprob: -0.1, compression_ratio: 1 }] })); expect((await hear(FULL, ['groq'], new Uint8Array(3), 'mp4', undefined, never(), 5000, f)).pieces).toHaveLength(1);
    const form = f.mock.calls[0][1]!.body as FormData; expect(f.mock.calls[0][0]).toBe('https://api.groq.com/openai/v1/audio/transcriptions'); expect([form.get('model'), form.get('response_format'), form.get('temperature'), form.get('language'), form.get('prompt')]).toEqual(['whisper-large-v3', 'verbose_json', '0', null, null]); expect((form.get('file') as File).name).toBe('sound.m4a'); expect((form.get('file') as File).type).toBe('audio/mp4');
  });
  test('a service that gives only the words', async () => { expect((await hear(FULL, ['cloudflare'], new Uint8Array(3), 'ogg', undefined, never(), 5000, fake(() => json({ result: { text: 'Good class.' }, success: true })))).pieces).toEqual([{ start: 0, text: 'Good class.', noSpeech: null, sure: null, repeats: null }]); });
  test('an answer in a fence, or in Cloudflare’s own envelope, is read', async () => { expect(await think(FULL, ['cloudflare'], question, [], never(), 5000, fake(() => chat('```json\n{"lines":[]}\n```')))).toEqual({ lines: [] }); expect(await think(FULL, ['cloudflare'], question, [], never(), 5000, fake(() => json({ result: { response: { lines: [] } }, success: true })))).toEqual({ lines: [] }); });
  test('the stand-in asks nobody', async () => { const f = fake(() => chat({})); expect(await think({}, ['stand-in'], question, [], never(), 5000, f)).toEqual({ sample: true }); expect((await hear({}, ['stand-in'], new Uint8Array(3), 'webm', undefined, never(), 5000, f)).pieces[0].text).toMatch(/stand-in/); expect(f).not.toHaveBeenCalled(); });
});

describe('Hindi written in Urdu letters', () => {
  const says = (text: string) => () => json({ success: true, result: { text, segments: [{ start: 0, text }] } }), run = (f: ReturnType<typeof fake>, again: () => Promise<boolean> = async () => true) => hearHindi(FULL, ['cloudflare', 'groq'], new Uint8Array(3), 'webm', never(), 9000, again, f).then(p => p.map(x => x.text).join(' '));
  test('the first question has no language; Urdu letters: the same service is asked once more, in Hindi', async () => { const f = fake(says('آج کلاس اچھی تھی'), says('आज क्लास अच्छी थी')), again = vi.fn(async () => true); expect(await run(f, again)).toBe('आज क्लास अच्छी थी'); expect(again).toHaveBeenCalledTimes(1); expect(f.mock.calls.map(c => [new URL(String(c[0])).host, JSON.parse(String(c[1]!.body)).language])).toEqual([['api.cloudflare.com', undefined], ['api.cloudflare.com', 'hi']]); });
  test('no Urdu letters: asked once', async () => { const f = fake(says('आज class अच्छी थी')); await run(f); expect(f).toHaveBeenCalledTimes(1); });
  test('the second question is not allowed, or fails: the first answer stays', async () => { const f = fake(says('آج')); expect(await run(f, async () => false)).toBe('آج'); expect(f).toHaveBeenCalledTimes(1); expect(await run(fake(says('آج'), () => json({}, 500)))).toBe('آج'); });
});
describe('a long note', () => {
  test('goes to Groq first and leaves Cloudflare its time; a short one the other way', () => { expect(sortOrder(['cloudflare', 'groq'], 300)).toEqual(['cloudflare', 'groq']); expect(sortOrder(['cloudflare', 'groq'], 301)).toEqual(['groq', 'cloudflare']); expect(sortOrder(['cloudflare'], 900)).toEqual(['cloudflare']); });
  test('the first gets twelve seconds at most, the second the rest', async () => { vi.useFakeTimers(); try { const slow = (_u: unknown, i?: RequestInit) => new Promise<Response>((_ok, no) => i!.signal!.addEventListener('abort', () => no(new Error('late')))); const f = vi.fn(slow); void think(FULL, ['groq', 'cloudflare'], question, [], never(), 57_000, f as unknown as typeof fetch, 12_000).catch(() => undefined); await vi.advanceTimersByTimeAsync(11_900); expect(f).toHaveBeenCalledTimes(1); await vi.advanceTimersByTimeAsync(200); expect(f).toHaveBeenCalledTimes(2); expect((f.mock.calls[1][1] as RequestInit).signal!.aborted).toBe(false); await vi.advanceTimersByTimeAsync(44_000); expect((f.mock.calls[1][1] as RequestInit).signal!.aborted).toBe(false); } finally { vi.useRealTimers(); } });
});
describe('when one is full, slow or wrong', () => {
  const both = ['cloudflare', 'groq'] as const;
  test.each([['full', () => json({ errors: [{ code: 3036 }] }, 429)], ['at fault', () => json({}, 500)], ['refusing', () => json({}, 403)], ['not reachable', () => { throw new TypeError('network'); }], ['without words', () => chat('sorry')], ['cut off', () => chat({ lines: [1] }, 'length')], ['unsuccessful', () => json({ success: false, errors: [{ message: 'JSON Mode couldn’t be met' }] })]])('the first is %s: the second is asked, once', async (_w, first) => {
    const f = fake(first as () => Response, () => chat({ lines: [] })); expect(await think(FULL, both, question, [], never(), 5000, f)).toEqual({ lines: [] }); expect(f.mock.calls.map(c => new URL(String(c[0])).host)).toEqual(['api.cloudflare.com', 'api.groq.com']);
  });
  test('both full is "full"; otherwise a fault. Neither says why', async () => {
    const full = () => json({ error: { message: 'Mira secret' } }, 429); await expect(think(FULL, both, question, [], never(), 5000, fake(full))).rejects.toMatchObject({ kind: 'full' }); await expect(think(FULL, both, question, [], never(), 5000, fake(full, () => json({}, 500)))).rejects.toMatchObject({ kind: 'fault' });
    const e = await think(FULL, both, question, [], never(), 5000, fake(full)).catch(x => x) as Error; expect(e).toBeInstanceOf(ServiceFault); expect(`${e.message} ${e.stack} ${JSON.stringify(e)} ${e.cause ?? ''}`).not.toMatch(/Mira|secret/);
  });
  test('a slow first leaves time for the second', async () => {
    vi.useFakeTimers(); try {
      const slow = (_u: unknown, i?: RequestInit) => new Promise<Response>((_ok, no) => i!.signal!.addEventListener('abort', () => no(new Error('late')))); let n = 0; const f = vi.fn((u: string | URL | Request, i?: RequestInit) => (n++ ? Promise.resolve(chat({ lines: [] })) : slow(u, i)));
      let got: unknown = null; void think(FULL, both, question, [], never(), 13_000, f).then(r => { got = r; }); await vi.advanceTimersByTimeAsync(7_000); expect(f).toHaveBeenCalledTimes(1); await vi.advanceTimersByTimeAsync(1_500); expect(f).toHaveBeenCalledTimes(2); expect(got).toEqual({ lines: [] });
    } finally { vi.useRealTimers(); }
  });
  test('when the whole time is over, nobody else is asked', async () => { const stop = new AbortController(); stop.abort(); const f = fake(() => chat({})); await expect(think(FULL, both, question, [], stop.signal, 5000, f)).rejects.toBeInstanceOf(ServiceFault); expect(f).not.toHaveBeenCalled(); });
});
