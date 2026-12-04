// @vitest-environment happy-dom
// Browserless interaction test for G3 (MK-01..06, 08): offer, reply, complete; empty state; failure recovery; double tap.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MakeupCard } from '../../src/classes/MakeupCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const members = [{ id: 'a', name: 'Fictional Ria', phone: '+910000000001' }, { id: 'b', name: 'Fictional Ben', phone: null }];
const recent = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const dateOf = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso));
function client(data: { sessions: any[]; attendance: any[]; offers: any[] }, rpc: (n: string, a: any) => any, failLoad = false) {
  const mk = (t: string) => { const c: any = { select: () => c, eq: () => c, in: () => c, gte: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve(failLoad ? { data: null, error: { message: 'x' } } : { data: t === 'class_sessions' ? data.sessions : t === 'attendance' ? data.attendance : data.offers, error: null }).then(f) }; return c; };
  return { from: (t: string) => mk(t), rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (c: any) => { await act(async () => { root.render(<MakeupCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" timezone="Asia/Kolkata" members={members} client={c} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('MakeupCard', () => {
  it('MK-08 empty state', async () => { await mount(client({ sessions: [], attendance: [], offers: [] }, () => ({ data: null, error: null }))); expect(text()).toContain('No missed classes to make up.'); });
  it('MK-01/02 a cancelled class lists both students; blank time is refused without a call; a valid offer calls once and keeps the offer in the app', async () => {
    const calls: [string, any][] = []; const s = [{ id: 's1', starts_at: recent(3), status: 'cancelled' }]; const d = dateOf(s[0].starts_at); const offers: any[] = [];
    await mount(client({ sessions: s, attendance: [], offers }, (n, a) => { calls.push([n, a]); if (n === 'offer_makeup') offers.push({ id: 'o1', student_id: 'a', original_session_id: 's1', reason: 'cancelled', proposed_time: 'Saturday 4 pm', status: 'offered' }); return { data: 'o1', error: null }; }));
    expect(text()).toContain('Fictional Ria'); expect(text()).toContain('Fictional Ben');
    await click(`Offer make-up to Fictional Ria for ${d}`); expect(text()).toContain('Enter a day and time'); expect(calls).toEqual([]);
    await type(`Make-up time for Fictional Ria on ${d}`, 'Saturday 4 pm'); await click(`Offer make-up to Fictional Ria for ${d}`);
    expect(calls).toEqual([['offer_makeup', { target_session: 's1', target_student: 'a', proposed_in: 'Saturday 4 pm' }]]);
    expect(el('Send make-up offer to Fictional Ria on WhatsApp')).toBeNull(); expect(el('Family said yes to make-up for Fictional Ria')).toBeTruthy(); expect(el(`Offer make-up to Fictional Ria for ${d}`)).toBeNull();
  });
  it('MK-04/05 reply buttons then Make-up done only after yes; the original class is not touched (no attendance call)', async () => {
    const calls: string[] = []; const offers = [{ id: 'o1', student_id: 'a', original_session_id: 's1', reason: 'excused', proposed_time: 'Sat', status: 'offered' }];
    await mount(client({ sessions: [], attendance: [], offers }, (n) => { calls.push(n); if (n === 'log_makeup_reply') offers[0] = { ...offers[0], status: 'accepted' }; return { data: 'x', error: null }; }));
    expect(el('Make-up done for Fictional Ria')).toBeNull(); await click('Family said yes to make-up for Fictional Ria'); expect(el('Make-up done for Fictional Ria')).toBeTruthy();
    await click('Make-up done for Fictional Ria'); expect(calls).toEqual(['log_makeup_reply', 'complete_makeup']); expect(calls.some(c => /attendance/.test(c))).toBe(false);
  });
  it('MK-06 a failed offer shows a readable message and keeps the typed time; double tap acts once', async () => {
    let n = 0; let release!: () => void; const gate = new Promise<void>(r => { release = r; }); let fail = true; const s = [{ id: 's1', starts_at: recent(2), status: 'cancelled' }]; const d = dateOf(s[0].starts_at);
    await mount(client({ sessions: s, attendance: [], offers: [] }, async () => { n++; if (fail) { await gate; return { data: null, error: { message: 'x' } }; } return { data: 'o', error: null }; }));
    await type(`Make-up time for Fictional Ria on ${d}`, 'Sat 4 pm'); const b = el(`Offer make-up to Fictional Ria for ${d}`)!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(n).toBe(1); expect(text()).toContain('Could not save the make-up offer'); expect((el(`Make-up time for Fictional Ria on ${d}`) as HTMLInputElement).value).toBe('Sat 4 pm');
    fail = false; await click(`Offer make-up to Fictional Ria for ${d}`); expect(n).toBe(2);
  });
  it('MK-06 list load failure is shown with Try again and changes nothing', async () => {
    await mount(client({ sessions: [], attendance: [], offers: [] }, () => ({ data: null, error: null }), true)); expect(text()).toContain('Make-up classes could not be loaded.'); expect(el('Try again')).toBeTruthy();
  });
});
