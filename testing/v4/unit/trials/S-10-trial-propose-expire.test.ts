// S-10 (CP-J2, R-J2): Proposed time, no reply -> Expired; closed requests (Declined, Expired, Cancelled, Enrolled) allow no action.
// Unit seam: src/trials/rules.ts (the coach screen's rule helpers). Expectations come from PM pack 08-rules-states-data.md and 07-prd R-J2, not from tests/trial-*.test.ts.
import { describe, expect, it } from 'vitest';
import { blocked, readText } from '../../helpers';
import { canAccept, canEnrol, decideTrial, type TrialRow } from '../../../../src/trials/rules';

const row = (status: string, extra: Partial<TrialRow> = {}) => ({ id: 'r1', batch_id: 'b1', child_name: 'Aditya', guardian_phone: null, note: null, status, decision_note: null, created_at: '2026-12-01T09:00:00Z', proposed_time: 'Thu 3 Dec 5 pm', seat_offered_at: '2026-12-02T09:00:00Z', family_reply: 'accepted', enrolled_student_id: null, ...extra }) as unknown as TrialRow;
const CLOSED = ['declined', 'expired', 'cancelled', 'enrolled'];

describe('S-10 propose, expire and closed requests', () => {
  blocked('P41', 'S-10 T1 the request status set has Proposed, Expired and Cancelled (pack 08: Requested, Proposed, Accepted, Declined, Expired, Cancelled, Enrolled)', () => {
    const src = readText('src/trials/rules.ts'); const type = src.split('\n').find(l => l.startsWith('export type TrialRow')) ?? '';
    for (const s of ['proposed', 'expired', 'cancelled']) expect(type, `TrialRow.status lacks '${s}'`).toContain(`'${s}'`);
  }, 'V6');
  blocked('P41', 'S-10 T2 no coach action is offered on any closed request (canAccept is false for Declined, Expired, Cancelled, Enrolled even with a proposed time)', () => {
    for (const s of CLOSED) expect(canAccept(row(s)), `canAccept(${s})`).toBe(false);
  }, 'V6');
  it('S-10 T3 a closed request can never be enrolled, whatever the family reply', () => {
    for (const s of CLOSED) expect(canEnrol(row(s)), `canEnrol(${s})`).toBe(false);
    expect(canEnrol(row('requested'))).toBe(false);
  });
  blocked('P41', 'S-10 T4 a stale-screen action on a closed request tells the coach to reload', async () => {
    const stale = { rpc: async () => ({ data: null, error: { message: 'Request is closed' } }) };
    const r = await decideTrial(stale, 'r1', 'accepted', '');
    expect(r.ok).toBe(false); expect(r.ok ? '' : r.reason).toMatch(/reload/i);
  }, 'V6');
  it('S-10 T5 a failed decision is a readable refusal and never a crash (offline throw)', async () => {
    const offline = { rpc: async () => { throw new Error('offline'); } };
    expect(await decideTrial(offline, 'r1', 'accepted', '')).toEqual({ ok: false, reason: 'Could not save the decision. Check the connection and try again.' });
    expect(await decideTrial(null, 'r1', 'accepted', '')).toEqual({ ok: false, reason: 'Not available right now.' });
  });
});
