// @vitest-environment happy-dom
// A8: the WhatsApp texts about a trial go to a family that has not joined yet, so they never carry a class name that names a child of the academy.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const opened: string[] = [];
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const row = (id: string, status: string, more: object = {}) => ({ id, batch_id: 'b', child_name: `Tara ${id}`, guardian_phone: '9876543210', note: null, status, decision_note: null, created_at: '2026-12-20T00:00:00Z', ...more });
const ROWS = [row('one', 'proposed', { proposed_time: 'Saturday 4 pm' }), row('two', 'waitlisted', { seat_offered_at: '2026-12-21T00:00:00Z' }), row('three', 'accepted', { proposed_time: 'Sunday 4 pm' }), row('four', 'enrolled')];
type Students = { name: string; archived_at: string | null }[] | 'refused' | 'waiting';
const client = (students: (academy: string) => Students): any => ({
  rpc: async () => ({ data: null, error: null }),
  from: (table: string) => {
    let wanted: string[] = [], academy = '';
    const c: any = { select: () => c, eq: (k: string, v: string) => { if (k === 'academy_id') academy = v; return c; }, in: (_: string, v: string[]) => { wanted = v; return c; }, order: () => c, limit: () => c,
      then: (f: any) => {
        if (table !== 'students') return Promise.resolve({ data: ROWS.filter(r => wanted.includes(r.status)), error: null }).then(f);
        const s = students(academy); if (s === 'waiting') return new Promise(() => {});
        return Promise.resolve(s === 'refused' ? { data: null, error: { message: 'no' } } : { data: s, error: null }).then(f);
      } };
    return c;
  },
});
const MIRA = [{ name: 'Mira Rao', archived_at: null }, { name: 'Kabir Shah', archived_at: '2026-11-01T00:00:00Z' }];
const show = async (batchName: string, c: any, academy = 'a') => { await act(async () => { root.render(<TrialRequestsCard academy={academy} academyName="Fictional Studio" batch="b" batchName={batchName} client={c} />); }); await tick(); };
const BUTTONS = ['Send proposed time to Tara one on WhatsApp', 'Send seat offer message to Tara two on WhatsApp', "Tell Tara two's family their waitlist place", 'Reply to Tara three on WhatsApp', 'Send welcome to Tara four on WhatsApp'];
/** Presses every WhatsApp button and gives back every text that was opened. */
const texts = async () => {
  for (const b of BUTTONS) { const e = host.querySelector(`[aria-label="${b}"]`) as HTMLElement; expect(e, b).toBeTruthy(); await act(async () => { e.click(); }); }
  expect(opened).toHaveLength(BUTTONS.length);
  for (const part of ['We can offer', 'a place has opened', 'on the waitlist', 'glad to welcome', 'is now enrolled']) expect(opened.some(t => t.includes(part)), part).toBe(true);
  return opened.slice();
};
beforeEach(() => { opened.length = 0; vi.stubGlobal('open', (url: string) => { opened.push(decodeURIComponent(String(url))); return null; }); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.unstubAllGlobals(); });

describe('class names in the trial WhatsApp texts', () => {
  it('a class named after children is "our class" in every text', async () => {
    await show('Mira and Kabir', client(() => MIRA));
    const all = await texts();
    expect(all.every(t => t.includes('our class'))).toBe(true);
    expect(all.join(' ')).not.toMatch(/Mira|Kabir/);
  });
  it('a child who has left is still protected', async () => {
    await show('Kabir evenings', client(() => MIRA));
    expect((await texts()).join(' ')).not.toMatch(/Kabir/);
  });
  it('an ordinary class name stays', async () => {
    await show('Beginners', client(() => MIRA));
    expect((await texts()).every(t => t.includes('Beginners'))).toBe(true);
  });
  it.each([['refused', 'refused'], ['not here yet', 'waiting'], ['possibly cut short', Array.from({ length: 1000 }, (_, i) => ({ name: `Child${i}`, archived_at: null }))]] as [string, Students][])('the list of children is %s: no class name is sent', async (_, students) => {
    await show('Mira and Kabir', client(() => students));
    const all = await texts();
    expect(all.join(' ')).not.toMatch(/Mira|Kabir/);
  });
  it("another academy's list is never used for this one", async () => {
    const c = client(a => (a === 'a' ? [] : 'waiting'));
    await show('Beginners', c); await show('Mira and Kabir', c, 'z');
    expect((await texts()).join(' ')).not.toMatch(/Mira|Kabir/);
  });
});
