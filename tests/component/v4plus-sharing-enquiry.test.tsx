// @vitest-environment happy-dom
// Lane L10 (W3.8): public-page enquiry (10.09 consent line, 10.10 preferred batch) and the coach inbox (10.11 counts, paging).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { VisitorForm } from '../../src/visitors/VisitorForm';
import { PublicViewV2 } from '../../src/coachpage/PublicCoachPage';
import { VisitorRequestsCard } from '../../src/visitors/VisitorRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const render = async (n: React.ReactElement) => { await act(async () => { root.render(n); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const tok = 'd'.repeat(64);
const BATCHES = [{ id: 'b1', name: 'Fictional 5 PM', seats: 'open' }, { id: 'b2', name: 'Fictional Sat', seats: 'full' }];
const page = () => { const calls: any[] = []; return { calls, client: { rpc: async (n: string, a: any) => { calls.push([n, a]); return n === 'get_shared_page_batches' ? { data: BATCHES, error: null } : { data: true, error: null }; } } as any }; };
async function fill() { await type('Child first name', 'Fictional Ria'); await type('Child age', '6'); await type('Your first name', 'Fictional Anita'); await type('Your phone number', '98765 43210'); }

describe('V4+ enquiry form (flag on)', () => {
  it('10.10 a preferred batch from the page opens the form for that batch', async () => {
    const p = page(); await render(<VisitorForm token={tok} client={p.client} v4plus coachName="Fictional Ananya" preferredBatch="b2" />);
    expect(text()).toContain('Join the waitlist · Fictional Sat'); expect(el('Child first name')).not.toBeNull();
  });
  it('10.09 the consent line is required; nothing is sent until it is ticked', async () => {
    const p = page(); await render(<VisitorForm token={tok} client={p.client} v4plus coachName="Fictional Ananya" preferredBatch="b1" />);
    await fill(); expect(text()).toContain('I agree to share these details with Fictional Ananya only.');
    await click('Send request'); expect(text()).toContain('Please agree to share these details with Fictional Ananya only.');
    expect(p.calls.filter(c => c[0] === 'submit_visitor_request_v2')).toHaveLength(0);
    const box = el('I agree to share these details with Fictional Ananya only.')!; expect(box.getAttribute('aria-checked')).toBe('false');
    await click('I agree to share these details with Fictional Ananya only.'); expect(box.getAttribute('aria-checked')).toBe('true');
    await click('Send request'); expect(p.calls.filter(c => c[0] === 'submit_visitor_request_v2')).toHaveLength(1); expect(text()).toContain('Thank you');
  });
  it('10.09 with no coachName given, the consent line names the coach from the published page (get_shared_coach_page)', async () => {
    const calls: any[] = []; const client = { rpc: async (n: string, a: any) => { calls.push([n, a]); return n === 'get_shared_page_batches' ? { data: BATCHES, error: null } : n === 'get_shared_coach_page' ? { data: { coach_name: 'Fictional Neha', activity: 'Phonics' }, error: null } : { data: true, error: null }; } } as any;
    await render(<VisitorForm token={tok} client={client} v4plus preferredBatch="b1" />);
    expect(text()).toContain('I agree to share these details with Fictional Neha only.');
    expect(calls.find(c => c[0] === 'get_shared_coach_page')?.[1]).toEqual({ p_token: tok });
  });
  it('10.09 if the published name cannot load, the line falls back to "the coach" and the form still works', async () => {
    const client = { rpc: async (n: string) => n === 'get_shared_page_batches' ? { data: BATCHES, error: null } : n === 'get_shared_coach_page' ? { data: null, error: { message: 'x' } } : { data: true, error: null } } as any;
    await render(<VisitorForm token={tok} client={client} v4plus preferredBatch="b1" />);
    expect(text()).toContain('I agree to share these details with the coach only.');
  });
  it('10.09 flag off: the V4 form is unchanged (no consent line, unknown preferred batch ignored)', async () => {
    const p = page(); await render(<VisitorForm token={tok} client={p.client} v4plus={false} preferredBatch="b1" />);
    expect(text()).not.toContain('I agree'); expect(el('Ask for a trial in Fictional 5 PM')).not.toBeNull();
    expect(p.calls.map((c: any[]) => c[0])).toEqual(['get_shared_page_batches']);
  });
});

