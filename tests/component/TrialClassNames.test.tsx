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
let extra: object[] = [];
const called: string[] = [];
type Students = { name: string; archived_at: string | null }[] | 'refused' | 'waiting';
const client = (students: (academy: string) => Students): any => ({
  rpc: async (name: string) => { called.push(name); return { data: null, error: null }; },
  from: (table: string) => {
    let wanted: string[] = [], academy = '';
    const c: any = { select: () => c, eq: (k: string, v: string) => { if (k === 'academy_id') academy = v; return c; }, in: (_: string, v: string[]) => { wanted = v; return c; }, order: () => c, limit: () => c,
      then: (f: any) => {
        if (table !== 'students') return Promise.resolve({ data: [...ROWS, ...extra as typeof ROWS].filter(r => wanted.includes(r.status)), error: null }).then(f);
        const s = students(academy); if (s === 'waiting') return new Promise(() => {});
        return Promise.resolve(s === 'refused' ? { data: null, error: { message: 'no' } } : { data: s, error: null }).then(f);
      } };
    return c;
  },
});
const MIRA = [{ name: 'Mira Rao', archived_at: null }, { name: 'Kabir Shah', archived_at: '2026-11-01T00:00:00Z' }];
const show = async (batchName: string, c: any, academy = 'a') => { await act(async () => { root.render(<TrialRequestsCard academy={academy} academyName="Fictional Studio" batch="b" batchName={batchName} client={c} />); }); await tick(); };
const BUTTONS = ['Send proposed time to Tara one on WhatsApp', 'Send seat offer message to Tara two on WhatsApp', "Tell Tara two's family their waitlist place", 'Reply to Tara three on WhatsApp', 'Send welcome to Tara four on WhatsApp'];
/** Presses every WhatsApp button and gives back every text that was opened. The first carries the coach's own words, which wait until the names are known. */
const texts = async (known = true) => {
  const buttons = known ? BUTTONS : BUTTONS.slice(1);
  for (const b of buttons) { const e = host.querySelector(`[aria-label="${b}"]`) as HTMLElement; expect(e, b).toBeTruthy(); await act(async () => { e.click(); }); }
  expect(opened).toHaveLength(buttons.length);
  for (const part of [...(known ? ['We can offer'] : []), 'a place has opened', 'on the waitlist', 'glad to welcome', 'is now enrolled']) expect(opened.some(t => t.includes(part)), part).toBe(true);
  return opened.slice();
};
beforeEach(() => { opened.length = 0; called.length = 0; extra = []; vi.stubGlobal('open', (url: string) => { opened.push(decodeURIComponent(String(url))); return null; }); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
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
    const all = await texts(false);
    expect(all.join(' ')).not.toMatch(/Mira|Kabir/);
  });
  it("another academy's list is never used for this one", async () => {
    const c = client(a => (a === 'a' ? [] : 'waiting'));
    await show('Beginners', c); await show('Mira and Kabir', c, 'z');
    expect((await texts(false)).join(' ')).not.toMatch(/Mira|Kabir/);
  });
});

const press = async (label: string) => { const e = host.querySelector(`[aria-label="${label}"]`) as HTMLElement; expect(e, label).toBeTruthy(); await act(async () => { e.click(); }); await tick(); };
const type = async (label: string, v: string) => { const e = host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const REFUSED = 'This message names another child. Take that name out.';
const TIME = 'Proposed day and time for Tara one', NOTE = 'Message to the family (optional)';
describe("the coach's own words in the trial WhatsApp texts", () => {
  it('a proposed time that names another child is not saved, and stays on screen to be changed', async () => {
    await show('Beginners', client(() => MIRA)); await type(TIME, 'Saturday, after Mira');
    await press('Propose a time for Tara one');
    expect(host.textContent).toContain(REFUSED); expect(called).not.toContain('propose_trial_time'); expect((host.querySelector(`[aria-label="${TIME}"]`) as HTMLInputElement).value).toBe('Saturday, after Mira');
    await type(TIME, 'Saturday 5 pm, bring Tara early'); await press('Propose a time for Tara one'); expect(called).toContain('propose_trial_time');
  });
  it('a note that names another child is not saved with a decision', async () => {
    await show('Beginners', client(() => MIRA)); await type(NOTE, 'Kabir has left, so there may be room');
    await press('Decline Tara one');
    expect(host.textContent).toContain(REFUSED); expect(called).not.toContain('decide_trial_request');
    await type(NOTE, 'Tara was lovely'); await press('Decline Tara one'); expect(called).toContain('decide_trial_request');
  });
  it('another family waiting for a trial is protected too', async () => {
    extra = [row('five', 'requested', { child_name: 'Zoya' })];
    await show('Beginners', client(() => MIRA)); await type(NOTE, 'Zoya comes first'); await press('Decline Tara one');
    expect(host.textContent).toContain(REFUSED); expect(called).not.toContain('decide_trial_request');
  });
  it('words saved earlier: a time that names a child opens nothing, a note is left out and the coach is told', async () => {
    extra = [row('six', 'proposed', { proposed_time: 'after Mira on Monday' }), row('seven', 'declined', { decision_note: 'Batch is full · Kabir took it' })];
    await show('Beginners', client(() => MIRA));
    await press('Send proposed time to Tara six on WhatsApp'); expect(opened).toEqual([]); expect(host.textContent).toContain(REFUSED);
    await press('Reply to Tara seven on WhatsApp'); expect(opened).toHaveLength(1); expect(opened[0]).toContain('We are not able to offer Tara seven'); expect(opened[0]).not.toMatch(/Kabir/);
    expect(host.textContent).toContain('Your saved note names another child, so it was left out.');
  });
  it('an ordinary saved note is sent', async () => {
    extra = [row('seven', 'declined', { decision_note: 'Batch is full · See you in June' })];
    await show('Beginners', client(() => MIRA)); await press('Reply to Tara seven on WhatsApp'); expect(opened[0]).toContain('See you in June');
  });
  it('typed words do not go out while the names cannot be checked; a text without them does', async () => {
    await show('Beginners', client(() => 'refused'));
    await press('Send proposed time to Tara one on WhatsApp'); expect(opened).toEqual([]); expect(host.textContent).toContain("The children's names could not be checked, so nothing was sent.");
    await press('Reply to Tara three on WhatsApp'); expect(opened).toHaveLength(1);
  });
  it('a long list of children is read to its end', async () => {
    const all = [...Array.from({ length: 1100 }, (_, i) => ({ name: `Child${i}`, archived_at: null })), { name: 'Mira Rao', archived_at: null }];
    const base = client(() => all.slice(0, 1000)), paged = { ...base, from: (t: string) => { const c = base.from(t); c.range = (a: number, b: number) => ({ then: (f: any) => Promise.resolve({ data: all.slice(a, b + 1), error: null }).then(f) }); return c; } };
    await show('Beginners', paged); expect((await texts()).every(t => t.includes('Beginners'))).toBe(true); opened.length = 0;
    await show('Mira mornings', paged); expect((await texts()).join(' ')).not.toMatch(/Mira/);
  });
});
