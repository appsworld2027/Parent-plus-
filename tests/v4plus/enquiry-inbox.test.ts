// Lane L10 (W3.8): enquiries from the public page reuse the V4 visitor-request path (D-V4P-09). Fictional data only.
import { describe, expect, it } from 'vitest';
import { checkEnquiryConsent, ENQUIRY_PAGE_SIZE, inboxSummary, moveToTrials, pageRequests, preferredPick, submitVisitorV4, type PageBatch, type RpcLike, type VisitorRequest } from '../../src/visitors/rules';

const rpc = (map: Record<string, unknown>) => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); return { data: map[n] ?? null, error: null }; } }; return c; };
const req = (i: number, status: 'new' | 'seen' = 'new'): VisitorRequest => ({ id: `v${i}`, child_name: `Fictional ${i}`, guardian_phone: '9876543210', note: null, status, created_at: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString() });
const tok = 'c'.repeat(64);

describe('W3.8 enquiry wiring', () => {
  it('10.09 the consent line must be ticked before an enquiry is sent (minimal fields stay the V4 ones)', () => {
    expect(checkEnquiryConsent(false, 'Fictional Ananya')).toBe('Please agree to share these details with Fictional Ananya only.');
    expect(checkEnquiryConsent(false, '')).toBe('Please agree to share these details with the coach only.');
    expect(checkEnquiryConsent(true, 'x')).toBeNull();
  });
  it('10.10 the preferred batch preselects only a published batch with open seats (trial) or full (waitlist)', () => {
    const b: PageBatch[] = [{ id: 'b1', name: 'Fictional 5 PM', seats: 'open' }, { id: 'b2', name: 'Fictional Sat', seats: 'full' }];
    expect(preferredPick(b, 'b1')).toEqual({ b: b[0], kind: 'trial' });
    expect(preferredPick(b, 'b2')).toEqual({ b: b[1], kind: 'waitlist' });
    expect(preferredPick(b, 'zz')).toBeNull(); expect(preferredPick(b, undefined)).toBeNull(); expect(preferredPick([], 'b1')).toBeNull();
  });
  it('10.11 inbox pages 25 at a time, new requests first', () => {
    const rows = [...Array.from({ length: 30 }, (_, i) => req(i, i % 3 ? 'new' : 'seen'))];
    expect(ENQUIRY_PAGE_SIZE).toBe(25);
    const p1 = pageRequests(rows, 0), p2 = pageRequests(rows, 1);
    expect(p1.rows).toHaveLength(25); expect(p2.rows).toHaveLength(5); expect(p1.hasMore).toBe(true); expect(p2.hasMore).toBe(false);
    expect(p1.rows.slice(0, 20).every(r => r.status === 'new')).toBe(true);
    expect(pageRequests(rows, -4).rows).toEqual(p1.rows);
  });
  it('10.11 inbox summary counts new requests and unanswered questions (counts only, never who asked)', () => {
    expect(inboxSummary([req(1), req(2), req(3, 'seen')], 2)).toEqual({ newRequests: 2, unansweredQuestions: 2, label: '2 new requests · 2 unanswered questions' });
    expect(inboxSummary([], 0).label).toBe('No new requests');
    expect(inboxSummary([req(1)], 1).label).toBe('1 new request · 1 unanswered question');
    expect(inboxSummary([req(1)], -3).unansweredQuestions).toBe(0);
  });
  it('10.13 an enquiry goes through the existing anon insert and moves into Trial requests (then the trial and family invite path)', async () => {
    const c = rpc({ submit_visitor_request_v2: true, move_visitor_request_to_trials: 't9' });
    expect(await submitVisitorV4(c, tok, { batch: 'b1', kind: 'trial', child: 'Fictional Ria', age: '6', parent: 'Fictional Anita', phone: '98765 43210', note: '' })).toEqual({ ok: true });
    expect(await moveToTrials(c, 'v1', null)).toEqual({ ok: true, trialId: 't9' });
    expect(c.calls.map(x => x[0])).toEqual(['submit_visitor_request_v2', 'move_visitor_request_to_trials']);
  });
});
