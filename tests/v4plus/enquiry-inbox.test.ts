// Lane L10 (W3.8): enquiries from the public page reuse the V4 visitor-request path (D-V4P-09). Fictional data only.
import { describe, expect, it } from 'vitest';
import { loadPageBatches, validRef, batchIdForLabel, unansweredQuestionCount, checkEnquiryConsent, ENQUIRY_PAGE_SIZE, inboxSummary, moveToTrials, pageRequests, preferredPick, submitVisitorV4, type PageBatch, type RpcLike, type VisitorRequest } from '../../src/visitors/rules';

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

describe('Parent engagement lane P-E1 (10.10 timing → batch, 10.11 unanswered questions)', () => {
  const b: PageBatch[] = [{ id: 'b1', name: 'Fictional 5 PM', seats: 'open' }, { id: 'b2', name: 'Fictional Sat', seats: 'full' }, { id: 'b3', name: 'fictional  sat', seats: 'open' }];
  it('10.10 a tapped class time maps to the published batch with the same name (case and spacing ignored)', () => {
    expect(batchIdForLabel(b, 'Fictional 5 PM')).toBe('b1');
    expect(batchIdForLabel(b, '  fictional 5 pm ')).toBe('b1');
  });
  it('10.10 the redacted "Class group" label, an unknown label, an empty label or an ambiguous label selects nothing (the guest picks from the list)', () => {
    expect(batchIdForLabel(b, 'Class group')).toBeUndefined();
    expect(batchIdForLabel(b, 'Nope')).toBeUndefined();
    expect(batchIdForLabel(b, '')).toBeUndefined();
    expect(batchIdForLabel(b, undefined)).toBeUndefined();
    expect(batchIdForLabel(b, 'Fictional Sat')).toBeUndefined();
    expect(batchIdForLabel([], 'Fictional 5 PM')).toBeUndefined();
  });
  it('10.11 unanswered questions = new requests with no batch and a note (the "ask the coach" path); seen, batch and note-less requests do not count', () => {
    const q = (i: number, over: Partial<VisitorRequest>): VisitorRequest => ({ ...req(i), ...over });
    const rows = [q(1, { note: 'Is there a trial class?' }), q(2, { note: 'Fees?', status: 'seen' }), q(3, { note: 'Question', batch_id: 'b1' }), q(4, { note: '   ' }), q(5, { note: null }), q(6, { note: 'Timings?' })];
    expect(unansweredQuestionCount(rows)).toBe(2);
    expect(unansweredQuestionCount([])).toBe(0);
  });
  it('10.11 the count is a number only: no note text, name or phone is exposed by the summary label', () => {
    const rows = [{ ...req(1), note: 'Secret question text' }];
    const label = inboxSummary(rows, unansweredQuestionCount(rows)).label;
    expect(label).toBe('1 new request · 1 unanswered question'); expect(label).not.toMatch(/Secret|Fictional|9876/);
  });
});

describe('P-E1 regression: the V4+ page sends a slug, not a token (found by the 10.10 test)', () => {
  it('a readable slug is a valid page ref; a bad ref is still refused', async () => {
    expect(validRef('fictional-clay')).toBe(true); expect(validRef('c'.repeat(64))).toBe(true);
    for (const bad of ['', 'ab', 'Has Space', 'UPPER', 'x'.repeat(41), '-lead', 'a--b']) expect(validRef(bad)).toBe(false);
    const c = rpc({ get_shared_page_batches: [{ id: 'b1', name: 'Fictional 5 PM', seats: 'open' }], submit_visitor_request_v2: true });
    const f = { batch: 'b1', kind: 'trial' as const, child: 'Fictional Ria', age: '6', parent: 'Fictional Anita', phone: '98765 43210', note: '' };
    expect(await loadPageBatches(c, 'fictional-clay', validRef)).toEqual({ ok: true, batches: [{ id: 'b1', name: 'Fictional 5 PM', seats: 'open' }] });
    expect(await loadPageBatches(c, 'Has Space', validRef)).toEqual({ ok: false, batches: [] });
    expect(await loadPageBatches(c, 'fictional-clay')).toEqual({ ok: false, batches: [] }); // V4 (flag off) stays token-only
    expect(await submitVisitorV4(c, 'fictional-clay', f, validRef)).toEqual({ ok: true });
    expect(await submitVisitorV4(c, 'Has Space', f, validRef)).toEqual({ ok: false, reason: 'This page link is not valid.' });
    expect(await submitVisitorV4(c, 'fictional-clay', f)).toEqual({ ok: false, reason: 'This page link is not valid.' });
  });
});
