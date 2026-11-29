// Coach Plus item 7 rules: trial request input, waitlist order, reply wording, service behaviour (TR-10..18).
import { describe, expect, it } from 'vitest';
import { checkTrialInput, waitlistPosition, replyText, logTrial, decideTrial, type TrialRow, type RpcLike } from '../src/trials/rules';
const row = (id: string, status: TrialRow['status'], at: string, name = 'Fictional Kid'): TrialRow => ({ id, batch_id: 'b', child_name: name, guardian_phone: '+910000000001', note: null, status, decision_note: null, created_at: at });
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
describe('trial requests', () => {
  it('TR-10 input: name required and limited; phone and note limited; trimmed', () => {
    expect(checkTrialInput({ name: '  ', phone: '', note: '' })).toBe('Enter the child\'s name.');
    expect(checkTrialInput({ name: 'x'.repeat(81), phone: '', note: '' })).toContain('80');
    expect(checkTrialInput({ name: 'A', phone: 'x'.repeat(31), note: '' })).toContain('Phone');
    expect(checkTrialInput({ name: 'A', phone: '', note: 'n'.repeat(301) })).toContain('300');
    expect(checkTrialInput({ name: ' Ria ', phone: '', note: '' })).toBeNull();
  });
  it('TR-11 waitlist position counts only waitlisted rows of the same batch, oldest first', () => {
    const rows = [row('1', 'waitlisted', '2026-11-01T00:00:00Z'), row('2', 'requested', '2026-11-02T00:00:00Z'), row('3', 'waitlisted', '2026-11-03T00:00:00Z'), { ...row('4', 'waitlisted', '2026-11-00T00:00:00Z'), batch_id: 'other' }];
    expect(waitlistPosition(rows, '3')).toBe(2); expect(waitlistPosition(rows, '1')).toBe(1); expect(waitlistPosition(rows, '2')).toBeNull();
  });
  it('TR-12 accepted wording promises no held seat', () => {
    const t = replyText({ academy: 'Fictional Studio', batch: 'Clay Class', child: 'Ria', decision: 'accepted', note: 'Saturday 4 pm', position: null });
    expect(t).toContain('Ria'); expect(t).toContain('Saturday 4 pm'); expect(t.toLowerCase()).toContain('not hold a place'); expect(t.toLowerCase()).not.toContain('reserved');
  });
  it('TR-13 waitlist wording gives the position and says it does not hold a place; decline is kind and gives no ranking', () => {
    const w = replyText({ academy: 'A', batch: 'B', child: 'Ria', decision: 'waitlisted', note: '', position: 2 });
    expect(w).toContain('number 2'); expect(w.toLowerCase()).toContain('does not hold a place');
    const d = replyText({ academy: 'A', batch: 'B', child: 'Ria', decision: 'declined', note: 'Batch is full', position: null });
    expect(d).toContain('Batch is full'); expect(d.toLowerCase()).not.toMatch(/rank|score|behind/);
  });
  it('TR-14 logTrial calls the database once and returns the id; failure and throw give a readable result, never a crash', async () => {
    const ok = rpc({ data: 'id1' }); expect(await logTrial(ok, 'b', { name: ' Ria ', phone: '+91', note: '' })).toEqual({ ok: true, id: 'id1' });
    expect((ok.calls[0][1] as any).name_in).toBe('Ria');
    expect((await logTrial(rpc({ error: { message: 'x' } }), 'b', { name: 'Ria', phone: '', note: '' })).ok).toBe(false);
    expect((await logTrial(rpc('throw'), 'b', { name: 'Ria', phone: '', note: '' })).ok).toBe(false);
    expect((await logTrial(null, 'b', { name: 'Ria', phone: '', note: '' })).ok).toBe(false);
  });
  it('TR-15 an invalid input never reaches the database', async () => {
    const c = rpc({ data: 'id' }); const r = await logTrial(c, 'b', { name: '', phone: '', note: '' }); expect(r.ok).toBe(false); expect(c.calls).toHaveLength(0);
  });
  it('TR-16 decideTrial sends only the chosen decision; failure is readable', async () => {
    const c = rpc({ data: 'accepted' }); expect((await decideTrial(c, 'r1', 'accepted', ' ok ')).ok).toBe(true); expect(c.calls[0]).toEqual(['decide_trial_request', { target_request: 'r1', decision: 'accepted', note_in: 'ok' }]);
    const bad = await decideTrial(rpc({ error: { message: 'Already decided' } }), 'r1', 'declined', ''); expect(bad.ok).toBe(false);
  });
});
