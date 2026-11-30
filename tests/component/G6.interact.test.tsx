// @vitest-environment happy-dom
// Browserless interaction tests for G6: kind check-in (KC), academy report (AR), export and closure (EX, CL).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { CheckInCard } from '../../src/checkins/CheckInCard';
import { AcademyReportCard } from '../../src/reports/AcademyReportCard';
import { AccountDataCard } from '../../src/account/AccountDataCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
async function type(l: string, v: string) { const e = el(l) as HTMLTextAreaElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
function client(tables: Record<string, any[] | 'fail'>, rpc: (n: string, a: any) => any = () => ({ data: true, error: null })) {
  const mk = (t: string) => { const c: any = {}; for (const k of ['select', 'eq', 'in', 'is', 'gte', 'lt', 'order', 'limit', 'range']) c[k] = () => c; c.maybeSingle = () => Promise.resolve(tables[t] === 'fail' ? { data: null, error: { message: 'x' } } : { data: (tables[t] as any[])?.[0] ?? null, error: null }); c.then = (f: any) => Promise.resolve(tables[t] === 'fail' ? { data: null, error: { message: 'x' } } : { data: tables[t] ?? [], error: null }).then(f); return c; };
  return { from: mk, rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const NOW = new Date('2026-11-30T10:00:00Z');
const sess = [1, 2, 3].map(n => ({ id: `s${n}`, starts_at: `2026-11-${10 + n * 2}T10:00:00Z`, status: 'scheduled' }));
const absent = sess.map(x => ({ session_id: x.id, status: 'absent' }));
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mount = async (n: React.ReactElement) => { await act(async () => { root.render(n); }); await tick(); };
describe('CheckInCard', () => {
  it('KC-01 hidden when fewer than 3 absences in a row', async () => { await mount(<CheckInCard academy="a" academyName="Fictional Studio" student="s" name="Ria" now={NOW} client={client({ attendance: absent.slice(0, 2), class_sessions: sess, parent_coach_links: [] })} />); expect(text()).toBe(''); });
  it('KC-02 shows an editable fact-only draft; approving sends it once, even on double tap', async () => {
    const calls: any[] = []; await mount(<CheckInCard academy="a" academyName="Fictional Studio" student="s" name="Ria" now={NOW} client={client({ attendance: absent, class_sessions: sess, parent_coach_links: [{ id: 'l1', active: true }] }, (n, a) => { calls.push([n, a]); return { data: true, error: null }; })} />);
    expect(text()).toContain('3 classes in a row'); expect((el('Check-in message') as HTMLTextAreaElement).value).toContain('Is everything okay?');
    const b = el('Approve and send check-in')!; await act(async () => { b.click(); b.click(); }); await tick(); expect(calls).toHaveLength(1); expect(calls[0][0]).toBe('send_family_message'); expect(text()).toContain('Check-in sent.');
  });
  it('KC-03 a prediction is refused with a message and nothing is sent; the text is kept', async () => {
    const calls: any[] = []; await mount(<CheckInCard academy="a" academyName="Fictional Studio" student="s" name="Ria" now={NOW} client={client({ attendance: absent, class_sessions: sess, parent_coach_links: [{ id: 'l1', active: true }] }, (n, a) => { calls.push(n); return { data: true, error: null }; })} />);
    await type('Check-in message', 'Ria will drop out soon'); await click('Approve and send check-in'); expect(text()).toContain('Remove predictions'); expect(calls).toHaveLength(0); expect((el('Check-in message') as HTMLTextAreaElement).value).toBe('Ria will drop out soon');
  });
  it('KC-04 no connected family: no send button, copy guidance; failed send keeps the text; load failure shows Try again', async () => {
    await mount(<CheckInCard academy="a" academyName="F" student="s" name="Ria" now={NOW} client={client({ attendance: absent, class_sessions: sess, parent_coach_links: [{ id: 'l1', active: false }] })} />); expect(el('Approve and send check-in')).toBeNull(); expect(text()).toContain('not connected');
    await mount(<CheckInCard academy="a" academyName="F" student="s" name="Ria2" now={NOW} client={client({ attendance: absent, class_sessions: sess, parent_coach_links: [{ id: 'l1', active: true }] }, () => ({ data: null, error: { message: 'x' } }))} />); await click('Approve and send check-in'); expect(text()).toContain('Nothing was sent'); expect(el('Check-in message')).toBeTruthy();
    await mount(<CheckInCard academy="a" academyName="F" student="s" name="Ria3" now={NOW} client={client({ attendance: 'fail' })} />); expect(text()).toContain('could not be loaded'); expect(el('Try again')).toBeTruthy();
  });
});
describe('AcademyReportCard', () => {
  const rows = { class_sessions: [{ id: 'a', starts_at: '2026-11-03T10:00:00Z', status: 'scheduled' }, { id: 'b', starts_at: '2026-11-05T10:00:00Z', status: 'cancelled' }], attendance: [{ session_id: 'a', student_id: 'x', status: 'present' }, { session_id: 'a', student_id: 'y', status: 'absent' }] };
  it('AR-01 shows counts, the rate and the definitions', async () => { await mount(<AcademyReportCard academy="a" timezone="Asia/Kolkata" now={NOW} client={client(rows)} />); const t = text(); expect(t).toContain('Classes held: 1 (1 cancelled)'); expect(t).toContain('Attendance rate: 50%'); expect(t).toContain('Excused: Marks recorded as excused'); });
  it('AR-02 empty month and no marks say so, never 0%', async () => {
    await mount(<AcademyReportCard academy="a" timezone="Asia/Kolkata" now={NOW} client={client({ class_sessions: [], attendance: [] })} />); expect(text()).toContain('No classes were scheduled this month.');
    await mount(<AcademyReportCard academy="a" timezone="Asia/Kolkata" now={NOW} client={client({ class_sessions: rows.class_sessions, attendance: [] })} />); expect(text()).toContain('not enough marks yet'); expect(text()).not.toContain('0%');
  });
  it('AR-03 load failure shows Try again; month buttons move between months', async () => {
    await mount(<AcademyReportCard academy="a" timezone="Asia/Kolkata" now={NOW} client={client({ class_sessions: 'fail' })} />); expect(text()).toContain('could not be loaded'); expect(el('Try again')).toBeTruthy();
    await mount(<AcademyReportCard academy="a" timezone="Asia/Kolkata" now={NOW} client={client(rows)} />); expect(text()).toContain('November 2026'); expect(el('Next month')).toBeNull(); await click('Previous month'); expect(text()).toContain('October 2026'); expect(el('Next month')).toBeTruthy();
  });
});
describe('AccountDataCard', () => {
  it('EX-01 export builds and saves one dated file', async () => { const saved: string[] = []; await mount(<AccountDataCard academy="a" academyName="Fictional Studio" save={(n, j) => { saved.push(n, j); return true; }} client={client({ students: [{ id: 's1', name: 'Fictional Ria' }], account_closure_requests: [] })} />); await click('Export my data'); expect(saved[0]).toMatch(/^fictional-studio-export-\d{4}-\d{2}-\d{2}\.json$/); expect(JSON.parse(saved[1]).counts.students).toBe(1); expect(text()).toContain('Saved fictional-studio-export'); });
  it('EX-02 no download support says so; a failed table read shows a message and saves nothing', async () => {
    await mount(<AccountDataCard academy="a" academyName="F" save={() => false} client={client({ account_closure_requests: [] })} />); await click('Export my data'); expect(text()).toContain('Download works in the web app');
    const saved: string[] = []; await mount(<AccountDataCard academy="a" academyName="F" save={n => { saved.push(n); return true; }} client={client({ students: 'fail', account_closure_requests: [] })} />); await click('Export my data'); expect(text()).toContain('could not be built'); expect(saved).toHaveLength(0);
  });
  it('CL-01 closure needs a second confirm, says nothing is deleted, and records the request', async () => {
    const calls: string[] = []; await mount(<AccountDataCard academy="a" academyName="Fictional Studio" client={client({ account_closure_requests: [] }, n => { calls.push(n); return { data: true, error: null }; })} />);
    expect(text()).toContain('Nothing is deleted'); await click('Request account closure'); expect(calls).toHaveLength(0); await click('Keep my account'); expect(el('Request account closure')).toBeTruthy();
    await click('Request account closure'); await click('Yes, request closure'); expect(calls).toEqual(['request_account_closure']); expect(text()).toContain('Closure requested. Nothing was deleted.');
  });
  it('CL-02 an open request offers Cancel; a failed request shows a message', async () => {
    const calls: string[] = []; await mount(<AccountDataCard academy="a" academyName="F" client={client({ account_closure_requests: [{ id: 'r1' }] }, n => { calls.push(n); return { data: true, error: null }; })} />); expect(el('Request account closure')).toBeNull(); await click('Cancel closure request'); expect(calls).toEqual(['cancel_account_closure']);
    await mount(<AccountDataCard academy="a" academyName="F" client={client({ account_closure_requests: [] }, () => ({ data: null, error: { message: 'x' } }))} />); await click('Request account closure'); await click('Yes, request closure'); expect(text()).toContain('Nothing was changed');
  });
});
