// G9 slice 2 visitor trial form rules and service (VT-01..VT-04, VT-07). Fictional data only.
import { describe, expect, it } from 'vitest';
import { checkVisitor, cleanPhone, submitVisitor, markSeen, sortRequests, type RpcLike, type VisitorRequest } from '../src/visitors/rules';
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
const tok = 'a'.repeat(64);
describe('visitor trial form rules', () => {
  it('VT-02 phone is cleaned to digits with an optional leading +, 10..13 digits', () => {
    expect(cleanPhone(' +91 98765-43210 ')).toBe('+919876543210'); expect(cleanPhone('(98765) 43210')).toBe('9876543210'); expect(cleanPhone('12345')).toBeNull(); expect(cleanPhone('abc')).toBeNull(); expect(cleanPhone('9'.repeat(14))).toBeNull();
  });
  it('VT-02 child name 1..80, a phone, note at most 200', () => {
    expect(checkVisitor({ child: 'Fictional Ria', phone: '9876543210', note: '' })).toBeNull(); expect(checkVisitor({ child: '  ', phone: '9876543210', note: '' })).toContain('child');
    expect(checkVisitor({ child: 'x'.repeat(81), phone: '9876543210', note: '' })).toContain('80'); expect(checkVisitor({ child: 'Ria', phone: '123', note: '' })).toContain('phone'); expect(checkVisitor({ child: 'Ria', phone: '9876543210', note: 'x'.repeat(201) })).toContain('200');
  });
  it('VT-02 an email or a second phone number in the note is refused', () => { expect(checkVisitor({ child: 'Ria', phone: '9876543210', note: 'mail a@b.co' })).toContain('note'); expect(checkVisitor({ child: 'Ria', phone: '9876543210', note: 'or 98765 43211' })).toContain('note'); });
  it('VT-01 submit sends the token and cleaned fields; invalid never reaches the database', async () => {
    const c = rpc({ data: true }); expect(await submitVisitor(c, tok, { child: ' Fictional Ria ', phone: '98765 43210', note: ' Saturdays ' })).toEqual({ ok: true });
    expect(c.calls[0]).toEqual(['submit_visitor_request', { p_token: tok, child_in: 'Fictional Ria', phone_in: '9876543210', note_in: 'Saturdays' }]);
    const b = rpc({}); expect((await submitVisitor(b, tok, { child: '', phone: '9876543210', note: '' })).ok).toBe(false); expect((await submitVisitor(b, 'short', { child: 'Ria', phone: '9876543210', note: '' })).ok).toBe(false); expect(b.calls).toHaveLength(0);
  });
  it('VT-07 a refusal, throw or false answer is a readable message that does not reveal why', async () => {
    for (const x of [() => submitVisitor(rpc({ error: { message: 'x' } }), tok, { child: 'Ria', phone: '9876543210', note: '' }), () => submitVisitor(rpc('throw'), tok, { child: 'Ria', phone: '9876543210', note: '' }), () => submitVisitor(rpc({ data: false }), tok, { child: 'Ria', phone: '9876543210', note: '' })]) { const r = await x(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason).toContain('could not be sent'); }
  });
  it('VT-04 coach marks seen through the function; new first then oldest', async () => {
    const c = rpc({ data: true }); expect((await markSeen(c, 'r1')).ok).toBe(true); expect(c.calls[0]).toEqual(['mark_visitor_request_seen', { target_request: 'r1' }]); expect((await markSeen(null, 'r1')).ok).toBe(false);
    const r = (id: string, status: 'new' | 'seen', at: string): VisitorRequest => ({ id, child_name: id, guardian_phone: '9', note: null, status, created_at: at });
    expect(sortRequests([r('s', 'seen', '2026-11-01'), r('n2', 'new', '2026-11-03'), r('n1', 'new', '2026-11-02')]).map(x => x.id)).toEqual(['n1', 'n2', 's']);
  });
});
