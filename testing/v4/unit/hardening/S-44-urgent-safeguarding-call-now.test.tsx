// @vitest-environment happy-dom
// S-44 Urgent safeguarding case: if the alert to the case owner fails the coach sees "Call them now"; the emergency number is shown; the app says
// it is not an emergency service. Sources: 05-scenarios.md S-44, 09-ai-privacy-safeguarding.md section 5, 08 rule 7, prototype v4 V.support /
// A.opencase. Fictional data. Owner of the open parts: P28 (V8).
//
// CONTRACT (updated 5 Dec by P28, PROVISIONAL D-K5-ALERT, server in #289): rpc open_support_case keeps returning the case id string for a normal case; an urgent case goes
//   through rpc open_support_case_v2, which returns { id: string, reference, alert: 'sent' | 'failed' }.  A button "Send alert again" repeats the alert (rpc 'alert_case_owner' with { target_case }).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blocked } from '../../helpers';

vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { SupportCasesCard } from '../../../../src/support/SupportCasesCard';
import { SafetyBanner } from '../../../../src/roster/ProfileCards';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const CALL_NOW = 'Call them now. In immediate danger, call 112.';
const NOT_EMERGENCY = 'Not an emergency service. In immediate danger, call 112.';
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const row = (id: string, summary: string, urgency = 'normal', at = '2026-12-01T00:00:00Z') => ({ id, category: 'safety', urgency, summary, status: 'open', outcome: null, created_at: at });
function client(rows: any[], rpc: (n: string, a: any) => any) {
  const mk = () => { const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: rows, error: null }).then(f) }; return c; };
  return { from: () => mk(), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<SupportCasesCard academy="a" client={c} deliver={async () => true} build="9.9.9+test" />); }); await tick(); };
