// The eight doors of voice-lab: who gets in, what a request may look like, and what the prompts and the choice do (VL-G-05, G-10, H-01, H-05).
import { describe, expect, it, vi } from 'vitest';
import { DO, LAB, LAB_ERRORS } from '../../supabase/functions/_shared/voice-lab/contract';
import { EARS } from '../../supabase/functions/voice-lab/hear/list';
import { COACH, ENV, FOUNDER, GOOD, lab } from './server-support';

describe('who gets in (VL-H-01)', () => {
  for (const door of DO) {
    it.each([['a coach', 'coach', 'NOT_ADMIN'], ['a parent', 'parent', 'NOT_ADMIN'], ['a visitor', null, 'SIGN_IN'], ['an old sign-in', 'gone', 'SIGN_IN']])(`${door}: %s is refused; nothing is counted, read or sent`, async (_who, token, code) => {
      const w = lab(), r = await w.ask(door, GOOD[door](), token); expect(r.body).toEqual({ ok: false, code }); expect(r.status).toBe(LAB_ERRORS[code as 'SIGN_IN'].status); expect(w.db).toEqual([]); expect(w.caught).toEqual([]);
    });
    it(`${door}: the founder gets in`, async () => { const r = await lab({ answer: () => new Response(JSON.stringify({ text: 'Good class today.' })) }).ask(door, GOOD[door]()); expect(r.body).toMatchObject({ ok: true }); expect(r.status).toBe(200); expect(r.headers.get('Cache-Control')).toBe('no-store'); });
    it(`${door}: when it cannot be asked who this is, nothing goes on`, async () => {
      const away = async () => { throw new Error('secret detail'); };
      for (const deps of [{ verifyUser: away }, { admin: away }, { admin: async () => 'yes' as unknown as boolean }]) { const w = lab({ deps }), r = await w.ask(door, GOOD[door]()); expect(r.body).toEqual({ ok: false, code: 'UNAVAILABLE' }); expect([w.db, w.caught]).toEqual([[], []]); }
    });
  }
  it('an id that is none is no sign-in', async () => { const w = lab({ deps: { verifyUser: async () => ({ id: 'x' }) } }); expect((await w.ask('prompts')).body.code).toBe('SIGN_IN'); });
});
describe('the way of asking', () => {
  it('only POST; the browser’s question before it is answered to anyone', async () => { const w = lab(); for (const m of ['GET', 'PUT', 'DELETE']) expect((await w.ask('options', {}, 'founder', m)).body).toEqual({ ok: false, code: 'METHOD' }); const r = await w.ask('options', {}, null, 'OPTIONS'); expect(r.status).toBe(200); expect(r.headers.get('Access-Control-Allow-Headers')).toContain('authorization'); expect(w.db).toEqual([]); });
  it('a door nobody knows', async () => { const w = lab(); for (const d of ['', 'x', 'Options', 'options/x', 'constructor']) expect((await w.ask(d)).body, d).toEqual({ ok: false, code: 'INVALID' }); expect(w.db).toEqual([]); });
  it.each(DO.filter(d => d !== 'transcribe'))('%s: no JSON, or a list', async door => { const w = lab(); for (const b of ['', 'x', '[]', 'null', '3']) expect((await w.ask(door, b)).body, b).toEqual({ ok: false, code: 'INVALID' }); expect(w.db).toEqual([]); });
  it('a request without end is not read', async () => { const w = lab(); expect((await w.ask('prompt-save', { ...GOOD['prompt-save']() as object, more: 'x'.repeat(300_000) })).body.code).toBe('INVALID'); expect(w.db).toEqual([]); });
});
describe('options', () => {
  it('every cloud option with its status, what is left, the day and the original', async () => {
    const r = await lab({ used: { groq: 3 } }).ask('options'); expect(r.body).toMatchObject({ ok: true, left: { cloudflare: 20, groq: 17, sarvam: 20 }, day: '2026-12-30', original: 'You write class notes. The class may be loud.' });
    expect(r.body.options.map((o: any) => [o.option.kind, o.option.id, o.status.state])).toEqual([['transcriber', 'cloudflare-whisper', 'ready'], ['transcriber', 'groq-whisper', 'ready'], ['transcriber', 'groq-whisper-turbo', 'ready'], ['transcriber', 'sarvam-saaras', 'ready'], ['feedback', 'groq', 'ready'], ['feedback', 'cloudflare', 'needs-key']]);
    for (const { option: o } of r.body.options) { expect(o.id).toMatch(LAB.id); expect(o).toMatchObject({ place: 'cloud', scoreTrusted: false, live: false }); } for (const { option: o } of r.body.options.slice(0, 4)) expect(o.sound).toBe('leaves');
    expect(r.body.options[3].option).toMatchObject({ mostSeconds: 30, cost: 'Paid after a small free credit' });
  });
  it.each([['CLOUDFLARE_ACCOUNT_ID', ['cloudflare-whisper'], /key/], ['CLOUDFLARE_API_TOKEN', ['cloudflare-whisper'], /key/], ['CLOUDFLARE_ZDR_CONFIRMED', ['cloudflare-whisper'], /no-storage promise/], ['GROQ_API_KEY', ['groq-whisper', 'groq-whisper-turbo'], /key/], ['GROQ_ZDR_CONFIRMED', ['groq-whisper', 'groq-whisper-turbo'], /no-storage promise/], ['SARVAM_API_KEY', ['sarvam-saaras'], /key/], ['SARVAM_ZDR_CONFIRMED', ['sarvam-saaras'], /no-storage promise/]])('without %s: "needs key" with the reason, the others stay (VL-G-05)', async (name, ids, why) => {
    const { body } = await lab({ env: { ...ENV, [name]: undefined } }).ask('options'), needs = body.options.filter((o: any) => o.option.kind === 'transcriber' && o.status.state === 'needs-key'); expect(needs.map((o: any) => o.option.id)).toEqual(ids); for (const o of needs) { expect(o.status.why).toMatch(why); expect(o.status.why).not.toMatch(/_|[A-Z]{3}/); }
  });
  it('no key at all: the page still opens', async () => { const { body } = await lab({ env: {} }).ask('options'); expect(body.ok).toBe(true); expect(body.options.slice(0, 4).every((o: any) => o.status.state === 'needs-key')).toBe(true); });
  it('a new engine is one line in the list (VL-G-10)', async () => { const own = { ...EARS[0], option: { ...EARS[0].option, id: 'new-ear' } }, r = await lab({ ears: [...EARS, own] }).ask('options'); expect(r.body.options.map((o: any) => o.option.id)).toContain('new-ear'); });
  it('nothing of a key, an account or an address is in any answer (VL-H-05)', async () => {
    for (const env of [ENV, {}]) for (const door of DO) { const { text } = await lab({ env, answer: () => new Response(JSON.stringify({ text: 'Good class today.' })) }).ask(door, GOOD[door]()), all = door === 'feedback' ? text.replace(/"url":"[^"]*"/g, '') : text; expect(all).not.toMatch(/secret|acc0000|api\.(groq|cloudflare|sarvam)|_API_|_ZDR_/); }
  });
});
describe('prompt versions and the choice', () => {
  it('saves for this person, with the spaces at the ends cut; the names go nowhere (VL-H-07)', async () => {
    const w = lab(), r = await w.ask('prompt-save', { name: '  Shorter ', instruction: 'Write short lines.', names: ['Mira', 'Kabir'] }); expect(r.body).toEqual({ ok: true, version: { id: FOUNDER, name: 'Shorter', instruction: 'Write short lines.', at: expect.any(String) } });
    expect(w.db).toEqual([{ name: 'voice_lab_prompt_save', args: { p_user: FOUNDER, p_name: 'Shorter', p_instruction: 'Write short lines.' } }]);
  });
  it('a listed name in the text or in the version’s own name: refused with the word, and the database hears nothing', async () => {
    for (const x of [{ instruction: 'Praise Mira.' }, { name: 'For Mira' }]) { const w = lab(), r = await w.ask('prompt-save', { name: 'Shorter', instruction: 'Short.', names: ['Mira', 'Kabir'], ...x }); expect(r.body).toEqual({ ok: false, code: 'NAME_IN_PROMPT', words: ['Mira'] }); expect(r.status).toBe(422); expect(w.db).toEqual([]); }
    const w = lab({ feedback: { mayUsePrompt: () => { throw new Error('x'); } } }); expect((await w.ask('prompt-save', GOOD['prompt-save']())).body).toEqual({ ok: false, code: 'UNAVAILABLE' }); expect(w.db).toEqual([]);
  });
  it.each([['no name', { name: '' }], ['only spaces', { name: '   ' }], ['a long name', { name: 'x'.repeat(61) }], ['no text', { instruction: ' ' }], ['a long text', { instruction: 'x'.repeat(8001) }], ['no list', { names: null }], ['31 names', { names: Array(31).fill('A') }], ['a long name in the list', { names: ['x'.repeat(41)] }], ['a letter the database cannot hold', { instruction: 'a\u0000b' }], ['half a letter', { instruction: 'a\ud83db' }], ['a line break in the name', { name: 'a\nb' }]])('%s: INVALID', async (_w, x) => { const w = lab(); expect((await w.ask('prompt-save', { ...(GOOD['prompt-save']() as object), ...x })).body).toEqual({ ok: false, code: 'INVALID' }); expect(w.db).toEqual([]); });
  it.each([['P0409', 'limit', 'LIMIT'], ['P0409', 'taken', 'TAKEN'], ['P0409', 'in-use', 'IN_USE'], ['P0409', 'many', 'MANY'], ['P0002', '', 'GONE'], ['42501', 'admin', 'NOT_ADMIN'], ['42501', '', 'UNAVAILABLE'], ['22023', '', 'INVALID'], ['PGRST202', '', 'UNAVAILABLE'], ['P0409', 'other', 'UNAVAILABLE']])('what the database refuses with %s %s is told as %s', async (code, hint, told) => {
    for (const door of ['prompts', 'prompt-save', 'prompt-delete', 'choice', 'choice-save'] as const) expect((await lab({ db: async () => ({ ok: false, code, hint, body: { message: 'secret detail' } }) }).ask(door, GOOD[door]())).body).toEqual({ ok: false, code: told });
  });
  it('an answer of the database that is not as expected is no answer', async () => { for (const door of ['options', 'prompts', 'prompt-save', 'prompt-delete', 'choice', 'choice-save'] as const) expect((await lab({ db: async () => ({ ok: true, code: '', hint: '', body: 'x' }) }).ask(door, GOOD[door]())).body, door).toEqual({ ok: false, code: 'UNAVAILABLE' }); });
  it('list, delete, read and save the choice', async () => {
    const w = lab(); expect((await w.ask('prompts')).body).toEqual({ ok: true, versions: [] }); expect((await w.ask('prompt-delete', { id: COACH })).body).toEqual({ ok: true, id: COACH }); expect((await w.ask('choice')).body).toEqual({ ok: true, choice: null });
    const c = GOOD['choice-save']() as object; expect((await w.ask('choice-save', c)).body).toEqual({ ok: true, choice: { ...c, at: expect.any(String) } }); expect(w.db[3]).toEqual({ name: 'voice_lab_choice_save', args: { p_user: FOUNDER, p_recorder: 'raw', p_transcriber: 'shruti', p_second: 'groq-whisper', p_feedback: 'groq', p_prompt: null } });
  });
  it.each([['prompt-delete', { id: 'x' }], ['prompt-delete', {}], ['choice-save', { recorder: 'Raw!' }], ['choice-save', { transcriber: null }], ['choice-save', { second: '' }], ['choice-save', { second: undefined }], ['choice-save', { prompt: 'x' }], ['choice-save', { feedback: 'x'.repeat(41) }]] as const)('%s with %j: INVALID', async (door, x) => { const w = lab(); expect((await w.ask(door, door === 'prompt-delete' ? x : { ...(GOOD[door]() as object), ...x })).body).toEqual({ ok: false, code: 'INVALID' }); expect(w.db).toEqual([]); });
  it('a database that does not answer: told in time', async () => {
    vi.useFakeTimers(); try { let got: any; void lab({ db: () => new Promise(() => undefined) }).ask('prompts').then(r => { got = r; }); await vi.advanceTimersByTimeAsync(LAB.serverMs.other + 50); expect(got.body).toEqual({ ok: false, code: 'UNAVAILABLE' }); } finally { vi.useRealTimers(); }
  });
});
