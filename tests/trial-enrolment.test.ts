// G1 trial enrolment rules and service calls (TE-01..07). Fictional data only.
import { describe, expect, it } from 'vitest';
import { checkProposal, proposeText, seatOfferText, welcomeText, proposeTrialTime, offerTrialSeat, logSeatReply, enrolTrialChild, canEnrol, type TrialRow, type RpcLike } from '../src/trials/rules';
const base: TrialRow = { id: 'r', batch_id: 'b', child_name: 'Ria', guardian_phone: '+910000000001', note: null, status: 'requested', decision_note: null, created_at: '2026-11-01T00:00:00Z', proposed_time: null, seat_offered_at: null, family_reply: null, enrolled_student_id: null };
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
describe('trial enrolment', () => {
  it('TE-02 proposal must be 1 to 120 characters after trimming', () => {
    expect(checkProposal('   ')).toContain('Enter'); expect(checkProposal('x'.repeat(121))).toContain('120'); expect(checkProposal(' Sat 4 pm ')).toBeNull(); expect(checkProposal('x'.repeat(120))).toBeNull();
  });
  it('TE-01 proposal text names the time and holds no place', () => {
    const t = proposeText({ academy: 'Fictional Studio', batch: 'Clay', child: 'Ria', time: 'Saturday 4 pm' });
    expect(t).toContain('Saturday 4 pm'); expect(t).toContain('Ria'); expect(t.toLowerCase()).toContain('not hold a place');
  });
  it('TE-03 seat offer text says the place is held for the family to confirm', () => {
    const t = seatOfferText({ academy: 'A', batch: 'Clay', child: 'Ria' });
    expect(t.toLowerCase()).toContain('a place has opened'); expect(t.toLowerCase()).toContain('holding it for you'); expect(t.toLowerCase()).toContain('reply');
  });
  it('TE-05 welcome text confirms enrolment in the batch', () => {
    const t = welcomeText({ academy: 'A', batch: 'Clay', child: 'Ria' }); expect(t).toContain('enrolled'); expect(t).toContain('Clay');
  });
  it('TE-05/06 canEnrol: accepted with a time and family yes, or waitlisted with a seat offer; nothing else (DEF-A4)', () => {
    expect(canEnrol({ ...base, status: 'accepted' })).toBe(false);
    expect(canEnrol({ ...base, status: 'accepted', proposed_time: 'Sat', family_reply: 'accepted' })).toBe(true);
    expect(canEnrol({ ...base, status: 'waitlisted', seat_offered_at: 'x', family_reply: 'accepted', proposed_time: 'Sat' })).toBe(true);
    expect(canEnrol({ ...base, status: 'waitlisted', seat_offered_at: 'x', family_reply: null })).toBe(false);
    for (const s of ['requested', 'declined', 'enrolled'] as const) expect(canEnrol({ ...base, status: s })).toBe(false);
  });
  it('TE-01 proposeTrialTime sends trimmed text once; invalid input never reaches the database', async () => {
    const c = rpc({ data: 'ok' }); expect((await proposeTrialTime(c, 'r', ' Sat 4 pm ')).ok).toBe(true); expect(c.calls).toEqual([['propose_trial_time', { target_request: 'r', proposal_in: 'Sat 4 pm' }]]);
    const bad = rpc({}); expect((await proposeTrialTime(bad, 'r', '  ')).ok).toBe(false); expect(bad.calls).toHaveLength(0);
  });
  it('TE-03 offerTrialSeat and logSeatReply call the right functions', async () => {
    const c = rpc({ data: 'ok' }); await offerTrialSeat(c, 'r'); await logSeatReply(c, 'r', 'accepted');
    expect(c.calls).toEqual([['offer_trial_seat', { target_request: 'r' }], ['log_seat_reply', { target_request: 'r', reply_in: 'accepted' }]]);
  });
  it('TE-07 failures and throws are readable, never a crash; null client refused', async () => {
    for (const f of [() => proposeTrialTime(rpc({ error: { message: 'x' } }), 'r', 'a'), () => offerTrialSeat(rpc('throw'), 'r'), () => logSeatReply(null, 'r', 'declined'), () => enrolTrialChild(rpc('throw'), 'r', 'Parent')]) { const r = await f(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); }
  });
  it('TE-05 enrolTrialChild returns the new student id and sends the guardian name trimmed', async () => {
    const c = rpc({ data: 'stu1' }); expect(await enrolTrialChild(c, 'r', ' Fictional Parent ')).toEqual({ ok: true, studentId: 'stu1' });
    expect(c.calls[0]).toEqual(['enrol_trial_child', { target_request: 'r', guardian_name_in: 'Fictional Parent' }]);
    expect((await enrolTrialChild(c, 'r', 'x'.repeat(101))).ok).toBe(false);
  });
});