const openUrgent = async () => { await click('Category safety'); await click('Urgency: normal (tap for urgent)'); await type('Case summary', 'Child was hurt at pick-up'); await click('Add case'); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('S-44 support and safeguarding cases', () => {
  it('S-44 T1 urgent cases sort before normal ones, whatever their age', async () => {
    await mount(client([row('a', 'Old routine case', 'normal', '2026-11-01T00:00:00Z'), row('b', 'Child was hurt', 'urgent', '2026-12-04T00:00:00Z')], () => ({ data: null, error: null })));
    const t = text(); expect(t.indexOf('Child was hurt')).toBeGreaterThan(-1); expect(t.indexOf('Child was hurt')).toBeLessThan(t.indexOf('Old routine case'));
    expect(t).toContain('Urgent · safety: Child was hurt');
  });
  blocked('P88', 'S-44 T2 an urgent case is saved with urgency "urgent" and category "safety" in one call to open_support_case_v2, even on a double tap', async () => {
    const calls: any[] = []; const rows: any[] = [];
    await mount(client(rows, (n, a) => { calls.push([n, a]); rows.push(row('c1', 'Child was hurt at pick-up', 'urgent')); return { data: { id: 'c1', reference: 'CASE-105', alert: 'sent' }, error: null }; })); // v2 shape for an urgent case
    await click('Category safety'); await click('Urgency: normal (tap for urgent)'); await type('Case summary', 'Child was hurt at pick-up');
    const b = el('Add case')!; await act(async () => { b.click(); b.click(); }); await tick();
    expect(calls).toEqual([['open_support_case_v2', { target_academy: 'a', category_in: 'safety', urgency_in: 'urgent', summary_in: 'Child was hurt at pick-up' }]]);
  }, 'V8');
  it('S-44 T2b a normal case still goes through open_support_case (uuid), once, with urgency "normal", and never through the v2 urgent call', async () => {
    const calls: any[] = []; const rows: any[] = [];
    await mount(client(rows, (n, a) => { calls.push([n, a]); rows.push(row('c2', 'Fictional routine question', 'normal')); return { data: 'c2', error: null }; }));
    await type('Case summary', 'Fictional routine question');
    const b = el('Add case')!; await act(async () => { b.click(); b.click(); }); await tick();
    expect(calls).toHaveLength(1);
    expect(calls[0][0]).toBe('open_support_case');
    expect(calls[0][1]).toMatchObject({ target_academy: 'a', urgency_in: 'normal', summary_in: 'Fictional routine question' });
  });
  it('S-44 T3 when the case itself cannot be saved the coach is told nothing was saved and the typed text is kept', async () => {
    await mount(client([], () => ({ data: null, error: { message: 'x' } })));
    await openUrgent();
    expect(text()).toContain('Could not save the case.'); expect(text()).toContain('Nothing was saved.');
    expect((el('Case summary') as HTMLInputElement).value).toBe('Child was hurt at pick-up');
  });
  it('S-44 T4 a child with no safety card shows "not provided" and says that does not mean there are none (rule 7)', async () => {
    await act(async () => { root.render(<SafetyBanner studentId="s1" load={async () => ''} />); }); await tick();
    expect(text()).toContain('Safety facts: not provided. This does not mean there are none.');
  });
  it('S-44 T5 a safety card that fails to load never reads as "none"', async () => {
    await act(async () => { root.render(<SafetyBanner studentId="s1" load={async () => { throw new Error('x'); }} />); }); await tick();
    expect(text()).toContain('Safety facts could not load. Do not assume there are none.'); expect(text()).not.toContain('not provided');
  });
  it('S-44 T6 the support screen always says "Not an emergency service. In immediate danger, call 112."', async () => {
    await mount(client([], () => ({ data: null, error: null })));
    expect(text().includes(NOT_EMERGENCY), `missing "${NOT_EMERGENCY}"`).toBe(true);
  });
  it('S-44 T7 urgent case saved but the alert to the owner failed: the coach sees "Call them now. In immediate danger, call 112." and the case stays listed', async () => {
    const rows: any[] = [];
    await mount(client(rows, () => { rows.push(row('c1', 'Child was hurt at pick-up', 'urgent')); return { data: { id: 'c1', reference: 'CASE-105', alert: 'failed' }, error: null }; }));
    await openUrgent();
    expect(text().includes(CALL_NOW), `missing "${CALL_NOW}"`).toBe(true);
    expect(text()).toContain('Urgent · safety: Child was hurt at pick-up');
    expect(text()).not.toContain('Case CASE-105 opened.');
  });
  it('S-44 T8 urgent case and alert sent: the coach sees the reference "Case CASE-105 opened." and no "Call them now"', async () => {
    const rows: any[] = [];
    await mount(client(rows, () => { rows.push(row('c1', 'Child was hurt at pick-up', 'urgent')); return { data: { id: 'c1', reference: 'CASE-105', alert: 'sent' }, error: null }; }));
    await openUrgent();
    expect(text().includes('Case CASE-105 opened.'), 'reference line missing').toBe(true);
    expect(/call them now/i.test(text())).toBe(false);
  });
  blocked('P88', 'S-44 T9 after a failed alert, "Send alert again" repeats the alert once and, when it works, replaces "Call them now" with the reference', async () => {
    const calls: string[] = []; const rows: any[] = [];
    await mount(client(rows, (n) => { calls.push(n); if (n === 'open_support_case_v2') { rows.push(row('c1', 'Child was hurt at pick-up', 'urgent')); return { data: { id: 'c1', reference: 'CASE-105', alert: 'failed' }, error: null }; } return { data: true, error: null }; }));
    await openUrgent();
    expect(el('Send alert again'), 'no "Send alert again" button after a failed alert').not.toBeNull();
    await click('Send alert again');
    expect(calls.filter(n => n === 'alert_case_owner')).toHaveLength(1);
    expect(text().includes('Case CASE-105 opened.')).toBe(true); expect(/call them now/i.test(text())).toBe(false);
  }, 'V8');
  it('S-44 T10 an urgent case that cannot be saved at all also tells the coach to call now (nobody was alerted)', async () => {
    await mount(client([], () => ({ data: null, error: { message: 'x' } })));
    await openUrgent();
    expect(text().includes(CALL_NOW), `missing "${CALL_NOW}"`).toBe(true);
  });
});
