// @vitest-environment happy-dom
// S-15 Repeating schedule: preview first, skip holidays and existing classes, a retry creates no duplicates, a changed rule needs a new preview.
// Independent oracle: docs/product/coach-plus-pm-pack/05-scenarios.md S-15 and the v4 prototype `repeat` view. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));
import { RepeatClassesCard } from '../../../../src/classes/RepeatClassesCard';
import { planRepeats, createRepeats } from '../../../../src/classes/repeat';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// Fixture: batch "Fictional Clay Saturday", weekly Saturday 17:00-18:00 Asia/Kolkata, 8 weeks from Sat 2026-12-05.
// Saturdays: 2026-12-05, 12-12, 12-19, 12-26, 2027-01-02, 01-09, 01-16, 01-23. One own holiday (12-26), one existing class (12-12 17:00 IST = 11:30Z).
const TZ = 'Asia/Kolkata';
const HOLIDAY = '2026-12-26';
const EXISTING = [{ batch_id: 'b1', starts_at: '2026-12-12T11:30:00.000Z' }];
const SIX = ['2026-12-05', '2026-12-19', '2027-01-02', '2027-01-09', '2027-01-16', '2027-01-23'];
const input = { batch: 'b1', startDate: '2026-12-05', startTime: '17:00', endTime: '18:00', room: 'Studio 1', weeks: 8 };
let n = 0; const ctx = (over: Partial<Parameters<typeof planRepeats>[1]> = {}) => ({ timezone: TZ, existing: [], newId: () => `id${++n}`, ...over });

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const mount = async (p: Partial<React.ComponentProps<typeof RepeatClassesCard>> = {}) => {
  await act(async () => { root.render(<RepeatClassesCard academy="a" timezone={TZ} batch="b1" batchName="Fictional Clay Saturday" room="Studio 1" loadExisting={async () => EXISTING} loadHolidays={async () => [HOLIDAY]} save={async () => {}} newId={() => `id${++n}`} {...p} />); });
  await tick(); await click('Repeat a class weekly');
};
// P97 (option C, v4 control): the rule "first Saturday 2026-12-05 for <weeks> weeks" is typed as the Saturday chip, Starting from 2026-12-05
// and Generate up to 2026-12-05 + 7 x (weeks - 1). Assertions below are unchanged.
const plus7 = (weeks: number) => new Date(Date.parse('2026-12-05T12:00:00Z') + 7 * (weeks - 1) * 86_400_000).toISOString().slice(0, 10);
async function fillRule(weeks = '8') { await click('Saturday'); await type('Starting from', '2026-12-05'); await type('Start time', '17:00'); await type('End time', '18:00'); await type('Generate up to', plus7(Number(weeks))); }
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('S-15 repeating schedule', () => {
  it('S-15 T1 preview lists 6 dates, skips the holiday and the existing class, and saves nothing', async () => {
    const save = vi.fn(async () => {}); await mount({ save }); await fillRule(); await click('Preview dates');
    expect(text()).toContain('6 classes will be created');
    for (const d of SIX) expect(text()).toContain(d);
    expect(text()).toContain(`Skipped: ${HOLIDAY} (holiday`);
    expect(text()).toContain('Skipped: 2026-12-12 (already scheduled)');
    expect(el('Create 6 classes')).toBeTruthy(); expect(save).not.toHaveBeenCalled();
  });
  it('S-15 T2 the pure plan has exactly the six dates, the two skip reasons, and 17:00-18:00 on each', () => {
    const r = planRepeats(input, ctx({ existing: EXISTING, holidayDates: [HOLIDAY] })); expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.items.map(i => i.date)).toEqual(['2026-12-05', '2026-12-19', '2027-01-02', '2027-01-09', '2027-01-16', '2027-01-23']);
    expect(r.skipped.map(s => [s.date, s.reason])).toEqual([['2026-12-12', 'already scheduled'], ['2026-12-26', 'holiday']]);
    expect(r.items.every(i => i.startTime === '17:00' && i.endTime === '18:00')).toBe(true);
  });
  it('S-15 T3 a lost save: all saves fail, then Preview + Create again produces each class exactly once (no duplicates)', async () => {
    const committed: string[] = []; let failing = true; let created: string[] = [];
    const save = async (_a: string, d: { startDate: string }) => { if (failing) throw new Error('Could not save a class.'); committed.push(d.startDate); };
    await mount({ save, loadExisting: async () => [...EXISTING, ...committed.map(d => ({ batch_id: 'b1', starts_at: `${d}T11:30:00.000Z` }))] });
    await fillRule('3'); await click('Preview dates'); await click('Create 2 classes');
    expect(text()).toContain('2 could not be saved'); expect(committed).toEqual([]);
    failing = false; await click('Preview dates'); await click('Create 2 classes'); created = [...committed];
    expect(created).toEqual(['2026-12-05', '2026-12-19']); expect(new Set(created).size).toBe(created.length);
  });
  it('S-15 T4 a partly saved run: previewing again offers only the missing dates, never a date already saved', async () => {
    const committed: string[] = []; let calls = 0;
    const save = async (_a: string, d: { startDate: string }) => { calls++; if (calls === 2) throw new Error('lost'); committed.push(d.startDate); };
    await mount({ save, loadHolidays: async () => [], loadExisting: async () => committed.map(d => ({ batch_id: 'b1', starts_at: `${d}T11:30:00.000Z` })) });
    await fillRule('4'); await click('Preview dates'); await click('Create 4 classes');
    expect(committed).toEqual(['2026-12-05', '2026-12-19', '2026-12-26']);
    await click('Preview dates');
    expect(text()).toContain('1 class will be created'); expect(text()).toContain('Skipped: 2026-12-05 (already scheduled)'); expect(text()).toContain('Skipped: 2026-12-19 (already scheduled)');
    await click('Create 1 class'); expect(committed).toEqual(['2026-12-05', '2026-12-19', '2026-12-26', '2026-12-12']);
    expect(new Set(committed).size).toBe(4);
  });
  it('S-15 T5 changing the rule after a preview hides the old list and Create until a new preview', async () => {
    const save = vi.fn(async () => {}); await mount({ save }); await fillRule(); await click('Preview dates'); expect(el('Create 6 classes')).toBeTruthy();
    await type('Generate up to', plus7(4)); expect(el('Create 6 classes')).toBeNull(); expect(text()).not.toContain('6 classes will be created'); expect(save).not.toHaveBeenCalled();
    await click('Preview dates'); expect(text()).toContain('2 classes will be created'); expect(el('Create 2 classes')).toBeTruthy();
  });
  it('S-15 T6 offline (the check for existing classes fails): nothing is created and the coach is told', async () => {
    const save = vi.fn(async () => {}); await mount({ save, loadExisting: async () => { throw new TypeError('Failed to fetch'); } }); await fillRule(); await click('Preview dates');
    expect(text()).toContain('Could not check existing classes. Nothing was created.'); expect(save).not.toHaveBeenCalled(); expect(el('Create 6 classes')).toBeNull();
  });
  it('S-15 T7 two quick taps on Create save each class once', async () => {
    const dates: string[] = []; let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    await mount({ loadHolidays: async () => [], loadExisting: async () => [], save: async (_a, d) => { dates.push(d.startDate); await gate; } });
    await fillRule('2'); await click('Preview dates'); const b = el('Create 2 classes')!; await act(async () => { b.click(); b.click(); }); await tick(); release(); await tick();
    expect(dates).toEqual(['2026-12-05', '2026-12-12']);
  });
  it('S-15 T8 occurrence count: 0 and 53 are refused with nothing planned; 1 is accepted', () => {
    for (const w of [0, 53, -1, 2.5]) { const r = planRepeats({ ...input, weeks: w }, ctx()); expect(r.ok, `weeks=${w}`).toBe(false); }
    const one = planRepeats({ ...input, weeks: 1 }, ctx()); expect(one.ok && one.items.length).toBe(1);
  });
  it('S-15 T9 month-end start: a weekly rule from 2027-01-31 gives 01-31, 02-07, 02-14, 02-21, 02-28 with no invented 02-31', () => {
    const r = planRepeats({ ...input, startDate: '2027-01-31', weeks: 5 }, ctx()); expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.items.map(i => i.date)).toEqual(['2027-01-31', '2027-02-07', '2027-02-14', '2027-02-21', '2027-02-28']);
  });
  it('S-15 T10 two rules for the same batch overlapping in time: the second preview skips the dates the first created', async () => {
    const first = planRepeats(input, ctx()); if (!first.ok) throw new Error('plan');
    const saved: { batch_id: string; starts_at: string }[] = []; await createRepeats('a', first.items.slice(0, 4), TZ, async (_a, d) => { saved.push({ batch_id: 'b1', starts_at: `${d.startDate}T11:30:00.000Z` }); });
    const second = planRepeats({ ...input, weeks: 6 }, ctx({ existing: saved })); expect(second.ok).toBe(true); if (!second.ok) return;
    expect(second.items.map(i => i.date)).toEqual(['2027-01-02', '2027-01-09']);
    expect(second.skipped.filter(s => s.reason === 'already scheduled').map(s => s.date)).toEqual(['2026-12-05', '2026-12-12', '2026-12-19', '2026-12-26']);
  });
});
