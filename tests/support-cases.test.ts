// G8 support cases rules and service (SC-01..07). Fictional data only.
import { describe, expect, it, vi } from 'vitest';
import { scrubProblemText, alertCaseOwner, CATEGORIES, OUTCOMES, checkSummary, checkProblemText, buildProblemReport, openCase, closeCase, sortOpen, type RpcLike, type SupportCase } from '../src/support/rules';
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
const k = (id: string, urgency: 'normal' | 'urgent', at: string): SupportCase => ({ id, category: 'other', urgency, summary: id, status: 'open', outcome: null, created_at: at });
describe('support case rules', () => {
  it('SC-02 summary 1..300 after trimming', () => { expect(checkSummary('  ')).toContain('Describe'); expect(checkSummary('x'.repeat(301))).toContain('300'); expect(checkSummary('x'.repeat(300))).toBeNull(); });
  it('SC-02 lists are fixed', () => { expect(CATEGORIES).toEqual(['fee', 'attendance', 'safety', 'conduct', 'other']); expect(OUTCOMES).toEqual(['Resolved', 'Family informed', 'Referred on', 'No action needed']); });
  it('SC-03 urgent first, then oldest', () => { expect(sortOpen([k('n1', 'normal', '2026-11-01'), k('u2', 'urgent', '2026-11-03'), k('u1', 'urgent', '2026-11-02')]).map(r => r.id)).toEqual(['u1', 'u2', 'n1']); });
  it('SC-01 openCase sends trimmed fields; invalid never reaches the database', async () => {
    const c = rpc({ data: 'c1' }); expect(await openCase(c, 'a', { category: 'safety', urgency: 'urgent', summary: ' Fictional Ria hurt knee ' })).toEqual({ ok: true, id: 'c1' });
    expect(c.calls[0]).toEqual(['open_support_case_v2', { target_academy: 'a', category_in: 'safety', urgency_in: 'urgent', summary_in: 'Fictional Ria hurt knee' }]);
    const b = rpc({}); expect((await openCase(b, 'a', { category: 'x' as never, urgency: 'normal', summary: 'ok' })).ok).toBe(false); expect((await openCase(b, 'a', { category: 'fee', urgency: 'normal', summary: '' })).ok).toBe(false); expect(b.calls).toHaveLength(0);
  });
  it('SC-01b (D-K5-ALERT) a normal case keeps open_support_case; an urgent v2 answer is parsed into reference and alert', async () => {
    const n = rpc({ data: 'c2' }); expect(await openCase(n, 'a', { category: 'fee', urgency: 'normal', summary: 'Fictional fee query' })).toEqual({ ok: true, id: 'c2' }); expect(n.calls[0][0]).toBe('open_support_case');
    const u = rpc({ data: { id: 'c3', reference: 'SC-ABC123', alert: 'sent' } }); expect(await openCase(u, 'a', { category: 'safety', urgency: 'urgent', summary: 'Fictional fall' })).toEqual({ ok: true, id: 'c3', reference: 'SC-ABC123', alert: 'sent' }); expect(u.calls[0][0]).toBe('open_support_case_v2');
  });
  it('SC-04 closeCase needs a listed outcome', async () => { const c = rpc({ data: true }); expect((await closeCase(c, 'c1', 'Resolved')).ok).toBe(true); expect((await closeCase(c, 'c1', '' as never)).ok).toBe(false); expect(c.calls).toHaveLength(1); });
  it('SC-07 failures, throws and null client are readable', async () => { for (const x of [() => openCase(rpc({ error: { message: 'x' } }), 'a', { category: 'fee', urgency: 'normal', summary: 'x' }), () => closeCase(rpc('throw'), 'c', 'Resolved'), () => closeCase(null, 'c', 'Resolved')]) { const r = await x(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); } });
  it('SC-05 problem text refuses emails, phone numbers and token-like strings', () => {
    for (const t of ['mail me a@b.co', 'call 98765 43210', 'call +91 9876543210', 'key sk_live_abcdefghijklmnop1234', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc', 'abcdefghijklmnopqrstuvwxyz0123456789ABCD']) expect(checkProblemText(t)).toContain('Remove'); 
    expect(checkProblemText('   ')).toContain('Describe'); expect(checkProblemText('x'.repeat(501))).toContain('500'); expect(checkProblemText('The fee screen froze after I tapped Save')).toBeNull();
  });
  it('SC-06 report text carries the app version and the trimmed note only', () => { const r = buildProblemReport(' Save froze ', '1.0.0+abc1234'); expect(r).toContain('Save froze'); expect(r).toContain('1.0.0+abc1234'); expect(r).not.toContain('  Save'); });
  it('SC-05 more phone formats are refused (review I1)', () => {
    for (const x of ['98765  43210', '98765 - 43210', '98765 – 43210', '(987) 654-3210', '+91 (987) 654-3210', '987.654.3210', '98765/43210', '９８７６５４３２１０', '098765 43210']) expect(checkProblemText(`call ${x}`), x).toContain('Remove');
  });
  it('SC-05 ordinary text with dates, times, amounts and identifiers is allowed (review I2)', () => {
    for (const x of ['froze on 2026-11-30 10:30', 'at 2026-11-30 1030 it froze', 'fees 1500 2000 2500 were wrong', 'coach-photos-private-bucket-upload-failed-on-save', 'some_long_snake_case_identifier_name_here_ok', 'class at 4:30 on 12 Dec']) expect(checkProblemText(x), x).toBeNull();
  });
  it('SC-02 summary length counts characters, not UTF-16 units (review M2)', () => { expect(checkSummary('😀'.repeat(300))).toBeNull(); expect(checkSummary('😀'.repeat(301))).toContain('300'); });
});
describe('G8 P96 name matching survives lookalike letters (S-43)', () => {
  it('SC-22 a long name list is not searched name by name: only names whose first word is in the text cost a search, and none is missed', () => {
    const names = [...Array.from({ length: 2000 }, (_, i) => `Kid${i} Fictional`), 'Ria Sen', '\u039F\u03B4\u03C5\u03C3\u03C3\u03B5\u03CD\u03C2', 'Stra\u00DFer', '\u212Aabir'], built = vi.spyOn(globalThis, 'RegExp');
    let out = ''; try { out = scrubProblemText('ria sen, KID1999, \u039F\u0394\u03A5\u03A3\u03A3\u0395\u038E\u03A3, stra\u1E9Eer and kabir: could not save', names); expect(built.mock.calls.length).toBeLessThan(20); } finally { built.mockRestore(); }
    expect(out).toBe('[name], [name], [name], [name] and [name]: could not save');
  });
  it('SC-17 fullwidth letters in the text still match a known name', () => { expect(scrubProblemText('\uFF32\uFF49\uFF41 could not save', ['Ria Sen'])).toBe('[name] could not save'); });
  it('SC-18 dotless and dotted i lookalikes still match a known name', () => { expect(scrubProblemText('R\u0131a and R\u0130A could not save', ['Ria Sen'])).toBe('[name] and [name] could not save'); });
});
describe('G8 P96 alert_case_owner fails closed (S-44)', () => {
  const c = (data: unknown) => ({ rpc: async () => ({ data, error: null }) });
  it('SC-19 only an explicit { alert: "sent" } (or a bare true) counts as alerted; null, undefined and anything else fail closed', async () => {
    expect(await alertCaseOwner(c(null), 'c1')).toBe(false); expect(await alertCaseOwner(c(undefined), 'c1')).toBe(false);
    expect(await alertCaseOwner(c({}), 'c1')).toBe(false); expect(await alertCaseOwner(c('sent'), 'c1')).toBe(false); expect(await alertCaseOwner(c({ alert: 'failed' }), 'c1')).toBe(false);
    expect(await alertCaseOwner(c({ alert: 'sent' }), 'c1')).toBe(true); expect(await alertCaseOwner(c(true), 'c1')).toBe(true);
  });
});
