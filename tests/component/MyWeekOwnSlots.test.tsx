// @vitest-environment happy-dom
// S-16 (P70): My week loads the coach's private lessons (loadOwnSlots, P74 #261) for the 7 days shown and passes them to buildWeek, so a clash or a short
// gap between places shows the exact sentences. A failed source is named in "Could not load", never shown as a complete week. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MyWeekCard } from '../../src/today/MyWeekCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
// 16:00-17:00 India time class in Room 1.
const academy = { id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata', batches: { b1: 'Fictional Clay' }, error: false,
  sessions: [{ id: 's1', batch_id: 'b1', starts_at: '2099-01-05T10:30:00Z', ends_at: '2099-01-05T11:30:00Z', room: 'Room 1', status: 'scheduled' as const, attendance_revision: 0 }] };
const source = { load: async () => [academy] };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mount = async (ownSlots?: any) => { await act(async () => { root.render(<MyWeekCard source={source} start="2099-01-05" ownSlots={ownSlots} />); }); await tick(); return host.textContent ?? ''; };

describe('My week with private lessons (S-16)', () => {
  it('asks for the 7 days shown and shows the clash and short-gap sentences', async () => {
    const load = vi.fn(async () => ({ ok: true, slots: [
      { id: 'p1', date: '2099-01-05', start: '16:30', end: '17:30', place: 'Fictional Lake Park' },
      { id: 'p2', date: '2099-01-05', start: '15:00', end: '15:40', place: 'Fictional Hill School' }] }));
    const t = await mount(load);
    expect(load).toHaveBeenCalledWith('2099-01-05', '2099-01-11');
    expect(t).toMatch(/Clash: overlaps .+\./); expect(t).toMatch(/Only 20 minutes to reach the next place\./);
    expect(t).toContain('Fictional Lake Park'); expect(t).toContain('Added by you'); expect(t).not.toContain('Private lesson'); // QA-DEF-1911: v4 source label
  });
  it('a failed private-lesson source is named and the batch week still shows', async () => {
    const t = await mount(async () => ({ ok: false }));
    expect(t).toContain('Could not load: your private lessons.'); expect(t).toContain('Fictional Clay · Fictional Academy');
  });
  it('a throwing source fails closed the same way', async () => {
    expect(await mount(async () => { throw new Error('offline'); })).toContain('Could not load: your private lessons.');
  });
  it('without a private-lesson source nothing changes', async () => {
    const t = await mount(); expect(t).not.toContain('Could not load'); expect(t).not.toContain('Added by you');
  });
});
describe('My week with private lessons: empty week', () => {
  it('a week with no classes and a failed private-lesson source is never called empty', async () => {
    await act(async () => { root.render(<MyWeekCard source={{ load: async () => [{ ...academy, sessions: [] }] }} start="2099-01-05" ownSlots={async () => ({ ok: false })} />); }); await tick();
    expect(host.textContent).toContain('Could not load: your private lessons.'); expect(host.textContent).not.toContain('No classes this week.');
  });
});
describe('QA-DEF-2604 clash suffix', () => {
  it('a clash with my own slot in a single academy names the overlap but never says "another academy"', async () => {
    const t = await mount(async () => ({ ok: true, slots: [{ id: 'p1', date: '2099-01-05', start: '16:30', end: '17:00', place: 'Fictional home visit' }] }));
    expect(t).toMatch(/Clash: overlaps .+\./); expect(t).not.toContain('clashes with another academy');
  });
  it('a real overlap between two academies still says "clashes with another academy"', async () => {
    const other = { ...academy, id: 'a2', name: 'Fictional Other Academy', batches: { b2: 'Fictional Dance' }, sessions: [{ ...academy.sessions[0], id: 's2', batch_id: 'b2', room: 'Hall' }] };
    await act(async () => { root.render(<MyWeekCard source={{ load: async () => [academy, other] }} start="2099-01-05" />); }); await tick();
    expect(host.textContent).toContain('clashes with another academy');
  });
});
