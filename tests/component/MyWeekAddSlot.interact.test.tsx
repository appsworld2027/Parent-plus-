// @vitest-environment happy-dom
// S-16 B5-B8 (v4 `myweek`): a batch is named by its room in clash sentences, each warning is its own line, the privacy rule is stated,
// and "Add your own slot" adds a private lesson through addOwnSlot then reloads the week (or shows the reason). Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MyWeekCard, WeekView } from '../../src/today/MyWeekCard';
import { buildWeek } from '../../src/today/myWeek';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
// 17:00-18:00 India time class in "Fictional Arts studio".
const session = (room: string) => ({ id: 's1', batch_id: 'b1', starts_at: '2099-01-05T11:30:00Z', ends_at: '2099-01-05T12:30:00Z', room, status: 'scheduled' as const, attendance_revision: 0 });
const academy = (room = 'Fictional Arts studio') => ({ id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata', batches: { b1: 'Clay Saturday' }, error: false, sessions: [session(room)] });
const PRIVACY = 'Only you see this. From other academies it shows time and place only: no children or fees.';
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('S-16 B5 clash sentences name the room', () => {
  const own = [{ id: 'p1', date: '2099-01-05', start: '17:30', end: '18:00', place: 'Fictional home visit' }];
  it('a private lesson over a batch: both sides say "Clash: overlaps <place>." with the room, not "academy, room"', () => {
    const w = buildWeek([academy()], '2099-01-05', own), all = w.days.flatMap(d => d.items);
    expect(all.find(i => i.id === 's1')?.warning).toBe('Clash: overlaps Fictional home visit.');
    expect(all.find(i => i.id === 'p1')?.warning).toBe('Clash: overlaps Fictional Arts studio.');
  });
  it('a batch without a room is named by its academy', () => {
    const w = buildWeek([academy('')], '2099-01-05', own);
    expect(w.days.flatMap(d => d.items).find(i => i.id === 'p1')?.warning).toBe('Clash: overlaps Fictional Academy.');
  });
});

describe('S-16 B6-B8 WeekView', () => {
  it('FB18 D2: no privacy helper line under "My week" and shows each warning as its own line', async () => {
    const week = buildWeek([academy()], '2099-01-05', [{ id: 'p1', date: '2099-01-05', start: '18:20', end: '19:00', place: 'Fictional Sports ground' }]);
    await act(async () => { root.render(<WeekView week={week} onRetry={() => {}} />); });
    expect(text()).not.toContain(PRIVACY); // FB18 D2: the line is removed like the other helper lines
    const warnings = Array.from(host.querySelectorAll('[data-testid="week-warning"]')).map(x => x.textContent);
    expect(warnings).toEqual(['Only 20 minutes to reach the next place.']);
    for (const item of Array.from(host.querySelectorAll('[data-testid="week-item"]'))) expect(item.textContent).not.toMatch(/minutes to reach|Clash:/);
  });
});

describe('S-16 B5 Add your own slot', () => {
  const mount = async (addSlot?: any, load = vi.fn(async () => [academy()])) => { await act(async () => { root.render(<MyWeekCard source={{ load }} start="2099-01-05" addSlot={addSlot} />); }); await tick(); return load; };
  it('no form without an add function', async () => { await mount(); expect(text()).not.toContain('Add your own slot'); expect(el('Add to My Week')).toBeNull(); });
  it('the date defaults to the first day shown; a saved slot reloads the week', async () => {
    const addSlot = vi.fn(async () => ({ ok: true, slot: { id: 'p9', date: '2099-01-05', start: '17:30', end: '18:00', place: 'Fictional home visit' } }));
    const load = await mount(addSlot);
    expect(text()).toContain('Add your own slot'); expect((el('Date') as HTMLInputElement).value).toBe('2099-01-05');
    await type('Start', '17:30'); await type('End', '18:00'); await type('Where or what', 'Fictional home visit');
    await click('Add to My Week');
    expect(addSlot).toHaveBeenCalledWith({ date: '2099-01-05', start: '17:30', end: '18:00', place: 'Fictional home visit' });
    expect(load).toHaveBeenCalledTimes(2); expect(text()).toContain('Added to My Week.');
  });
  it('a refused slot shows the reason and does not reload', async () => {
    const addSlot = vi.fn(async () => ({ ok: false, reason: 'The end must be after the start.' }));
    const load = await mount(addSlot);
    await type('Start', '18:00'); await type('End', '17:00'); await type('Where or what', 'X'); await click('Add to My Week');
    expect(text()).toContain('The end must be after the start.'); expect(load).toHaveBeenCalledTimes(1);
  });
  it('a thrown add says nothing was saved', async () => {
    const addSlot = vi.fn(async () => { throw new Error('offline'); });
    await mount(addSlot); await type('Start', '17:30'); await type('End', '18:00'); await type('Where or what', 'X'); await click('Add to My Week');
    expect(text()).toContain('Could not add the slot. Nothing was saved.');
  });
});
