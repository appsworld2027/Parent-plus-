// The door to AI feedback: our own checks before it, "what was sent" is what left, and nothing of a request is stored or logged (VL-E-06, E-10, E-14, VL-G-02, VL-H-06, H-07). What lane C2 does inside has its own tests.
import { describe, expect, it, vi } from 'vitest';
import { DO, LAB_ERRORS, WHOLE_OF_A_REQUEST, type Sent } from '../../supabase/functions/_shared/voice-lab/contract';
import { counted, withoutSecrets } from '../../supabase/functions/voice-lab/counted';
import { feedbackOptions, mayUsePrompt } from '../../supabase/functions/voice-lab/feedback/list';
import { runFeedback } from '../../supabase/functions/voice-lab/feedback/run';
import { realDeps } from '../../supabase/functions/voice-lab/deps';
import { ServiceFault } from '../../supabase/functions/_shared/review/services';
import { ENV, feedbackAsk, FEEDBACK, FOUNDER, GOOD, json, lab, wav, sound, type Answer } from './server-support';

const same = (sent: Sent[], caught: { url: string; method: string; body: unknown }[]) => { expect(sent).toHaveLength(caught.length); sent.forEach((s, i) => { const c = { ...caught[i], url: caught[i].url.split(ENV.CLOUDFLARE_ACCOUNT_ID!).join('…') }; for (const k of WHOLE_OF_A_REQUEST) expect(s[k]).toBe(c[k]); }); };
describe('what is sent is what is shown (VL-E-06)', () => {
  it.each<[string, Answer, string | null, number | null]>([['good', () => json({ a: 1 }), null, 200], ['full', () => json({ e: 1 }, 429), 'PROVIDER', 429], ['broken', () => { throw new Error('x'); }, 'PROVIDER', null]])('a %s run', async (_w, answer, code, status) => {
    const w = lab({ answer }), r = await w.ask('feedback', feedbackAsk({ instruction: 'Kurz, bitte: ä ।' })); expect(r.body.ok).toBe(!code); if (code) expect(r.body.code).toBe(code); same(r.body.sent, w.caught); expect(r.body.sent[0]).toMatchObject({ service: 'groq', status, bytes: new TextEncoder().encode(String(w.caught[0].body)).length }); expect(r.body.left.groq).toBe(19); expect(w.used.groq).toBe(1);
  });
  it('the account number stands as "…", also where the service repeats it; a key too', async () => {
    const sent: Sent[] = [], caught: { url: string; method: string; body: unknown }[] = [], c = counted({ env: ENV, service: 'cloudflare', sent, use: async () => ({ cloudflare: 1, groq: 1, sarvam: 1 }), send: (async (url: string, init: RequestInit) => { caught.push({ url, method: init.method!, body: init.body }); return new Response(`no ${ENV.CLOUDFLARE_ACCOUNT_ID} ${ENV.CLOUDFLARE_API_TOKEN} org_01abcdefghij`, { status: 403 }); }) as typeof fetch });
    await c.ask(`https://api.cloudflare.com/client/v4/accounts/${ENV.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`, { method: 'POST', body: '{}' }); same(sent, caught); expect(sent[0].url).toBe('https://api.cloudflare.com/client/v4/accounts/…/ai/v1/chat/completions'); expect(sent[0].raw).toBe('no … … org_…');
  });
  it('a key the service repeats with JSON escapes is hidden too, the rest of its answer stays', () => {
    const key = 'cf/to+ken"a.b', env = { ...ENV, CLOUDFLARE_API_TOKEN: key }, code = (c: string) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`, all = [...key].map(code).join('');
    const forms = [key, JSON.stringify(key).slice(1, -1), key.replace('/', '\\/').replace('"', '\\"'), code('c') + key.slice(1), all, all.replace(/[0-9a-f]{4}/g, h => h.toUpperCase()), JSON.stringify(JSON.stringify(key)).slice(3, -3), JSON.stringify(`{"k":"${all}"}`).slice(10, -4)];
    for (const f of forms) expect(withoutSecrets(env, `{"error":"Bad key ${f}, see a\\/b and \\u00e4"}`), f).toBe('{"error":"Bad key …, see a\\/b and \\u00e4"}');
    expect(withoutSecrets(env, 'org\\u005f01abcdefghij and org_\\u0030\\u0031abcdefgh')).toBe('org_… and org_…'); expect(withoutSecrets(env, 'cf/to+kenXa.b')).toBe('cf/to+kenXa.b'); expect(withoutSecrets({}, 'a \\/ b')).toBe('a \\/ b');
  });
  it('a refused prompt: the page says all that may have been found, not only a name', () => { for (const x of [/name from your list/, /link/, /e-mail address/, /letters we cannot check/]) expect(LAB_ERRORS.NAME_IN_PROMPT.say).toMatch(x); });
  it('the answer reaches the reader unchanged, with its status', async () => { const c = counted({ env: ENV, service: 'groq', use: async () => ({ cloudflare: 1, groq: 1, sarvam: 1 }), send: (async () => json({ a: 'ä' }, 418)) as typeof fetch }), r = await c.ask('https://api.groq.com/x', { method: 'POST', body: '{}' }); expect([r.status, await r.json()]).toEqual([418, { a: 'ä' }]); });
});
describe('the way out lets nothing past the count', () => {
  it.each([['another service', 'https://api.cloudflare.com/x', { method: 'POST', body: '{}' }], ['an unknown address', 'https://example.test/x', { method: 'POST', body: '{}' }], ['no safe line', 'http://api.groq.com/x', { method: 'POST', body: '{}' }], ['a look-alike', 'https://api.groq.com.example.test/x', { method: 'POST', body: '{}' }], ['another way', 'https://api.groq.com/x', {}], ['a body that cannot be shown', 'https://api.groq.com/x', { method: 'POST', body: new FormData() }]])('%s: refused, not counted', async (_w, url, init) => {
    const w = lab({ feedback: { run: async (_r, d) => { await d.ask(url, init); return { ok: true, ...FEEDBACK, sent: [] }; } } }); expect((await w.ask('feedback', feedbackAsk())).body).toEqual({ ok: false, code: 'UNAVAILABLE' }); expect([w.db, w.caught]).toEqual([[], []]);
  });
  it('a redirect is not followed', async () => { const w = lab(); let init: RequestInit = {}; await lab({ answer: (_u, i) => { init = i; return json({}); } }).ask('feedback', feedbackAsk()); expect(init.redirect).toBe('error'); expect(w.caught).toEqual([]); });
  it('two questions of one run: both counted, both shown; the third when nothing is left is not sent', async () => {
    const w = lab({ used: { groq: 18 }, feedback: { run: async (_r, d) => { for (let i = 0; i < 3; i++) await d.ask('https://api.groq.com/x', { method: 'POST', body: `{"n":${i}}` }); return { ok: true, ...FEEDBACK, sent: d.sent }; } } }), r = await w.ask('feedback', feedbackAsk());
    expect(r.body).toMatchObject({ ok: false, code: 'LIMIT', left: { groq: 0 } }); same(r.body.sent, w.caught); expect([w.caught.length, w.used.groq]).toEqual([2, 20]);
  });
});
describe('why a call failed is told to the feedback code too (CONTRACT.md section 5)', () => {
  const ask = (d: { ask: typeof fetch; signal: AbortSignal }) => d.ask('https://api.groq.com/x', { method: 'POST', body: '{}', signal: d.signal });
  it.each<[string, Answer, number, string]>([['full', () => json({}, 429), 0, 'FULL'], ['at fault', () => json({}, 500), 0, 'PROVIDER'], ['without use', () => json({}), 0, 'BAD_ANSWER'], ['not allowed any more', () => json({}), 20, 'LIMIT']])('%s', async (_w, answer, groq, code) => {
    let told = ''; const w = lab({ answer, used: { groq }, feedback: { run: async (_r, d) => { try { const r = await ask(d); throw new ServiceFault(r.status === 429 ? 'full' : 'fault'); } catch (e) { told = d.code(e); return { ok: false, code: d.code(e) }; } } } }); expect((await w.ask('feedback', feedbackAsk())).body.code).toBe(code); expect(told).toBe(code);
  });
});
describe('a key inside a good answer (P477 rows 1 and 2)', () => {
  const key = ENV.GROQ_API_KEY!, inside = [key, key.replace('-', '\\u002d')];
  it('feedback: it reaches neither the lines nor what is shown', async () => {
    for (const k of inside) {
      const line = `{"text":"We danced ${k} well.","quote":"We danced"}`, content = `{"coach":[${line}],"parent":[],"children":[],"next":[],"unsure":[{"text":"Odd ${k}.","quote":"nobody said this"}]}`, w = lab({ feedback: { options: feedbackOptions, run: runFeedback, mayUsePrompt }, answer: () => new Response(`{"choices":[{"finish_reason":"stop","message":{"content":${JSON.stringify(content)}}}]}`) });
      const r = await w.ask('feedback', feedbackAsk({ engine: 'groq-feedback', words: 'We danced.' })); expect(r.body.ok).toBe(true); expect(r.body.coach.length + r.body.dropped.length).toBe(2); expect(r.text).not.toContain(key); expect(r.text).not.toContain('key-secret');
    }
  });
  it('transcribe: it does not reach the transcript', async () => {
    for (const k of inside) { const w = lab({ answer: () => new Response(`{"text":"We danced ${k} well","segments":[{"start":0,"end":1,"text":"We danced ${k} well"}]}`) }), r = await w.ask('transcribe', sound()); expect(r.body.ok).toBe(true); expect(r.text).toContain('We danced'); expect(r.text).not.toContain('key-secret'); }
  });
  it('a setting saved with a space or a line end is read without it', () => {
    const { env } = realDeps(n => (n === 'GROQ_API_KEY' ? ` ${key}\n` : n === 'GROQ_ZDR_CONFIRMED' ? 'yes\n' : n === 'SARVAM_API_KEY' ? ' \n' : undefined), fetch); expect(env.GROQ_API_KEY).toBe(key); expect(env.GROQ_ZDR_CONFIRMED).toBe('yes'); expect(env.SARVAM_API_KEY || undefined).toBeUndefined(); expect(withoutSecrets(env, `x ${key} y`)).toBe('x … y');
  });
});
describe('the prompt is looked at once (P477 row 3)', () => {
  it('by the door, which says so to the feedback code', async () => {
    const seen = vi.fn(() => [] as string[]); let told: unknown; const w = lab({ feedback: { mayUsePrompt: seen, run: async (_r, d) => { told = d.promptChecked; return { ok: true, ...FEEDBACK, sent: [] }; } } }); await w.ask('feedback', feedbackAsk({ instruction: 'Be short.', promptChecked: false })); expect(seen).toHaveBeenCalledTimes(1); expect(told).toBe(true);
  });
  it('who does not say so is checked in there: no door is open', async () => {
    const asked = feedbackAsk({ engine: 'groq-feedback', instruction: 'Praise Mira.', promptChecked: true }), ask = vi.fn(async () => json({})), d = { env: ENV, ask: ask as typeof fetch, sent: [], signal: new AbortController().signal, code: () => 'PROVIDER' as const }; expect(await runFeedback(asked as never, d)).toMatchObject({ ok: false, code: 'NAME_IN_PROMPT' }); expect(ask).not.toHaveBeenCalled();
    const w = lab({ feedback: { options: feedbackOptions, run: runFeedback, mayUsePrompt } }); expect((await w.ask('feedback', asked)).body).toEqual({ ok: false, code: 'NAME_IN_PROMPT', words: ['Mira'] }); expect([w.db, w.caught]).toEqual([[], []]);
  });
});
describe('before it', () => {
  it('no instruction is passed on as none; only the known inputs are passed on', async () => { let got: unknown; const w = lab({ feedback: { run: async r => { got = r; return { ok: true, ...FEEDBACK, sent: [] }; } } }), r = await w.ask('feedback', feedbackAsk({ phone: '999' }, { school: 'X' })); expect(r.body).toMatchObject({ ok: true, sent: [] }); expect(got).toEqual(feedbackAsk()); expect(w.db).toEqual([]); });
  it('a listed name in the prompt: refused with the word, nothing counted (VL-E-10)', async () => { const w = lab(), r = await w.ask('feedback', feedbackAsk({ instruction: 'Praise Mira.' })); expect(r.body).toEqual({ ok: false, code: 'NAME_IN_PROMPT', words: ['Mira'] }); expect([w.db, w.caught]).toEqual([[], []]); });
  it('what lane C2 refuses itself is passed on', async () => { for (const code of ['NOTHING_TO_SEND', 'BAD_ANSWER'] as const) expect((await lab({ feedback: { run: async () => ({ ok: false, code }) } }).ask('feedback', feedbackAsk())).body).toEqual({ ok: false, code }); });
  it('a fault inside, before anything left', async () => { expect((await lab({ feedback: { run: async () => { throw new Error('Mira'); } } }).ask('feedback', feedbackAsk())).body).toEqual({ ok: false, code: 'UNAVAILABLE' }); });
  it.each([['no words', { words: ' ' }], ['too many', { words: 'x'.repeat(6001) }], ['an unknown engine', { engine: 'x' }], ['no inputs', { inputs: null }], ['an empty prompt', { instruction: '' }], ['no prompt field', { instruction: undefined }], ['a long prompt', { instruction: 'x'.repeat(8001) }]])('%s: INVALID', async (_w, x) => { const w = lab(); expect((await w.ask('feedback', feedbackAsk(x))).body).toEqual({ ok: false, code: 'INVALID' }); expect(w.db).toEqual([]); });
  it.each([['names', Array(31).fill('A')], ['names', [' ']], ['names', 'Mira'], ['skills', Array(21).fill('a')], ['skills', ['x'.repeat(81)]], ['subject', 'x'.repeat(81)], ['className', 3], ['ages', null], ['language', 'fr']])('inputs with a wrong %s: INVALID', async (k, v) => { expect((await lab().ask('feedback', feedbackAsk({}, { [k]: v }))).body).toEqual({ ok: false, code: 'INVALID' }); });
  it('a provider that needs a key, by its own word or by the server’s settings', async () => { expect((await lab().ask('feedback', feedbackAsk({ engine: 'cloudflare' }))).body.code).toBe('NEEDS_KEY'); const w = lab({ env: { ...ENV, GROQ_ZDR_CONFIRMED: '' } }); expect((await w.ask('feedback', feedbackAsk())).body).toEqual({ ok: false, code: 'NEEDS_KEY' }); expect([w.db, w.caught]).toEqual([[], []]); });
});
describe('nothing is kept (VL-H-06, H-07)', () => {
  it('the database hears only what section 6 lists, and nothing is logged, whether it goes well or not', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug', 'trace'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    const secret = 'Mira secretword', asked = feedbackAsk({ words: secret, instruction: 'My own promptword' }, { names: ['Mira', 'Kabir'], subject: 'subjectword' });
    for (const answer of [() => json({ text: secret, segments: [{ start: 0, end: 1, text: secret }] }), () => json({ error: secret }, 500), () => { throw new Error(secret); }] as Answer[]) {
      const w = lab({ answer }); for (const d of DO) await w.ask(d, d === 'feedback' ? asked : GOOD[d]()); await w.ask('prompt-save', { name: 'For Kabir', instruction: 'x', names: ['Kabir'] }); await w.ask('transcribe', sound(wav(1), 'sarvam-saaras'));
      const all = JSON.stringify(w.db); expect(all).not.toMatch(/Mira|Kabir|secretword|promptword|subjectword/);
      const known: Record<string, string[]> = { voice_lab_use: ['p_user', 'p_service'], voice_lab_state: [], voice_lab_prompt_list: [], voice_lab_prompt_save: ['p_user', 'p_name', 'p_instruction'], voice_lab_prompt_delete: ['p_id'], voice_lab_choice_read: [], voice_lab_choice_save: ['p_user', 'p_recorder', 'p_transcriber', 'p_second', 'p_feedback', 'p_prompt'] }; for (const c of w.db) expect(Object.keys(c.args)).toEqual(known[c.name]);
    }
    for (const s of spies) { expect(s).not.toHaveBeenCalled(); s.mockRestore(); }
  });
});
describe('the real sign-in and database (deps.ts)', () => {
  const settings: Record<string, string> = { SUPABASE_URL: 'https://db.test', SUPABASE_ANON_KEY: 'pub', SUPABASE_SERVICE_ROLE_KEY: 'svc', GROQ_API_KEY: 'g', OTHER: 'x' }, signal = new AbortController().signal, real = (r: () => Response) => { const f = vi.fn(async (_u: unknown, _i?: RequestInit) => r()); return { f, d: realDeps(n => settings[n], f as unknown as typeof fetch) }; };
  it('admin is asked with the caller’s own sign-in, the database with the server’s', async () => {
    const a = real(() => json(true)); expect(await a.d.admin('tok', signal)).toBe(true); expect(a.f.mock.calls[0][0]).toBe('https://db.test/rest/v1/rpc/library_admin_check'); expect(a.f.mock.calls[0][1]).toMatchObject({ method: 'POST', body: '{}', headers: { apikey: 'pub', Authorization: 'Bearer tok' } });
    const b = real(() => json({ left: 1 })); expect(await b.d.db('voice_lab_state', {}, signal)).toEqual({ ok: true, code: '', hint: '', body: { left: 1 } }); expect(b.f.mock.calls[0][1]).toMatchObject({ headers: { apikey: 'svc', Authorization: 'Bearer svc' } });
    expect(await real(() => json({ code: 'P0409', hint: 'limit', message: 'secret' }, 400)).d.db('voice_lab_use', {}, signal)).toEqual({ ok: false, code: 'P0409', hint: 'limit', body: null }); expect(a.d.env).toEqual({ GROQ_API_KEY: 'g' });
  });
  it('who it is: an old sign-in is nobody; an Auth that is away is no answer', async () => { expect(await real(() => json({ id: FOUNDER })).d.verifyUser('t', signal)).toEqual({ id: FOUNDER }); for (const s of [401, 403]) expect(await real(() => json({}, s)).d.verifyUser('t', signal)).toBeNull(); for (const s of [500, 503, 429]) await expect(real(() => json({}, s)).d.verifyUser('t', signal)).rejects.toThrow(); });
  it('an admin question without a clear answer is no answer', async () => { for (const r of [() => json({}, 404), () => json('true'), () => json(null)]) await expect(real(r).d.admin('t', signal)).rejects.toThrow(); expect(await real(() => json(false)).d.admin('t', signal)).toBe(false); });
});
