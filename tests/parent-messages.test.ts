// G5b message rules and service (MS-02, 05, 06, 07, 08). Fictional data only.
import { describe, expect, it } from 'vitest';
import { MAX_BODY, checkBody, checkReason, sendMessage, blockThread, unblockThread, reportThread, stateLine, timeLabel, type RpcLike } from '../src/messages/rules';
import { sendCheckIn } from '../src/checkins/rules';
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
describe('message rules', () => {
  it('MS-02 body 1..1000 after trimming', () => { expect(checkBody('   ')).toContain('Write'); expect(checkBody('x'.repeat(MAX_BODY + 1))).toContain('1000'); expect(checkBody('x'.repeat(MAX_BODY))).toBeNull(); expect(checkBody(' hi ')).toBeNull(); });
  it('MS-06 reason 1..300', () => { expect(checkReason('')).toContain('Tell us'); expect(checkReason('x'.repeat(301))).toContain('300'); expect(checkReason('Rude')).toBeNull(); });
  it('MS-01/02 send trims, calls once; invalid never reaches the database', async () => {
    const c = rpc({ data: 'm1' }); expect(await sendMessage(c, 'l1', '  hello  ')).toEqual({ ok: true }); expect(c.calls).toEqual([['send_family_message', { target_link: 'l1', body_in: 'hello' }]]);
    const bad = rpc({}); expect((await sendMessage(bad, 'l1', '  ')).ok).toBe(false); expect(bad.calls).toHaveLength(0);
  });
  it('MS-05/06 block, unblock and report call the right functions', async () => {
    // DEF-B2: reports now go through submit_family_thread_report with a request key (duplicate-safe, returns a receipt); old report_family_thread assertion replaced.
    const c = rpc({ data: true }); await blockThread(c, 'l1'); await unblockThread(c, 'l1'); await reportThread(c, 'l1', ' Rude ', 'key-1'); expect(c.calls).toEqual([['block_family_thread', { target_link: 'l1' }], ['unblock_family_thread', { target_link: 'l1' }], ['submit_family_thread_report', { target_link: 'l1', reason_in: 'Rude', request_key_in: 'key-1' }]]);
    const bad = rpc({}); expect((await reportThread(bad, 'l1', '')).ok).toBe(false); expect(bad.calls).toHaveLength(0);
  });
  it('MS-08 failures, throws and null client are readable', async () => {
    for (const f of [() => sendMessage(rpc({ error: { message: 'x' } }), 'l', 'hi'), () => blockThread(rpc('throw'), 'l'), () => reportThread(null, 'l', 'x')]) { const r = await f(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); }
  });
  it('MS-05 state line says who blocked; MS-07 time label never claims delivery or read', () => {
    expect(stateLine('coach', 'coach')).toBe('You blocked this conversation. Unblock it to send messages.'); expect(stateLine('parent', 'coach')).toBe('This conversation is blocked.'); expect(stateLine(null, 'coach')).toBeNull();
    const t = timeLabel('2026-11-30T10:30:00Z', 'Asia/Kolkata'); expect(t).toContain('2026-11-30 16:00'); expect(t.toLowerCase()).not.toMatch(/deliver|read|seen/);
  });
});

describe('a message that names another child (V6-R-26)', () => {
  const says = (message: string) => ({ rpc: async () => ({ data: null, error: { code: '22023', message } }) });
  it('the coach reads why, in the conversation and in a check-in; the name is not repeated', async () => {
    const refusal = 'This message names another child. Take that name out. Nicknames are not detected, so please check.';
    expect(await sendMessage(says(refusal), 'l1', 'Zoya was kind')).toEqual({ ok: false, reason: refusal });
    expect(await sendCheckIn(says(refusal), 'l1', 'Hi, Zoya was marked absent.')).toEqual({ ok: false, reason: refusal });
  });
  it('any other refusal keeps its own words', async () => { expect(await sendMessage(says('This conversation is blocked'), 'l1', 'Hello')).toMatchObject({ ok: false, reason: expect.stringContaining('The conversation may be blocked') }); });
});
