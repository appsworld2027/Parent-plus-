// @vitest-environment happy-dom
// V6 rental-end field (S-36, BR-06) and the My Week warning provider (BR-06, BR-07). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { RentalEndField } from '../../src/provider/RentalEndField';
import { saveRentalEnd, checkRentalEnd } from '../../src/provider/rentalEnd';
import { rentalWarningLines, providerWeekWarnings } from '../../src/provider/weekWarningProvider';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { expect(el(l), l).toBeTruthy(); await act(async () => { el(l)!.click(); }); await tick(); };
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const TODAY = '2026-12-05';

describe('checkRentalEnd', () => {
  it('accepts a real date or blank (clear); refuses nonsense, impossible and out-of-range dates', () => {
    expect(checkRentalEnd('2027-01-19')).toEqual({ ok: true, value: '2027-01-19' }); expect(checkRentalEnd('  ')).toEqual({ ok: true, value: null });
    for (const bad of ['19/01/2027', '2027-02-30', '2027-13-01', '2019-12-31', '2100-01-02', 'soon']) expect(checkRentalEnd(bad).ok, bad).toBe(false);
  });
  it('saveRentalEnd sends the batch and date, and never leaks a raw database error', async () => {
    const calls: any[] = []; const ok = await saveRentalEnd({ rpc: async (n: string, a: any) => { calls.push([n, a]); return { data: true, error: null }; } } as any, 'b1', '2027-01-19');
    expect(ok).toEqual({ ok: true }); expect(calls).toEqual([['save_venue_rental_end', { target_batch: 'b1', ends_on_in: '2027-01-19' }]]);
    const bad = await saveRentalEnd({ rpc: async () => ({ data: null, error: { message: 'permission denied for table x' } }) } as any, 'b1', '2027-01-19');
    expect(bad.ok).toBe(false); expect(JSON.stringify(bad)).not.toContain('permission denied for table');
    expect((await saveRentalEnd(null, 'b1', '2027-01-19')).ok).toBe(false);
    expect((await saveRentalEnd({ rpc: async () => { throw new Error('net'); } } as any, 'b1', null)).ok).toBe(false);
  });
});
describe('RentalEndField', () => {
  const mount = async (initial: string | null, rpc: (n: string, a: any) => any) => { const calls: any[] = []; const client = { rpc: async (n: string, a: any) => { calls.push([n, a]); return rpc(n, a); } } as any;
    await act(async () => { root.render(<RentalEndField batch="b1" initial={initial} today={TODAY} client={client} />); }); await tick(); return calls; };
  it('warns at 45 days, not at 46; saves once on a double tap', async () => {
    const calls = await mount(null, () => ({ data: true, error: null }));
    await type('Rental end date', '2027-01-19'); await act(async () => { el('Save rental end')!.click(); el('Save rental end')!.click(); }); await tick();
    expect(calls).toHaveLength(1); expect(text()).toContain('Rental end saved.'); expect(text()).toContain('The hall rental ends in 45 days.');
    await type('Rental end date', '2027-01-20'); await click('Save rental end'); expect(text()).not.toContain('The hall rental ends in');
  });
  it('shows an ended rental from the saved value, and a bad date is refused before any call', async () => {
    const calls = await mount('2026-12-01', () => ({ data: true, error: null })); expect(text()).toContain('The hall rental ended 4 days ago.');
    await type('Rental end date', '31-12-2026'); await click('Save rental end'); expect(text()).toContain('Enter the date as YYYY-MM-DD'); expect(calls).toHaveLength(0);
  });
  it('a database refusal says so and keeps the field; Clear saves a blank', async () => {
    await mount('2027-01-01', (n) => ({ data: null, error: { message: 'Not available' } }));
    await click('Save rental end'); expect(text()).toContain('Could not save'); expect((el('Rental end date') as HTMLInputElement).value).toBe('2027-01-01');
  });
  it('clear sends a null date', async () => {
    const calls = await mount('2027-01-01', () => ({ data: true, error: null })); await click('Clear rental end');
    expect(calls[0]).toEqual(['save_venue_rental_end', { target_batch: 'b1', ends_on_in: null }]); expect(text()).toContain('Rental end cleared.');
  });
});
describe('week warning provider (registered into My Week by the shell registry)', () => {
  it('rentalWarningLines: only batches inside 45 days or past the end, one line each, soonest first, no child or fee text', () => {
    const lines = rentalWarningLines([{ batch: 'Chess', rent_ends_on: '2027-01-19' }, { batch: 'Art Basics', rent_ends_on: '2026-12-10' }, { batch: 'Yoga', rent_ends_on: '2027-01-20' }, { batch: 'Dance', rent_ends_on: null }], TODAY);
    expect(lines.map(l => l.batch)).toEqual(['Art Basics', 'Chess']); expect(lines[0]).toMatchObject({ kind: 'rental', level: 'soon' }); expect(lines[0].text).toContain('Art Basics'); expect(lines[0].text).toContain('5 days');
  });
  it('providerWeekWarnings loads rental rows only (clashes sit on each My Week item, G6 F4); a failed read is flagged, never shown as no warnings', async () => {
    const ok = await providerWeekWarnings({ from: () => ({ select: () => ({ eq: async () => ({ data: [{ batch_id: 'b1', rent_ends_on: '2026-12-10' }], error: null }) }) }) } as any,
      { academy: 'a1', today: TODAY, batches: { b1: 'Art Basics' }, events: [{ id: 'e1', academy: 'A', venue: 'Hall', startsAt: '2026-12-07T10:00:00Z', endsAt: '2026-12-07T11:00:00Z', kind: 'batch' }, { id: 'e2', academy: 'A', venue: 'Hall', startsAt: '2026-12-07T10:30:00Z', endsAt: '2026-12-07T11:30:00Z', kind: 'private' }] });
    expect(ok.ok).toBe(true); if (ok.ok) { expect(ok.lines.map(l => l.kind)).toEqual(['rental']); }
    const failed = await providerWeekWarnings({ from: () => ({ select: () => ({ eq: async () => ({ data: null, error: { message: 'x' } }) }) }) } as any, { academy: 'a1', today: TODAY, batches: {}, events: [] });
    expect(failed.ok).toBe(false);
  });
});
