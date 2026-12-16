// Requirement 15.07 scheduled push: the Edge Function logic (injected dependencies). Opt-in only, SSRF guard, rate limit, fail closed. Fictional data only.
import { describe, expect, it } from 'vitest';
import { createReminderHandler, type ReminderDeps, type ReminderTarget } from '../../supabase/functions/coach-reminders/handler';

const NOW = new Date('2026-12-14T10:30:00Z');
const GOOD = 'https://fcm.googleapis.com/fcm/send/abc123def456ghi789';
const target = (over: Partial<ReminderTarget> = {}): ReminderTarget => ({
  userId: 'u1', academyId: 'a1', timezone: 'Asia/Kolkata', prefs: { beforeClass: true, endOfDay: false, holiday: false },
  subs: [{ endpoint: GOOD, p256dh: 'p'.repeat(20), auth: 'a'.repeat(20) }],
  input: { sessions: [{ id: 's1', batch_id: 'b1', starts_at: '2026-12-14T11:00:00Z', ends_at: '2026-12-14T11:45:00Z', room: '', status: 'scheduled', attendance_revision: 0 }], batchNames: { b1: 'Little Strokes' }, holidayDates: [], drafts: 0 },
  ...over,
});
function deps(targets: ReminderTarget[] | Error, over: Partial<ReminderDeps> = {}) {
  const sent: { endpoint: string; body: string }[] = []; const claimed = new Set<string>(); const forgotten: string[] = []; const released: string[] = [];
  const d: ReminderDeps = {
    authorised: () => true, now: () => NOW,
    loadTargets: async () => { if (targets instanceof Error) throw targets; return targets; },
    claim: async (u, k) => { const id = `${u}|${k}`; if (claimed.has(id)) return 'dup'; claimed.add(id); return 'ok'; },
    release: async (u, k) => { released.push(`${u}|${k}`); claimed.delete(`${u}|${k}`); },
    send: async (sub, payload) => { sent.push({ endpoint: sub.endpoint, body: payload }); return 'sent'; },
    forget: async e => { forgotten.push(e); },
    ...over,
  };
  return { d, sent, forgotten, released };
}
const run = (d: ReminderDeps) => createReminderHandler(d)(new Request('https://x/coach-reminders', { method: 'POST' }));

describe('coach-reminders handler', () => {
  it('rejects a caller without the scheduler secret', async () => {
    const { d, sent } = deps([target()], { authorised: () => false });
    expect((await run(d)).status).toBe(401); expect(sent).toEqual([]);
  });
  it('sends a due reminder to an opted-in coach with no child content', async () => {
    const { d, sent } = deps([target()]);
    const res = await run(d);
    expect(await res.json()).toEqual({ sent: 1, failed: 0, skipped: 0 });
    expect(JSON.parse(sent[0].body)).toMatchObject({ title: 'Parent Plus', body: 'Little Strokes starts at 16:30.' });
  });
  it('sends nothing to a coach with every toggle off', async () => {
    const { d, sent } = deps([target({ prefs: { beforeClass: false, endOfDay: false, holiday: false } })]);
    await run(d); expect(sent).toEqual([]);
  });
  it('never posts to an endpoint that is not a real browser push service', async () => {
    const bad = { endpoint: 'https://169.254.169.254/latest', p256dh: 'p'.repeat(20), auth: 'a'.repeat(20) };
    const { d, sent } = deps([target({ subs: [bad, { ...bad, endpoint: 'http://fcm.googleapis.com/x' }, { ...bad, endpoint: 'https://fcm.googleapis.com:8443/x' }] })]);
    await run(d); expect(sent).toEqual([]);
  });
  it('sends each reminder once per key (rate limit and duplicates)', async () => {
    const { d, sent } = deps([target()]);
    await run(d); await run(d); expect(sent).toHaveLength(1);
  });
  it('a refused claim (rate limit) sends nothing', async () => {
    const { d, sent } = deps([target()], { claim: async () => 'limited' });
    await run(d); expect(sent).toEqual([]);
  });
  it('fails closed when targets cannot be read', async () => {
    const { d, sent } = deps(new Error('db'));
    const res = await run(d); expect(res.status).toBe(500); expect(sent).toEqual([]);
  });
  it('provider failure releases the claim so the next tick retries, and reports a failure', async () => {
    const { d, released } = deps([target()], { send: async () => 'failed' });
    expect(await (await run(d)).json()).toEqual({ sent: 0, failed: 1, skipped: 0 });
    expect(released).toEqual(['u1|beforeClass:s1']);
  });
  it('forgets a dead subscription (404/410)', async () => {
    const { d, forgotten } = deps([target()], { send: async () => 'gone' });
    await run(d); expect(forgotten).toEqual([GOOD]);
  });
  it('one coach failing does not stop the others', async () => {
    let n = 0;
    const { d, sent } = deps([target({ userId: 'u1' }), target({ userId: 'u2' })], { send: async (s, p) => { if (n++ === 0) throw new Error('boom'); sent.push({ endpoint: s.endpoint, body: p }); return 'sent'; } });
    await run(d); expect(sent).toHaveLength(1);
  });
});
