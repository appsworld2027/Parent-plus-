// @vitest-environment happy-dom
// Browserless interaction test for G2 (RC-01, 04, 06, 07, 08): preview first, create once, partial failure, empty state.
// P97: the card now uses the v4 control (day chips, Start/End, Starting from, Generate up to, "Preview dates"); rule() types the old weekly rule into it.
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
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const plus = (d: string, k: number) => new Date(Date.parse(`${d}T12:00:00Z`) + k * 86_400_000).toISOString().slice(0, 10);
// The weekly rule of the old card typed into the v4 control: only the weekday of `from`, up to from + 7 x (weeks - 1).
async function rule(from: string, start = '16:00', end = '17:00', weeks = 8) {
  for (const d of DAY) if (el(d)?.getAttribute('aria-pressed') === 'true') await click(d);
  await click(DAY[new Date(`${from}T12:00:00Z`).getUTCDay()]);
  await type('Starting from', from); await type('Start time', start); await type('End time', end); await type('Generate up to', plus(from, 7 * (weeks - 1)));
}
const mount = async (p: Partial<React.ComponentProps<typeof RepeatClassesCard>> = {}) => { await act(async () => { root.render(<RepeatClassesCard academy="a" timezone="Asia/Kolkata" batch="b1" batchName="Fictional Clay" room="Studio 1" loadExisting={async () => []} save={async () => {}} newId={() => `id${++n}`} {...p} />); }); await tick(); await click('Repeat a class weekly'); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('RepeatClassesCard', () => {
  it('RC-01/07 preview lists classes and creates nothing', async () => {
    const save = vi.fn(async () => {}); await mount({ save });
    await rule('2026-12-05', '16:00', '17:00');
    await click('Preview dates');
    expect(text()).toContain('8 classes will be created'); expect(text()).toContain('2026-12-05'); expect(save).not.toHaveBeenCalled(); expect(el('Create 8 classes')).toBeTruthy();
  });
  it('RC-04 invalid input shows a message and no Create button', async () => {
    await mount(); await rule('2026-12-05', '17:00', '16:00');
    await click('Preview dates'); expect(text()).toContain('Class end must be after its start.'); expect(el('Create 8 classes')).toBeNull();
    await rule('2026-12-05', '17:00', '18:00', 13); await click('Preview dates'); expect(text()).toContain('within 12 weeks');
    await click('Saturday'); await click('Preview dates'); expect(text()).toContain('Pick at least one day.'); expect(el('Create 12 classes')).toBeNull();
  });
  it('RC-07 two quick taps on Create save each class once', async () => {
    let calls = 0; let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    await mount({ save: async () => { calls++; await gate; } }); await rule('2026-12-05', '16:00', '17:00', 2);
    await click('Preview dates'); const b = el('Create 2 classes')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(calls).toBe(2); expect(text()).toContain('2 classes created');
  });
  it('RC-06 partial failure says how many were created and failed', async () => {
    let i = 0; await mount({ save: async () => { i++; if (i === 2) throw new Error('Batch unavailable'); } }); await rule('2026-12-05', '16:00', '17:00', 3);
    await click('Preview dates'); await click('Create 3 classes');
    expect(text()).toContain('2 classes created'); expect(text()).toContain('1 could not be saved'); expect(text()).toContain('Batch unavailable'); expect(text()).toContain('Preview again');
  });
  it('RC-06 a failure to check existing classes creates nothing and says so', async () => {
    const save = vi.fn(async () => {}); await mount({ save, loadExisting: async () => { throw new Error('offline'); } }); await rule('2026-12-05', '16:00', '17:00');
    await click('Preview dates'); expect(text()).toContain('Could not check existing classes. Nothing was created.'); expect(save).not.toHaveBeenCalled();
  });
  it('RC-03/08 skipped dates are listed; when all are skipped there is no Create button', async () => {
    await mount({ loadExisting: async () => [{ batch_id: 'b1', starts_at: '2026-12-05T10:30:00.000Z' }] }); await rule('2026-12-05', '16:00', '17:00', 1);
    await click('Preview dates'); expect(text()).toContain('Skipped: 2026-12-05'); expect(text()).toContain('No classes to create'); expect(text()).toContain('Nothing new: they already exist or fall on holidays.'); expect(el('Create 0 classes')).toBeNull();
  });
  it('RC-07 review fix: editing an input after Preview hides the old list and Create until previewed again', async () => {
    const save = vi.fn(async () => {}); await mount({ save }); await rule('2026-12-05', '16:00', '17:00'); await click('Preview dates');
    expect(el('Create 8 classes')).toBeTruthy(); await type('Generate up to', '2026-12-19'); expect(el('Create 8 classes')).toBeNull(); expect(text()).not.toContain('8 classes will be created');
  });
  it('HD-04 an own holiday date inside the weeks is skipped and not created', async () => {
    const save = vi.fn(async () => {}); await mount({ save, loadHolidays: async () => ['2026-12-12'] });
    await rule('2026-12-05', '16:00', '17:00'); await click('Preview dates');
    expect(text()).toContain('7 classes will be created'); expect(text()).toContain('Skipped: 2026-12-12'); expect(save).not.toHaveBeenCalled();
  });
  it('P97 v4 control: chips show their pressed state, a chip change after Preview hides the old list, Starting from defaults to today', async () => {
    await mount(); expect(el('Preview dates')).toBeTruthy(); expect(el('Saturday')!.getAttribute('aria-pressed')).toBe('false');
    expect((el('Starting from') as HTMLInputElement).value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const l of ['Days', 'Start', 'End', 'Starting from', 'Generate up to']) expect(text()).toContain(l);
    await rule('2026-12-05'); expect(el('Saturday')!.getAttribute('aria-pressed')).toBe('true'); await click('Preview dates'); expect(el('Create 8 classes')).toBeTruthy();
    await click('Tuesday'); expect(el('Create 8 classes')).toBeNull(); expect(text()).not.toContain('8 classes will be created');
    await click('Preview dates'); expect(text()).toContain('15 classes will be created'); // 8 Saturdays + 7 Tuesdays (12-08 to 01-19)
  });
  it('HD-05 when own holidays cannot be loaded the preview still works and says so', async () => {
    await mount({ loadHolidays: async () => { throw new Error('x'); } }); await rule('2026-12-05', '16:00', '17:00'); await click('Preview dates');
    expect(text()).toContain('8 classes will be created'); expect(text()).toContain('Your own holidays could not be checked');
  });
});
