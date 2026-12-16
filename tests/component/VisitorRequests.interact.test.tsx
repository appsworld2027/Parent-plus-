// @vitest-environment happy-dom
// Browserless interaction test for G9 slice 2 (VT-01..VT-04, VT-07): public form and the coach's request list.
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
describe('VisitorForm', () => {
  it('VT-01 a valid request is sent once, even on double tap, and the family is thanked', async () => {
    const calls: any[] = []; let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    await render(<VisitorForm token={tok} client={{ rpc: async (n, a) => { if (n === 'get_shared_page_batches') return { data: [], error: null }; calls.push([n, a]); await gate; return { data: true, error: null }; } }} />); // no batches: the simple form (v4 adds per-batch choice)
    await type('Child first name', 'Fictional Ria'); await type('Your phone number', '98765 43210'); const b = el('Send trial request')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(calls).toEqual([['submit_visitor_request', { p_token: tok, child_in: 'Fictional Ria', phone_in: '9876543210', note_in: '' }]]); expect(text()).toContain('The coach will contact you');
  });
  it('VT-02 missing name, bad phone, or an email in the note shows a message and sends nothing', async () => {
    const calls: any[] = []; await render(<VisitorForm token={tok} client={{ rpc: async (n, a) => { if (n !== 'get_shared_page_batches') calls.push(n); return { data: true, error: null }; } }} />);
    await click('Send trial request'); expect(text()).toContain('Enter the child'); await type('Child first name', 'Ria'); await type('Your phone number', '123'); await click('Send trial request'); expect(text()).toContain('phone number');
    await type('Your phone number', '9876543210'); await type('Note for the coach', 'mail me a@b.co'); await click('Send trial request'); expect(text()).toContain('Remove emails'); expect(calls).toHaveLength(0);
  });
  it('VT-07 a refusal shows one generic message and keeps what was typed', async () => {
    await render(<VisitorForm token={tok} client={{ rpc: async () => ({ data: false, error: null }) }} />); await type('Child first name', 'Ria'); await type('Your phone number', '9876543210'); await click('Send trial request');
    expect(text()).toContain('could not be sent'); expect((el('Child first name') as HTMLInputElement).value).toBe('Ria');
  });
});
const req = (id: string, name: string, status = 'new', at = '2026-11-01T00:00:00Z', phone = '9876543210', note: string | null = null) => ({ id, child_name: name, guardian_phone: phone, note, status, created_at: at });
const lc = (rows: any[], rpc: (n: string, a: any) => any, fail = false) => { const mk = () => { const c: any = { _st: null as string | null, select: () => c, eq: (_: string, v: string) => { c._st = v; return c; }, order: () => c, limit: () => c, then: (f: any) => Promise.resolve(fail ? { data: null, error: { message: 'x' } } : { data: rows.filter(r => !c._st || r.status === c._st), error: null }).then(f) }; return c; }; return { from: () => mk(), rpc: async (n: string, a: any) => rpc(n, a) } as any; };
describe('VisitorRequestsCard', () => {
  it('VT-03 empty state explains where requests come from', async () => { await render(<VisitorRequestsCard client={lc([], () => ({}))} />); expect(text()).toContain('No requests yet'); });
  it('VT-03 new requests first, with WhatsApp and Mark as seen; seen ones have no mark button', async () => {
    await render(<VisitorRequestsCard client={lc([req('s', 'Seen Kid', 'seen'), req('n', 'New Kid', 'new', '2026-11-02T00:00:00Z', '9876543210', 'Saturdays')], () => ({}))} />);
    expect(text().indexOf('New Kid')).toBeLessThan(text().indexOf('Seen Kid')); expect(text()).toContain('Saturdays'); expect(el('Reply on WhatsApp to New Kid')).not.toBeNull(); expect(el('Mark Seen Kid as seen')).toBeNull();
  });
  it('VT-04 Mark as seen calls the function once and reloads', async () => {
    const calls: any[] = []; await render(<VisitorRequestsCard client={lc([req('n', 'New Kid')], (n, a) => { calls.push([n, a]); return { data: true, error: null }; })} />); await click('Mark New Kid as seen'); expect(calls).toEqual([['mark_visitor_request_seen', { target_request: 'n' }]]);
  });
  it('VT-04 WhatsApp opens only after the tap; an open failure is readable', async () => {
    const open = vi.fn(async () => { throw new Error('x'); }); await render(<VisitorRequestsCard client={lc([req('n', 'New Kid')], () => ({}))} openLink={open} />); expect(open).not.toHaveBeenCalled(); await click('Reply on WhatsApp to New Kid'); expect(open).toHaveBeenCalledTimes(1); expect(text()).toContain('Could not open WhatsApp');
  });
  it('VT-07 load failure offers Try again', async () => { await render(<VisitorRequestsCard client={lc([], () => ({}), true)} />); expect(text()).toContain('could not be loaded'); expect(el('Try again')).not.toBeNull(); });
  it('VT-07 with more than 100 requests the newest unseen ones are still shown (review C1)', async () => {
    const seenOld = Array.from({ length: 120 }, (_, i) => req(`s${i}`, `Seen${i}`, 'seen', `2026-10-${String(1 + (i % 28)).padStart(2, '0')}T00:00:00Z`)); const fresh = req('fresh', 'Fresh Kid', 'new', '2026-11-30T00:00:00Z');
    const mk = () => { const c: any = { _st: null as string | null, select: () => c, eq: (_: string, v: string) => { c._st = v; return c; }, order: () => c, limit: (n: number) => { c._n = n; return c; }, then: (f: any) => Promise.resolve({ data: (c._st === 'new' ? [fresh] : seenOld).slice(0, c._n), error: null }).then(f) }; return c; };
    await render(<VisitorRequestsCard client={{ from: () => mk(), rpc: async () => ({ data: true, error: null }) } as any} />); expect(text()).toContain('Fresh Kid'); expect(el('Mark Fresh Kid as seen')).not.toBeNull();
  });
});
