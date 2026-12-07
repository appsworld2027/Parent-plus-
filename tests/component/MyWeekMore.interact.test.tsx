// @vitest-environment happy-dom
// QA-PC-004 (PROVISIONAL, 7 Dec; v4 `myweek`): under My Week, a row with "Venues" and "I cannot teach today". Venues lists every active
// batch with its private venue note card; "I cannot teach today" is the existing UnwellCard. A Coach (staff) sees neither, as on Today.
// Child components are stubbed; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/classes/VenueCards', () => ({ VenueNoteCard: ({ batch, owner }: { batch: string; owner?: boolean }) => <div data-testid="venue-card" data-batch={batch} data-owner={String(owner)} /> }));
vi.mock('../../src/classes/UnwellCard', () => ({ UnwellCard: () => <div data-testid="unwell-card">I cannot teach today</div> }));
import { MyWeekMore } from '../../src/classes/MyWeekMore';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const button = (name: string) => [...host.querySelectorAll('[role="button"]')].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement | undefined;
const click = async (name: string) => { const n = button(name); if (!n) throw new Error(`missing ${name}`); await act(async () => { n.click(); }); await tick(); };
const academy = { id: 'a1', timezone: 'Asia/Kolkata' };
const batches = [{ id: 'b1', name: 'Fictional Clay', archived_at: null }, { id: 'b2', name: 'Fictional Old', archived_at: '2026-01-01T00:00:00Z' }, { id: 'b3', name: 'Fictional Dance', archived_at: null }];
async function mount(props: Partial<React.ComponentProps<typeof MyWeekMore>> = {}) {
  await act(async () => { root.render(<MyWeekMore academy={academy} today="2026-12-07" role="Owner" loadBatches={async () => batches} {...props} />); }); await tick();
}
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('QA-PC-004 My Week: Venues and I cannot teach today', () => {
  it('shows a Venues button and the I cannot teach today card for the owner', async () => {
    await mount();
    expect(button('Venues')).toBeTruthy();
    expect(host.querySelector('[data-testid="unwell-card"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="venue-card"]')).toBeNull();
  });
  it('Venues opens one private venue card per active batch, named, archived batches left out', async () => {
    await mount();
    await click('Venues');
    expect(button('Venues')?.getAttribute('aria-expanded')).toBe('true');
    const cards = [...host.querySelectorAll('[data-testid="venue-card"]')];
    expect(cards.map(c => c.getAttribute('data-batch'))).toEqual(['b1', 'b3']);
    expect(cards.every(c => c.getAttribute('data-owner') === 'true')).toBe(true);
    expect(host.textContent).toContain('Fictional Clay'); expect(host.textContent).toContain('Fictional Dance'); expect(host.textContent).not.toContain('Fictional Old');
    expect(host.textContent).toContain('Your private notes. Families never see them.');
    await click('Venues');
    expect(host.querySelector('[data-testid="venue-card"]')).toBeNull();
  });
  it('an Admin sees the cards without the owner-only rental field', async () => {
    await mount({ role: 'Admin' });
    await click('Venues');
    expect([...host.querySelectorAll('[data-testid="venue-card"]')].every(c => c.getAttribute('data-owner') === 'false')).toBe(true);
  });
  it('no active batch says so; a failed load says so and offers a retry', async () => {
    await mount({ loadBatches: async () => [] });
    await click('Venues');
    expect(host.textContent).toContain('Add a batch to keep venue notes.');
    let fail = true; const loadBatches = vi.fn(async () => { if (fail) throw new Error('x'); return batches; });
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount({ loadBatches });
    await click('Venues');
    expect(host.textContent).toContain('Venues could not be loaded. Nothing was changed.');
    fail = false; await click('Try again');
    expect(host.querySelectorAll('[data-testid="venue-card"]').length).toBe(2);
  });
  it('a Coach (staff) sees neither control, as on Today', async () => {
    await mount({ role: 'Coach' });
    expect(button('Venues')).toBeUndefined();
    expect(host.querySelector('[data-testid="unwell-card"]')).toBeNull();
  });
});
