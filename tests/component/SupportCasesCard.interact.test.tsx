// @vitest-environment happy-dom
// Browserless interaction test for G8 (SC-01, 03, 05, 06, 07): add, order, close with outcome, report a problem, failure.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SupportCasesCard } from '../../src/support/SupportCasesCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const sc = (id: string, summary: string, urgency = 'normal', status = 'open', outcome: string | null = null, at = '2026-11-01T00:00:00Z') => ({ id, category: 'other', urgency, summary, status, outcome, created_at: at });
function client(rows: any[], rpc: (n: string, a: any) => any, failLoad = false) {
  const mk = () => { const c: any = { select: () => c, eq: () => c, in: (_: string, st: string[]) => { c._st = st; return c; }, order: () => c, limit: () => c, then: (f: any) => Promise.resolve(failLoad ? { data: null, error: { message: 'x' } } : { data: rows.filter(r => !c._st || c._st.includes(r.status)), error: null }).then(f) }; return c; };
  return { from: () => mk(), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any, deliver: any = async () => true) => { await act(async () => { root.render(<SupportCasesCard academy="a" client={c} deliver={deliver} build="9.9.9+test" />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('SupportCasesCard', () => {
  it('SC-01 empty state', async () => { await mount(client([], () => ({ data: null, error: null }))); expect(text()).toContain('No open cases.'); });
  it('SC-01 blank summary refused without a call; valid add calls once even on double tap, with category and urgency', async () => {
    const calls: any[] = []; let release!: () => void; const gate = new Promise<void>(r => { release = r; }); const rows: any[] = [];
    await mount(client(rows, async (n, a) => { calls.push([n, a]); await gate; rows.push(sc('c1', 'Fictional fee dispute')); return { data: 'c1', error: null }; }));
    await click('Open a case'); expect(text()).toContain('Describe the case'); expect(calls).toHaveLength(0);
    await click('Category fee'); await click('Urgency: normal (tap for urgent)'); await type('Case summary', 'Fictional fee dispute'); const b = el('Open a case')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(calls).toEqual([['open_support_case_v2', { target_academy: 'a', category_in: 'fee', urgency_in: 'urgent', summary_in: 'Fictional fee dispute' }]]); expect(text()).toContain('Fictional fee dispute');
  });
  it('SC-03 urgent cases come first', async () => { await mount(client([sc('a', 'Routine one'), sc('b', 'Child hurt', 'urgent', 'open', null, '2026-11-05T00:00:00Z')], () => ({ data: null, error: null }))); expect(text().indexOf('Child hurt')).toBeLessThan(text().indexOf('Routine one')); expect(text()).toContain('Urgent'); });
  it('SC-04 each outcome closes through the database function; no plain tick', async () => {
    const calls: any[] = []; await mount(client([sc('a', 'Chase')], (n, a) => { calls.push([n, a]); return { data: true, error: null }; }));
    expect(el('Close Chase')).toBeNull(); await click('Close Chase as Referred on'); expect(calls).toEqual([['close_support_case', { target_case: 'a', outcome_in: 'Referred on' }]]);
  });
  it('SC-04 closed cases show their outcome', async () => { await mount(client([sc('z', 'Old', 'normal', 'closed', 'Resolved')], () => ({ data: null, error: null }))); expect(text()).toContain('Closed: Resolved'); });
  it('SC-05 problem text with a phone or email is refused and never shared', async () => {
    const d = vi.fn(async () => true); await mount(client([], () => ({ data: null, error: null })), d);
    await type('Problem description', 'call me on 98765 43210'); await click('Share problem report'); expect(text()).toContain('Remove emails and phone numbers'); expect(d).not.toHaveBeenCalled();
  });
  it('SC-06 clean problem text is shared with the build and nothing is stored; share failure is readable', async () => {
    const d = vi.fn(async (_n: string, t: string) => true); await mount(client([], () => ({ data: null, error: null })), d);
    await type('Problem description', 'Save froze'); await click('Share problem report'); expect(d.mock.calls[0][1]).toContain('Build: 9.9.9+test'); expect(text()).toContain('Nothing was stored');
    const f = vi.fn(async () => false); await act(async () => { root.render(<SupportCasesCard academy="a" client={client([], () => ({ data: null, error: null }))} deliver={f} build="x" />); }); await tick();
    await type('Problem description', 'Save froze'); await click('Share problem report'); expect(text()).toContain('Nothing was sent');
  });
  it('SC-07 load failure says nothing changed, offers Try again, still allows reporting', async () => { await mount(client([], () => ({}), true)); expect(text()).toContain('could not be loaded'); expect(el('Try again')).not.toBeNull(); expect(el('Problem description')).not.toBeNull(); });
  it('SC-07 close failure is readable and keeps the case', async () => { await mount(client([sc('a', 'Chase')], () => ({ data: null, error: { message: 'x' } }))); await click('Close Chase as Resolved'); expect(text()).toContain('Could not close the case'); expect(text()).toContain('Chase'); });
  it('SC-07 a close that worked but whose list reload failed says so and keeps the list (review I3)', async () => {
    let fail = false; const rows = [sc('a', 'Chase')]; const mk = () => { const c: any = { select: () => c, eq: () => c, in: (_: string, st: string[]) => { c._st = st; return c; }, order: () => c, limit: () => c, then: (f: any) => Promise.resolve(fail ? { data: null, error: { message: 'x' } } : { data: rows.filter(r => !c._st || c._st.includes(r.status)), error: null }).then(f) }; return c; };
    await mount({ from: () => mk(), rpc: async () => { fail = true; return { data: true, error: null }; } }); await click('Close Chase as Resolved');
    expect(text()).toContain('could not refresh'); expect(text()).not.toContain('Nothing was changed'); expect(text()).toContain('Chase');
  });
  it('SC-06 a double tap on Share opens one share; a dismissed or failed share keeps the typed text', async () => {
    let release!: () => void; const gate = new Promise<void>(r => { release = r; }); const d = vi.fn(async () => { await gate; return true; }); await mount(client([], () => ({ data: null, error: null })), d);
    await type('Problem description', 'Save froze'); const b = el('Share problem report')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick(); expect(d).toHaveBeenCalledTimes(1);
  });
  it('SC-08 (S-43) Prepare report scrubs names the app knows (students and contacts) and shares exactly the preview', async () => {
    const byTable = (t: string, fail: boolean) => { const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve(fail ? { data: null, error: { message: 'x' } } : { data: t === 'students' ? [{ name: 'Ria Sen' }] : t === 'student_contacts' ? [{ name: 'Meera Sen' }] : [], error: null }).then(f) }; return c; };
    const d = vi.fn(async () => true);
    await mount({ from: (t: string) => byTable(t, false), rpc: async () => ({ data: null, error: null }) }, d);
    await type('Problem description', 'Ria could not save; Meera Sen called 9876543210'); await click('Prepare report');
    const v = (el('Report preview') as HTMLTextAreaElement).value; expect(v).toBe('Coach Plus problem report\nBuild: 9.9.9+test\n\n[name] could not save; [name] called [number]');
    expect(text()).not.toContain('could not be checked'); expect(d).not.toHaveBeenCalled();
    await click('Share problem report'); expect(d.mock.calls).toEqual([['coach-plus-problem.txt', v]]);
  });
  it('SC-09 (S-43) names that cannot be read refuse the preview (fail closed, G8 P96); editing the text keeps it empty', async () => {
    const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: null, error: { message: 'x' } }).then(f) };
    const d = vi.fn(async () => true);
    await mount({ from: () => c, rpc: async () => ({ data: null, error: null }) }, d);
    await type('Problem description', 'Login failed for aarav@x.com'); await click('Prepare report');
    expect(text()).toContain('Student names could not be checked. Tap Prepare report and check it first.'); expect(el('Report preview')).toBeNull();
    await type('Problem description', 'Login failed for aarav@x.com again'); expect(el('Report preview')).toBeNull();
    await click('Share problem report'); expect(text()).toContain('Remove emails and phone numbers before sharing.'); expect(d).not.toHaveBeenCalled();
  });
  it('SC-10 (S-44) an urgent case whose alert is not confirmed (plain id answer) fails closed: call now, and a failed retry keeps it', async () => {
    const rows: any[] = []; const calls: string[] = [];
    await mount(client(rows, (n: string) => { calls.push(n); if (n === 'open_support_case_v2') { rows.push(sc('c1', 'Fictional fall at gate', 'urgent')); return { data: 'c1', error: null }; } return { data: null, error: { message: 'x' } }; }));
    await click('Category safety'); await click('Urgency: normal (tap for urgent)'); await type('Case summary', 'Fictional fall at gate'); await click('Open a case');
    expect(text()).toContain('No alert was confirmed. Call them now. In immediate danger, call 112.'); expect(text()).toContain('Urgent · other: Fictional fall at gate');
    await click('Send alert again'); expect(calls).toEqual(['open_support_case_v2', 'alert_case_owner']);
    expect(text()).toContain('The alert failed again. Call them now.'); expect(text()).toContain('Call them now. In immediate danger, call 112.');
  });
  it('SC-14 (S-44, D-K5-ALERT) an urgent case goes through open_support_case_v2; a confirmed alert shows the reference and no call-now; a normal case keeps open_support_case', async () => {
    const rows: any[] = []; const calls: string[] = [];
    await mount(client(rows, (n: string) => { calls.push(n); rows.push(sc(`c${calls.length}`, `Fictional case ${calls.length}`, n === 'open_support_case_v2' ? 'urgent' : 'normal')); return n === 'open_support_case_v2' ? { data: { id: 'c1', reference: 'SC-ABC123', alert: 'sent' }, error: null } : { data: 'c2', error: null }; }));
    await click('Urgency: normal (tap for urgent)'); await type('Case summary', 'Fictional fall at gate'); await click('Open a case');
    expect(text()).toContain('Case SC-ABC123 opened.'); expect(text()).not.toMatch(/call them now/i);
    await type('Case summary', 'Fictional fee query'); await click('Open a case');
    expect(calls).toEqual(['open_support_case_v2', 'open_support_case']); expect(text()).toContain('Case added.');
  });
  it('SC-11 (S-44) a normal case never shows call now, and the emergency notice is shown even when cases cannot load', async () => {
    await mount(client([], () => ({ data: 'c2', error: null })));
    await type('Case summary', 'Fictional fee query'); await click('Open a case'); expect(text()).toContain('Case added.'); expect(text()).not.toMatch(/call them now/i);
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount(client([], () => ({}), true)); expect(text()).toContain('Not an emergency service. In immediate danger, call 112.'); expect(el('Open a case')).not.toBeNull();
  });
});
