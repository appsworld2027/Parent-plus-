// One question to one service: what is sent is what is recorded, and every way it can go wrong has plain words (VL-E-06, VL-E-07, VL-E-14, VL-E-16). No service is asked: every answer is written here.
import { describe, expect, it, vi } from 'vitest';
import { LAB, LAB_ERRORS, type FeedbackRequest, type Inputs, type LabError, type Sent } from '../../supabase/functions/_shared/voice-lab/contract';
import type { Env } from '../../supabase/functions/_shared/review/services';
import { counted, Refused } from '../../supabase/functions/voice-lab/counted';
import { feedbackOptions } from '../../supabase/functions/voice-lab/feedback/list';
import { runFeedback } from '../../supabase/functions/voice-lab/feedback/run';
import { ORIGINAL } from '../../supabase/functions/voice-lab/prompt';

const ENV: Env = { CLOUDFLARE_ACCOUNT_ID: 'acc0000000000000000000000000000f', CLOUDFLARE_API_TOKEN: 'cf-token', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'groq-key', GROQ_ZDR_CONFIRMED: 'yes' };
const inputs: Inputs = { subject: 'Gymnastics', className: 'Little Stars', ages: '5 to 7', names: ['Mira', 'Kabir'], skills: ['Balance'], language: 'en' };
const request = (over: Partial<FeedbackRequest> = {}): FeedbackRequest => ({ engine: 'groq-feedback', words: 'Mira was brave on the beam. The warm up was too long.', inputs, instruction: null, ...over });
const ANSWER = { coach: [{ text: 'The warm up was too long.', quote: 'The warm up was too long' }], parent: [], children: [{ child: 'Child A', text: 'Was brave on the beam.', quote: 'Child A was brave on the beam' }, { child: 'Child A', text: 'Sang a song.', quote: 'sang a song' }], next: [], unsure: [] };
const chat = (content: unknown, finish = 'stop') => new Response(JSON.stringify({ choices: [{ finish_reason: finish, message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] }));
type Far = (url: string, init: RequestInit) => Promise<Response> | Response;
/** The far end, behind the real way out of the lab (counted.ts): what a run says of a failure is what that file knows. `before` stands for the count. */
function lab(far: Far, before: () => void = () => undefined, service: 'groq' | 'cloudflare' = 'groq') {
  const sent: Sent[] = [], caught = vi.fn(far), way = counted({ env: ENV, service, sent, use: async () => { before(); return { cloudflare: 1, groq: 1, sarvam: 1 }; }, send: ((url: string, init: RequestInit) => Promise.resolve(caught(url, init))) as typeof fetch });
  return { sent, caught, d: { env: ENV, ask: way.ask, sent, signal: new AbortController().signal, code: way.code } };
}
const ENGINES = [['cloudflare-feedback', '@cf/google/gemma-4-26b-a4b-it'], ['groq-feedback', 'openai/gpt-oss-120b'], ['groq-small-feedback', 'openai/gpt-oss-20b']] as const;

const serviceOf = (engine: string) => (engine.startsWith('cloudflare') ? 'cloudflare' as const : 'groq' as const);

describe.each(ENGINES)('%s', (engine, model) => {
  it('sends one request; what is recorded is what arrived, letter by letter, and holds no name and no key', async () => {
    const l = lab(() => chat(ANSWER), undefined, serviceOf(engine)), r = await runFeedback(request({ engine }), l.d); expect(l.caught).toHaveBeenCalledTimes(1); const [url, init] = l.caught.mock.calls[0];
    expect(r).toMatchObject({ ok: true, engine, coach: [{ text: 'The warm up was too long.' }], children: [{ child: 0, text: 'Was brave on the beam.', quote: 'Mira was brave on the beam.' }], dropped: [{ part: 'children', why: 'NO_SOURCE' }] }); if (!r.ok) return;
    expect(r.sent).toHaveLength(1); expect(r.sent[0].body).toBe(init.body); expect(r.sent[0].method).toBe(init.method); expect(r.sent[0].url).toBe(url.replace(ENV.CLOUDFLARE_ACCOUNT_ID!, '…')); expect(r.sent[0].raw).toContain('sang a song');
    const body = JSON.parse(String(init.body)); expect(body.model).toBe(model); expect(body.messages[0]).toEqual({ role: 'system', content: ORIGINAL }); expect(body.response_format.json_schema.schema.required).toHaveLength(5);
    expect(String(init.body)).not.toMatch(/mira|kabir/i); expect(JSON.stringify(r)).not.toMatch(/cf-token|groq-key|acc0000/);
  });
  it('the same holds for a run that failed', async () => {
    const l = lab(() => new Response('{"error":"busy"}', { status: 429 }), undefined, serviceOf(engine)), r = await runFeedback(request({ engine }), l.d); expect(r).toMatchObject({ ok: false, code: 'FULL' }); if (r.ok) return;
    expect(r.sent![0].body).toBe(l.caught.mock.calls[0][1].body); expect(r.sent![0]).toMatchObject({ status: 429, raw: '{"error":"busy"}' });
  });
});
describe('what can go wrong', () => {
  const code = async (far: Far, before?: () => void) => { const l = lab(far, before), r = await runFeedback(request(), l.d); expect(r.ok).toBe(false); return r.ok ? null : r.code; };
  it.each<[string, () => Response, LabError]>([
    ['words that are no JSON', () => chat('Here you are!'), 'BAD_ANSWER'], ['another form', () => chat({ lines: [] }), 'BAD_ANSWER'], ['cut off in the middle', () => chat(ANSWER, 'length'), 'BAD_ANSWER'], ['an empty page', () => new Response(''), 'BAD_ANSWER'],
    ['the service could not make the form', () => new Response('{"error":{"code":"json_validate_failed"}}', { status: 400 }), 'BAD_ANSWER'], ['a fault of the service', () => new Response('oops', { status: 500 }), 'PROVIDER'], ['the key is refused', () => new Response('no', { status: 401 }), 'PROVIDER'], ['full', () => new Response('', { status: 503 }), 'FULL'],
  ])('%s', async (_n, far, want) => { expect(await code(far)).toBe(want); });
  it('no answer at all', async () => { expect(await code(() => Promise.reject(new TypeError('network')))).toBe('PROVIDER'); });
  it('too slow: told in time, and what was sent is still there', async () => {
    vi.useFakeTimers(); try {
      const l = lab((_u, i) => new Promise((_r, no) => { i.signal!.addEventListener('abort', () => no(new DOMException('stop', 'AbortError'))); })), run = runFeedback(request(), l.d); await vi.advanceTimersByTimeAsync(LAB.serverMs.feedback); const r = await run;
      expect(r).toMatchObject({ ok: false, code: 'SLOW' }); if (!r.ok) expect(r.sent).toHaveLength(1);
    } finally { vi.useRealTimers(); }
  });
  it('the caller gave up', async () => { const stop = new AbortController(), l = lab(() => { stop.abort(); return Promise.reject(new DOMException('stop', 'AbortError')); }); expect(await runFeedback(request(), { ...l.d, signal: stop.signal })).toMatchObject({ ok: false, code: 'SLOW' }); });
  it('the count refuses, or could not be made: that reason is told, and nothing left', async () => {
    for (const c of ['LIMIT', 'UNAVAILABLE', 'NOT_ADMIN'] as const) { const l = lab(() => chat(ANSWER), () => { throw new Refused(c); }), r = await runFeedback(request(), l.d); expect(r).toMatchObject({ ok: false, code: c, sent: [] }); expect(l.caught).not.toHaveBeenCalled(); }
  });
  it('whatever the way out knows of the reason is what is told', async () => { for (const c of ['LIMIT', 'UNAVAILABLE', 'NOT_ADMIN', 'SLOW', 'FULL', 'PROVIDER'] as const) { const l = lab(() => new Response('no', { status: 500 })), r = await runFeedback(request(), { ...l.d, code: () => c }); expect(r).toMatchObject({ ok: false, code: c }); if (!r.ok) expect(r.sent).toHaveLength(1); } });
  it('nothing leaves without a key, for an engine nobody knows, with a name in the prompt, or with nothing to send', async () => {
    const l = lab(() => chat(ANSWER)), none = { ...l.d, env: { ...ENV, GROQ_ZDR_CONFIRMED: undefined } }; expect(await runFeedback(request(), none)).toMatchObject({ ok: false, code: 'NEEDS_KEY' }); expect(await runFeedback(request({ engine: 'fixed-rules' }), l.d)).toMatchObject({ ok: false, code: 'INVALID' });
    expect(await runFeedback(request({ instruction: 'Praise Mira.' }), l.d)).toMatchObject({ ok: false, code: 'NAME_IN_PROMPT', words: ['Mira'] }); expect(await runFeedback(request({ words: 'Kabir hit Mira on the head.' }), l.d)).toMatchObject({ ok: false, code: 'NOTHING_TO_SEND' }); expect(l.caught).not.toHaveBeenCalled(); expect(l.sent).toEqual([]);
  });
});
it('the options say what they are, and why one cannot be used', () => {
  const all = feedbackOptions(ENV); expect(all.map(o => o.option.id)).toEqual(ENGINES.map(e => e[0]));
  for (const { option: o, status } of all) { expect(o.id).toMatch(LAB.id); expect(o).toMatchObject({ kind: 'feedback', place: 'cloud', sound: 'stays', live: false }); expect(status).toEqual({ state: 'ready', why: '' }); for (const t of [o.name, o.cost, o.limit, o.licence]) expect(t).toBeTruthy(); expect(o.maker).toMatch(/^https:\/\//); }
  const none = feedbackOptions({ ...ENV, GROQ_API_KEY: undefined, CLOUDFLARE_ZDR_CONFIRMED: undefined }); for (const o of none) expect(o.status.state).toBe('needs-key'); expect(none[0].status.why).toMatch(/no-storage promise/i); expect(none[1].status.why).toMatch(/no key/i); expect(LAB_ERRORS.NEEDS_KEY.say).toBeTruthy();
});
