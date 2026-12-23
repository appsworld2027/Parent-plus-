// V6-SCR-05 Voice: the week-voice function only turns a recording into words. It stores nothing and never uses the test transcriber.
import { readFileSync } from 'node:fs';
import { describe, expect, test, vi } from 'vitest';
import { createWeekVoiceHandler, type WeekVoiceDeps } from '../supabase/functions/week-voice/handler';

const academy = '00000000-0000-4000-8000-000000000001', user = '00000000-0000-4000-8000-000000000002';
const deps = (over: Partial<WeekVoiceDeps> = {}): WeekVoiceDeps => ({
  transcriber: { transcribe: async () => ({ text: ' Mon 4pm Art ', language: 'en' }) },
  verifyUser: async t => (t === 'good' ? { id: user } : null), ownsAcademy: async () => true, reserveQuota: async () => 'ok', ...over,
});
const call = async (d: WeekVoiceDeps, opts: { token?: string; academyId?: string; audio?: Blob | null } = {}) => {
  const form = new FormData(); form.set('academy', opts.academyId ?? academy);
  if (opts.audio !== null) form.set('audio', opts.audio ?? new Blob(['x'.repeat(64)], { type: 'audio/webm;codecs=opus' }), 'week');
  const r = await createWeekVoiceHandler(d)(new Request('https://f.test/week-voice', { method: 'POST', headers: { Authorization: `Bearer ${opts.token ?? 'good'}` }, body: form }));
  return { status: r.status, body: await r.json() };
};

describe('week-voice', () => {
  test('returns only the words', async () => { expect(await call(deps())).toEqual({ status: 200, body: { transcript: 'Mon 4pm Art' } }); });
  test('refuses a stranger and another academy', async () => {
    expect((await call(deps(), { token: 'bad' })).status).toBe(401);
    expect((await call(deps({ ownsAcademy: async () => false }))).status).toBe(403);
  });
  test('without a free provider it says so and uses no quota', async () => {
    let asked = 0;
    expect((await call(deps({ transcriber: null, reserveQuota: async () => { asked++; return 'ok'; } }))).body.code).toBe('SETUP');
    expect(asked).toBe(0);
  });
  test('limits, silence, a wrong file and a provider fault are told apart', async () => {
    expect((await call(deps({ reserveQuota: async () => 'limit' }))).status).toBe(429);
    expect((await call(deps({ transcriber: { transcribe: async () => ({ text: '  ', language: '' }) } }))).body.code).toBe('NO_SPEECH');
    expect((await call(deps(), { audio: new Blob(['x'], { type: 'image/png' }) })).body.code).toBe('INVALID_AUDIO');
    expect((await call(deps(), { audio: null })).status).toBe(400);
    expect((await call(deps({ transcriber: { transcribe: async () => { throw new Error('boom'); } } }))).body).toEqual({ code: 'PROVIDER' });
  });
  test('an oversized recording is refused before any quota is used', async () => {
    let asked = 0;
    const r = await call(deps({ reserveQuota: async () => { asked++; return 'ok'; } }), { audio: new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'audio/webm' }) });
    expect([r.status, asked]).toEqual([413, 0]);
  });
  test('the recording and its words are never logged, and the function has no way to store them', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map(k => vi.spyOn(console, k));
    await call(deps()); await call(deps({ transcriber: { transcribe: async () => { throw new Error('boom'); } } }));
    for (const spy of spies) { expect(spy).not.toHaveBeenCalled(); spy.mockRestore(); }
    const source = readFileSync('supabase/functions/week-voice/index.ts', 'utf8') + readFileSync('supabase/functions/week-voice/handler.ts', 'utf8');
    expect(source).not.toMatch(/storage\/v1|\.from\(|console\./);
  });
  test('the development fake and the paid provider are never passed through', () => {
    expect(readFileSync('supabase/functions/week-voice/index.ts', 'utf8')).toContain("selectTranscriber({ GROQ_API_KEY: Deno.env.get('GROQ_API_KEY') ?? '' })");
  });
});
