// @vitest-environment happy-dom
// QA-DEF-2407 browserless interaction test (VT4-01..VT4-07): per-batch visitor form and the coach's move into Trial requests.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { VisitorForm } from '../../src/visitors/VisitorForm';
import { VisitorRequestsCard } from '../../src/visitors/VisitorRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const tok = 'b'.repeat(64);
const render = async (n: React.ReactElement) => { await act(async () => { root.render(n); }); await tick(); };
beforeEach(() => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off'; /* these pin the V4 form: kill switch */ document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const BATCHES = [{ id: 'b1', name: 'Fictional Pots', seats: 'open' }, { id: 'b2', name: 'Fictional Weekend', seats: 'full' }];
const page = (submit: (a: any) => unknown = () => ({ data: true, error: null }), batches: unknown = BATCHES) => { const calls: any[] = []; return { calls, client: { rpc: async (n: string, a: any) => { calls.push([n, a]); return n === 'get_shared_page_batches' ? { data: batches, error: null } : submit(a); } } as any }; };
async function fill() { await type('Child first name', 'Fictional Ria'); await type('Child age', '6'); await type('Your first name', 'Fictional Anita'); await type('Your phone number', '98765 43210'); }

describe('VisitorForm v4', () => {
  it('VT4-01 each batch shows open or full with "Ask for a trial" or "Join the waitlist"', async () => {
    const p = page(); await render(<VisitorForm token={tok} client={p.client} />);
    expect(text()).toContain('Fictional Pots'); expect(text()).toContain('Seats open'); expect(text()).toContain('Full');
    expect(el('Ask for a trial in Fictional Pots')).not.toBeNull(); expect(el('Join the waitlist for Fictional Weekend')).not.toBeNull();
    expect(el('Join the waitlist for Fictional Pots')).toBeNull(); expect(el('Child first name')).toBeNull(); // the form opens only after a choice
  });
  it('VT4-02 a trial request is sent once with batch, age and parent name; the family is thanked', async () => {
    let release!: () => void; const gate = new Promise<void>(r => { release = r; }); const p = page(async () => { await gate; return { data: true, error: null }; });
    await render(<VisitorForm token={tok} client={p.client} />); await click('Ask for a trial in Fictional Pots'); expect(text()).toContain('Ask for a trial · Fictional Pots'); await fill();
    const b = el('Send request')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(p.calls.filter(c => c[0] === 'submit_visitor_request_v2')).toEqual([['submit_visitor_request_v2', { p_token: tok, batch_in: 'b1', kind_in: 'trial', child_in: 'Fictional Ria', age_in: 6, parent_in: 'Fictional Anita', phone_in: '9876543210', note_in: '' }]]);
    expect(text()).toContain('The coach will contact you');
  });
  it('VT4-02 joining a full batch\'s waitlist sends kind waitlist and says so', async () => {
    const p = page(); await render(<VisitorForm token={tok} client={p.client} />); await click('Join the waitlist for Fictional Weekend'); await fill(); await click('Send request');
    expect(p.calls.find(c => c[0] === 'submit_visitor_request_v2')![1]).toMatchObject({ batch_in: 'b2', kind_in: 'waitlist' }); expect(text()).toContain('on the waitlist for Fictional Weekend');
  });
  it('VT4-03 a bad age or blank parent name shows a message and sends nothing; a refusal keeps what was typed; Choose another class goes back', async () => {
    const p = page(() => ({ data: false, error: null })); await render(<VisitorForm token={tok} client={p.client} />); await click('Ask for a trial in Fictional Pots'); await fill();
    await type('Child age', '18'); await click('Send request'); expect(text()).toContain('age from 2 to 17'); await type('Child age', '6'); await type('Your first name', ' '); await click('Send request'); expect(text()).toContain('your first name');
    expect(p.calls.some(c => c[0] === 'submit_visitor_request_v2')).toBe(false);
    await type('Your first name', 'Fictional Anita'); await click('Send request'); expect(text()).toContain('could not be sent'); expect((el('Child first name') as HTMLInputElement).value).toBe('Fictional Ria');
    await click('Choose another class'); expect(el('Child first name')).toBeNull(); expect(el('Ask for a trial in Fictional Pots')).not.toBeNull();
  });
  it('VT4-01 no batches or a failed batch load falls back to the simple request form', async () => {
    for (const batches of [[], null]) { const p = page(() => ({ data: true, error: null }), batches); await render(<VisitorForm token={tok} client={p.client} />); expect(el('Child first name')).not.toBeNull(); expect(el('Send trial request')).not.toBeNull(); await act(async () => { root.unmount(); }); root = createRoot(host); }
  });
});

const vreq = (o: Record<string, unknown>) => ({ id: 'v1', child_name: 'Fictional Ria', guardian_phone: '9876543210', note: null, status: 'new', created_at: '2026-12-06T00:00:00Z', batch_id: 'b1', kind: 'trial', child_age: 6, parent_first_name: 'Fictional Anita', trial_request_id: null, ...o });
const coachClient = (rows: any[], rpc: (n: string, a: any) => any) => {
  const mk = (t: string) => { const c: any = { _st: null as string | null, select: () => c, eq: (_: string, v: string) => { c._st = v; return c; }, is: () => c, order: () => c, limit: () => c,
    then: (f: any) => Promise.resolve({ data: t === 'batches' ? [{ id: 'b1', name: 'Fictional Pots' }, { id: 'b2', name: 'Fictional Weekend' }] : rows.filter(r => !c._st || r.status === c._st), error: null }).then(f) }; return c; };
  return { from: (t: string) => mk(t), rpc: async (n: string, a: any) => rpc(n, a) } as any;
};
describe('VisitorRequestsCard v4', () => {
  it('VT4-06 a trial request shows batch, age and parent; Move to Trial requests calls the function once and says what to do next', async () => {
    const calls: any[] = []; const rows = [vreq({})];
    await render(<VisitorRequestsCard client={coachClient(rows, (n, a) => { calls.push([n, a]); rows[0] = vreq({ status: 'seen', trial_request_id: 't1' }); return { data: 't1', error: null }; })} />);
    expect(text()).toContain('Trial · Fictional Pots · age 6 · parent Fictional Anita');
    await click('Move Fictional Ria to Trial requests'); expect(calls).toEqual([['move_visitor_request_to_trials', { target_request: 'v1', target_batch: null }]]);
    expect(text()).toContain('Fictional Ria is now in Trial requests. Propose a time there.'); expect(text()).toContain('Moved to Trial requests'); expect(el('Move Fictional Ria to Trial requests')).toBeNull();
  });
  it('VT4-06 a waitlist request is added to that batch\'s waitlist', async () => {
    const calls: any[] = []; await render(<VisitorRequestsCard client={coachClient([vreq({ kind: 'waitlist', batch_id: 'b2' })], (n, a) => { calls.push([n, a]); return { data: 't2', error: null }; })} />);
    expect(text()).toContain('Waitlist · Fictional Weekend'); await click('Add Fictional Ria to the waitlist'); expect(calls).toHaveLength(1); expect(text()).toContain('on the Fictional Weekend waitlist');
  });
  it('VT4-07 an old request without a batch asks the coach to choose one first', async () => {
    const calls: any[] = []; await render(<VisitorRequestsCard client={coachClient([vreq({ batch_id: null, child_age: null, parent_first_name: null })], (n, a) => { calls.push([n, a]); return { data: 't3', error: null }; })} />);
    expect(el('Move Fictional Ria to Trial requests')).toBeNull(); await click('Add Fictional Ria to a batch as a trial request'); await click('Move Fictional Ria to Fictional Weekend');
    expect(calls).toEqual([['move_visitor_request_to_trials', { target_request: 'v1', target_batch: 'b2' }]]);
  });
  it('VT4-07 a refused move shows a plain message and keeps the request', async () => {
    await render(<VisitorRequestsCard client={coachClient([vreq({})], () => ({ data: null, error: { message: 'Already moved to Trial requests' } }))} />);
    await click('Move Fictional Ria to Trial requests'); expect(text()).toContain('already in Trial requests'); expect(text()).toContain('Fictional Ria');
  });
});
