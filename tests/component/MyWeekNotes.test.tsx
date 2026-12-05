// @vitest-environment happy-dom
// P70: My week shows the venue warnings from lane L6 (providerWeekWarnings: hall rental ending) under the week, never instead of it. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MyWeekCard, rentalNotes } from '../../src/today/MyWeekCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const academy = { id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata', batches: { b1: 'Fictional Clay' }, error: false,
  sessions: [{ id: 's1', batch_id: 'b1', starts_at: '2099-01-05T05:00:00Z', ends_at: '2099-01-05T06:00:00Z', room: 'Room 1', status: 'scheduled' as const, attendance_revision: 0 }] };
const source = { load: async () => [academy] };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mount = async (notes?: any) => { await act(async () => { root.render(<MyWeekCard source={source} start="2099-01-05" notes={notes} />); }); await tick(); return host.textContent ?? ''; };

describe('My week venue warnings (BR-06, BR-07 via providerWeekWarnings)', () => {
  it('shows each warning line under the week and passes the loaded batch names to the source', async () => {
    const notes = vi.fn(async () => ({ ok: true, lines: ['Fictional Clay: The hall rental ends in 3 days. Confirm the venue or find a new one.'] }));
    const t = await mount(notes);
    expect(t).toContain('Fictional Clay · Fictional Academy'); expect(t).toContain('The hall rental ends in 3 days.');
    expect(notes).toHaveBeenCalledWith([academy]);
  });
  it('a failed warning source says so and still shows the week', async () => {
    const t = await mount(async () => ({ ok: false, reason: 'Warnings could not be loaded.' }));
    expect(t).toContain('Warnings could not be loaded.'); expect(t).toContain('Fictional Clay · Fictional Academy');
  });
  it('no warning source, or no lines, adds nothing', async () => {
    expect(await mount()).not.toContain('rental'); expect(await mount(async () => ({ ok: true, lines: [] }))).not.toContain('Warnings');
  });
  it('rentalNotes asks providerWeekWarnings for the academy batches and keeps only rental lines (clash and travel are already on each item)', async () => {
    const calls: string[] = [];
    const client = { from: (t: string) => ({ select: () => ({ eq: async () => { calls.push(t); return { data: [{ batch_id: 'b1', rent_ends_on: '2099-01-07' }], error: null }; } }) }) };
    const r = await rentalNotes(client as any, 'a1', '2099-01-05')([academy]);
    expect(calls).toEqual(['batch_venue_notes']);
    expect(r).toEqual({ ok: true, lines: ['Fictional Clay: The hall rental ends in 2 days. Confirm the venue or find a new one.'] });
    expect(await rentalNotes(null, 'a1', '2099-01-05')([academy])).toEqual({ ok: false, reason: 'Warnings could not be loaded.' });
  });
});
