// @vitest-environment happy-dom
// Browserless interaction test for G4 (VR-01, 05, 07): venue note save/clear/failure; history list and empty state.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { VenueNoteCard, RescheduleHistoryCard } from '../../src/classes/VenueCards';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const q = (data: any, failLoad = false) => { const c: any = { select: () => c, eq: () => c, order: () => c, limit: () => c, maybeSingle: () => c, then: (f: any) => Promise.resolve(failLoad ? { data: null, error: { message: 'x' } } : { data, error: null }).then(f) }; return c; };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('VenueNoteCard', () => {
  it('VR-01 loads the saved note, saves changes once on double tap, and shows a saved message', async () => {
    let n = 0; let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    const client: any = { from: () => q({ venue: 'Fictional Hall', rent_note: 'Paid monthly' }), rpc: async (name: string, a: any) => { n++; await gate; return { data: true, error: null }; } };
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b" client={client} />); }); await tick();
    expect((el('Venue') as HTMLInputElement).value).toBe('Fictional Hall'); expect((el('Rent or booking note') as HTMLInputElement).value).toBe('Paid monthly');
    await type('Venue', 'Fictional Hall 2'); const b = el('Save venue note')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(n).toBe(1); expect(text()).toContain('Venue note saved.');
  });
  it('VR-07 an over-long venue is refused with no call; a failed save keeps the text and shows a message', async () => {
    let n = 0; const client: any = { from: () => q(null), rpc: async () => { n++; return { data: null, error: { message: 'x' } }; } };
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b" client={client} />); }); await tick();
    await type('Venue', 'x'.repeat(201)); await click('Save venue note'); expect(text()).toContain('200'); expect(n).toBe(0);
    await type('Venue', 'Fictional Hall'); await click('Save venue note'); expect(n).toBe(1); expect(text()).toContain('Could not save the venue note'); expect((el('Venue') as HTMLInputElement).value).toBe('Fictional Hall');
  });
  it('VR-07 load failure shows Try again', async () => {
    const client: any = { from: () => q(null, true), rpc: async () => ({ data: null, error: null }) };
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b" client={client} />); }); await tick(); expect(text()).toContain('Venue note could not be loaded.'); expect(el('Try again')).toBeTruthy();
  });
});
describe('VenueNoteCard rental end (S-36 mount)', () => {
  it('S-36 the owner sees the rental end field under the venue note, prefilled with the saved date, and saving calls save_venue_rental_end once', async () => {
    const calls: [string, any][] = []; const client: any = { from: () => q({ venue: 'Fictional Hall', rent_note: '', rent_ends_on: '2035-03-10' }), rpc: async (name: string, a: any) => { calls.push([name, a]); return { data: true, error: null }; } };
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b" client={client} />); }); await tick();
    expect((el('Rental end date') as HTMLInputElement).value).toBe('2035-03-10');
    await type('Rental end date', '2035-04-01'); await click('Save rental end');
    expect(calls.filter(c => c[0] === 'save_venue_rental_end')).toHaveLength(1); expect(text()).toContain('Rental end saved.');
  });
  it('S-36 with no saved date the field is empty; a non-owner never sees the field', async () => {
    const client: any = { from: () => q(null), rpc: async () => ({ data: true, error: null }) };
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b" client={client} />); }); await tick();
    expect((el('Rental end date') as HTMLInputElement).value).toBe('');
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b2" owner={false} client={client} />); }); await tick();
    expect(el('Venue')).toBeTruthy(); expect(el('Rental end date')).toBeNull();
  });
});
// G6 F5 (P118): the rental warning and the field's "today" use the academy's own calendar day, not the UTC day (as MyWeekCard does).
// 1 Mar 2030 20:00 UTC is already 2 Mar 01:30 in Asia/Kolkata. A rental ending 16 Apr 2030 is 45 days out locally (warns) but 46 by UTC (no warning).
describe('VenueNoteCard uses the academy-local date (G6 F5)', () => {
  const NOW = new Date('2030-03-01T20:00:00Z');
  const tables = (tz: string | null) => ({ from: (t: string) => q(t === 'academies' ? (tz ? { timezone: tz } : null) : { venue: 'Fictional Hall', rent_note: '', rent_ends_on: '2030-04-16' }), rpc: async () => ({ data: true, error: null }) });
  it('F5 a rental ending 16 Apr 2030 is within 45 days on the Kolkata calendar day (2 Mar) but not on the UTC day (1 Mar)', async () => {
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b" now={NOW} client={tables('Asia/Kolkata') as any} />); }); await tick();
    expect(text()).toContain('Ends within 45 days');
  });
  it('F5 a timezone passed by the caller wins; a west-of-UTC academy stays on 1 Mar and does not warn', async () => {
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b" now={NOW} timezone="America/New_York" client={tables('Asia/Kolkata') as any} />); }); await tick();
    expect(text()).not.toContain('Ends within 45 days');
  });
  it('F5 an unreadable academy timezone falls back to the academy default (Asia/Kolkata), never to UTC', async () => {
    await act(async () => { root.render(<VenueNoteCard academy="a" batch="b" now={NOW} client={tables(null) as any} />); }); await tick();
    expect(text()).toContain('Ends within 45 days');
  });
});
describe('RescheduleHistoryCard', () => {
  it('VR-05 lists moves; empty state', async () => {
    await act(async () => { root.render(<RescheduleHistoryCard academy="a" batch="b" timezone="Asia/Kolkata" client={{ from: () => q([{ id: 'm1', old_starts_at: '2026-12-05T10:30:00Z', new_starts_at: '2026-12-06T10:30:00Z', created_at: '2026-12-01T00:00:00Z' }]) } as any} />); }); await tick();
    expect(text()).toContain('2026-12-05 16:00'); expect(text()).toContain('2026-12-06 16:00');
    await act(async () => { root.render(<RescheduleHistoryCard academy="a" batch="b2" timezone="Asia/Kolkata" client={{ from: () => q([]) } as any} />); }); await tick(); expect(text()).toContain('No rescheduled classes.');
  });
  it('VR-07 load failure shows a message and Try again', async () => {
    await act(async () => { root.render(<RescheduleHistoryCard academy="a" batch="b" timezone="Asia/Kolkata" client={{ from: () => q(null, true) } as any} />); }); await tick(); expect(text()).toContain('could not be loaded'); expect(el('Try again')).toBeTruthy();
  });
  it('a reply that is not a list shows the error and Try again instead of crashing the screen', async () => {
    await act(async () => { root.render(<RescheduleHistoryCard academy="a" batch="b" timezone="Asia/Kolkata" client={{ from: () => q({}) } as any} />); }); await tick();
    expect(text()).toContain('could not be loaded'); expect(el('Try again')).toBeTruthy();
  });
  it('VR-05 review fix: the history asks for at most 10 moves, newest first', async () => {
    let limit = 0; let order: any[] = []; const c: any = { select: () => c, eq: () => c, order: (...a: any[]) => { order = a; return c; }, limit: (n: number) => { limit = n; return c; }, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
    await act(async () => { root.render(<RescheduleHistoryCard academy="a" batch="b" timezone="Asia/Kolkata" client={{ from: () => c } as any} />); }); await tick(); expect(limit).toBe(10); expect(order).toEqual(['created_at', { ascending: false }]);
  });
});