const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `v${i}`, child_name: `Fictional ${i}`, guardian_phone: '9876543210', note: null, status: 'new', created_at: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(), batch_id: null, kind: 'trial', child_age: null, parent_first_name: null, trial_request_id: null }));
const inbox = (data: unknown[]) => { const q: any = { select: () => q, eq: (_k: string, v: string) => { q.st = v; return q; }, order: () => q, limit: () => Promise.resolve({ data: q.st === 'new' ? data : [], error: null }), is: () => q }; return { rpc: async () => ({ data: null, error: null }), from: () => ({ ...q, select: () => { const z: any = { ...q }; z.eq = (_k: string, v: string) => { z.st = v; return z; }; z.order = () => z; z.limit = () => Promise.resolve({ data: z.st === 'new' ? data : z.st === undefined ? [] : [], error: null }); z.is = () => z; return z; } }) } as any; };

describe('V4+ enquiry inbox (flag on)', () => {
  it('10.11 shows the new-request and unanswered-question counts', async () => {
    await render(<VisitorRequestsCard client={inbox(rows(3))} v4plus unansweredQuestions={2} />);
    expect(text()).toContain('3 new requests · 2 unanswered questions');
  });
  it('10.11 pages 25 at a time with "Show more requests"', async () => {
    await render(<VisitorRequestsCard client={inbox(rows(30))} v4plus unansweredQuestions={0} />);
    expect(el('Mark Fictional 24 as seen')).not.toBeNull(); expect(el('Mark Fictional 25 as seen')).toBeNull();
    await click('Show more requests'); expect(el('Mark Fictional 29 as seen')).not.toBeNull(); expect(el('Show more requests')).toBeNull();
  });
  it('10.11 flag off: no counts line, no paging (V4 unchanged)', async () => {
    await render(<VisitorRequestsCard client={inbox(rows(30))} v4plus={false} />);
    expect(text()).not.toContain('unanswered'); expect(el('Mark Fictional 29 as seen')).not.toBeNull();
  });
});

const pg: any = { coach_name: 'Fictional Ananya', activity: 'Clay', about: 'Weekend clay classes for young children.', age_group: '4 to 7', area: 'Fictional Area', price_note: '', experience: '', qualifications: '', philosophy: '',
  teaching_modes: [], programmes: [], contact_channels: [], photo_url: null, theme_key: null, pack: 'drawing', slug: 'fictional-clay',
  timings: [{ label: 'Fictional 5 PM', day: 'Sat', time: '10:00', minutes: 60, seats: null }, { label: 'Fictional Sat', day: 'Sun', time: '17:30', minutes: 45, seats: null }, { label: 'Class group', day: 'Mon', time: '16:00', minutes: 45, seats: null }] };
describe('V4+ public page: class time → preferred batch (10.10, flag on)', () => {
  const prev = process.env.EXPO_PUBLIC_PERSONALISED_SPACE;
  beforeEach(() => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; });
  afterEach(() => { if (prev === undefined) delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; else process.env.EXPO_PUBLIC_PERSONALISED_SPACE = prev; });
  it('tapping a class time opens the enquiry for that published batch (trial when open, waitlist when full) and the consent line names the coach', async () => {
    await render(<PublicViewV2 state={{ page: pg }} pageRef={{ kind: 'slug', ref: 'fictional-clay' }} client={page().client} />);
    expect(el('Ask about Fictional 5 PM')).not.toBeNull();
    await click('Ask about Fictional 5 PM'); 
    expect(text()).toContain('Ask for a trial · Fictional 5 PM'); expect(text()).toContain('I agree to share these details with Fictional Ananya only.');
    await click('Choose another class'); await click('Ask about Fictional Sat');
    expect(text()).toContain('Join the waitlist · Fictional Sat');
  });
  it('the redacted "Class group" time has no ask button, and an unknown time leaves the guest on the batch list', async () => {
    const odd = { ...pg, timings: [...pg.timings, { label: 'Fictional Renamed', day: 'Tue', time: '09:00', minutes: 30, seats: null }] };
    await render(<PublicViewV2 state={{ page: odd }} pageRef={{ kind: 'slug', ref: 'fictional-clay' }} client={page().client} />);
    expect(el('Ask about Class group')).toBeNull();
    await click('Ask about Fictional Renamed'); expect(text()).toContain('Classes'); expect(text()).not.toContain('Ask for a trial ·');
  });
});

describe('V4+ enquiry inbox: unanswered questions from the inbox itself (10.11)', () => {
  it('without a host-supplied count, new note-only requests are counted as unanswered questions', async () => {
    const r = rows(3).map((x, i) => ({ ...x, note: i === 0 ? 'Fictional: do you teach adults?' : null }));
    await render(<VisitorRequestsCard client={inbox(r)} v4plus />);
    expect(text()).toContain('3 new requests · 1 unanswered question');
  });
  it('a host-supplied count wins over the derived one', async () => {
    await render(<VisitorRequestsCard client={inbox(rows(3))} v4plus unansweredQuestions={5} />);
    expect(text()).toContain('3 new requests · 5 unanswered questions');
  });
});
