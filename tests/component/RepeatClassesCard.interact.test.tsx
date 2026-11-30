// @vitest-environment happy-dom
// Browserless interaction test for G2 (RC-01, 04, 06, 07, 08): preview first, create once, partial failure, empty state.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));
import { RepeatClassesCard } from '../../src/classes/RepeatClassesCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
let n = 0;
const mount = async (p: Partial<React.ComponentProps<typeof RepeatClassesCard>> = {}) => { await act(async () => { root.render(<RepeatClassesCard academy="a" timezone="Asia/Kolkata" batch="b1" batchName="Fictional Clay" room="Studio 1" loadExisting={async () => []} save={async () => {}} newId={() => `id${++n}`} {...p} />); }); await tick(); await click('Repeat a class weekly'); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('RepeatClassesCard', () => {
  it('RC-01/07 preview lists classes and creates nothing', async () => {
    const save = vi.fn(async () => {}); await mount({ save });
    await type('First class date', '2026-12-05'); await type('Start time', '16:00'); await type('End time', '17:00');
    await click('Preview repeating classes');
    expect(text()).toContain('8 classes will be created'); expect(text()).toContain('2026-12-05'); expect(save).not.toHaveBeenCalled(); expect(el('Create 8 classes')).toBeTruthy();
  });
  it('RC-04 invalid input shows a message and no Create button', async () => {
    await mount(); await type('First class date', '2026-12-05'); await type('Start time', '17:00'); await type('End time', '16:00');
    await click('Preview repeating classes'); expect(text()).toContain('Class end must be after its start.'); expect(el('Create 8 classes')).toBeNull();
    await type('End time', '18:00'); await type('Number of weeks', '13'); await click('Preview repeating classes'); expect(text()).toContain('between 1 and 12');
  });
  it('RC-07 two quick taps on Create save each class once', async () => {
    let calls = 0; let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    await mount({ save: async () => { calls++; await gate; } }); await type('First class date', '2026-12-05'); await type('Start time', '16:00'); await type('End time', '17:00'); await type('Number of weeks', '2');
    await click('Preview repeating classes'); const b = el('Create 2 classes')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(calls).toBe(2); expect(text()).toContain('2 classes created');
  });
  it('RC-06 partial failure says how many were created and failed', async () => {
    let i = 0; await mount({ save: async () => { i++; if (i === 2) throw new Error('Batch unavailable'); } }); await type('First class date', '2026-12-05'); await type('Start time', '16:00'); await type('End time', '17:00'); await type('Number of weeks', '3');
    await click('Preview repeating classes'); await click('Create 3 classes');
    expect(text()).toContain('2 classes created'); expect(text()).toContain('1 could not be saved'); expect(text()).toContain('Batch unavailable'); expect(text()).toContain('Preview again');
  });
  it('RC-06 a failure to check existing classes creates nothing and says so', async () => {
    const save = vi.fn(async () => {}); await mount({ save, loadExisting: async () => { throw new Error('offline'); } }); await type('First class date', '2026-12-05'); await type('Start time', '16:00'); await type('End time', '17:00');
    await click('Preview repeating classes'); expect(text()).toContain('Could not check existing classes. Nothing was created.'); expect(save).not.toHaveBeenCalled();
  });
  it('RC-03/08 skipped dates are listed; when all are skipped there is no Create button', async () => {
    await mount({ loadExisting: async () => [{ batch_id: 'b1', starts_at: '2026-12-05T10:30:00.000Z' }] }); await type('First class date', '2026-12-05'); await type('Start time', '16:00'); await type('End time', '17:00'); await type('Number of weeks', '1');
    await click('Preview repeating classes'); expect(text()).toContain('Skipped: 2026-12-05'); expect(text()).toContain('No classes to create'); expect(el('Create 0 classes')).toBeNull();
  });
  it('RC-07 review fix: editing an input after Preview hides the old list and Create until previewed again', async () => {
    const save = vi.fn(async () => {}); await mount({ save }); await type('First class date', '2026-12-05'); await type('Start time', '16:00'); await type('End time', '17:00'); await click('Preview repeating classes');
    expect(el('Create 8 classes')).toBeTruthy(); await type('Number of weeks', '3'); expect(el('Create 8 classes')).toBeNull(); expect(text()).not.toContain('8 classes will be created');
  });
  it('HD-04 an own holiday date inside the weeks is skipped and not created', async () => {
    const save = vi.fn(async () => {}); await mount({ save, loadHolidays: async () => ['2026-12-12'] });
    await type('First class date', '2026-12-05'); await click('Preview repeating classes');
    expect(text()).toContain('7 classes will be created'); expect(text()).toContain('Skipped: 2026-12-12'); expect(save).not.toHaveBeenCalled();
  });
  it('HD-05 when own holidays cannot be loaded the preview still works and says so', async () => {
    await mount({ loadHolidays: async () => { throw new Error('x'); } }); await type('First class date', '2026-12-05'); await click('Preview repeating classes');
    expect(text()).toContain('8 classes will be created'); expect(text()).toContain('Your own holidays could not be checked');
  });
});
