// G2 repeating classes planner and service (RC-01..08). Fictional data only.
import { describe, expect, it } from 'vitest';
import { planRepeats, createRepeats, type RepeatInput } from '../src/classes/repeat';
const input: RepeatInput = { batch: 'b1', startDate: '2026-12-05', startTime: '16:00', endTime: '17:00', room: 'Studio 1', weeks: 8 };
let n = 0; const ctx = (over: Partial<Parameters<typeof planRepeats>[1]> = {}) => ({ timezone: 'Asia/Kolkata', existing: [], newId: () => `id${++n}`, ...over });
describe('planRepeats', () => {
  it('RC-01 plans one class per week at the same wall time; default 8 weeks', () => {
    const r = planRepeats(input, ctx()); expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.items).toHaveLength(8); expect(r.items.map(i => i.date).slice(0, 3)).toEqual(['2026-12-05', '2026-12-12', '2026-12-19']);
    expect(r.items.every(i => i.draft.startTime === '16:00' && i.draft.endTime === '17:00' && i.draft.batch === 'b1' && i.draft.room === 'Studio 1' && i.draft.status === 'scheduled')).toBe(true);
    expect(new Set(r.items.map(i => i.draft.id)).size).toBe(8);
  });
  it('RC-02 skips national holidays with their name (Christmas 2026-12-25 is a Friday)', () => {
    const r = planRepeats({ ...input, startDate: '2026-12-04', weeks: 3 }, ctx()); if (!r.ok) throw new Error(r.reason);
    expect(r.items.map(i => i.date)).toEqual(['2026-12-04', '2026-12-11', '2026-12-18'].filter(Boolean));
    const r2 = planRepeats({ ...input, startDate: '2026-12-11', weeks: 3 }, ctx()); if (!r2.ok) throw new Error(r2.reason);
    expect(r2.items.map(i => i.date)).toEqual(['2026-12-11', '2026-12-18']); expect(r2.skipped).toEqual([{ date: '2026-12-25', reason: 'holiday', detail: 'Christmas Day' }]);
  });
  it('RC-02 extra holiday dates passed in are skipped too', () => {
    const r = planRepeats({ ...input, weeks: 3 }, ctx({ holidayDates: ['2026-12-12'] })); if (!r.ok) throw new Error(r.reason);
    expect(r.items.map(i => i.date)).toEqual(['2026-12-05', '2026-12-19']); expect(r.skipped[0]).toMatchObject({ date: '2026-12-12', reason: 'holiday' });
  });
  it('RC-03 an existing class for the same batch and start is skipped; another batch is not', () => {
    const existing = [{ batch_id: 'b1', starts_at: '2026-12-12T10:30:00.000Z' }, { batch_id: 'b2', starts_at: '2026-12-19T10:30:00.000Z' }];
    const r = planRepeats({ ...input, weeks: 3 }, ctx({ existing })); if (!r.ok) throw new Error(r.reason);
    expect(r.items.map(i => i.date)).toEqual(['2026-12-05', '2026-12-19']); expect(r.skipped).toEqual([{ date: '2026-12-12', reason: 'already scheduled', detail: 'A class is already scheduled then.' }]);
  });
  it('RC-04 invalid input is refused with a message and plans nothing', () => {
    const bad: Partial<RepeatInput>[] = [{ batch: '' }, { startDate: '2026-13-40' }, { startTime: '25:00' }, { endTime: '16:00' }, { endTime: '15:00' }, { weeks: 0 }, { weeks: 13 }, { weeks: 2.5 }, { room: 'x'.repeat(101) }];
    for (const b of bad) { const r = planRepeats({ ...input, ...b }, ctx()); expect(r.ok, JSON.stringify(b)).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); }
  });
  it('RC-04 boundaries: 1 and 12 weeks are accepted', () => {
    for (const w of [1, 12]) { const r = planRepeats({ ...input, startDate: '2026-12-06', weeks: w }, ctx()); expect(r.ok).toBe(true); }
  });
  it('RC-05 a time skipped by a clock change is skipped, not guessed (New York 2026-03-08 02:30 does not exist)', () => {
    const r = planRepeats({ ...input, startDate: '2026-03-01', startTime: '02:30', endTime: '03:30', weeks: 3 }, ctx({ timezone: 'America/New_York' })); if (!r.ok) throw new Error(r.reason);
    expect(r.items.map(i => i.date)).toEqual(['2026-03-01', '2026-03-15']); expect(r.skipped[0]).toMatchObject({ date: '2026-03-08', reason: 'clock change' });
  });
  it('RC-08 when every date is skipped the plan is ok with no items', () => {
    const r = planRepeats({ ...input, weeks: 1 }, ctx({ holidayDates: ['2026-12-05'] })); expect(r.ok && r.items.length === 0 && r.skipped.length === 1).toBe(true);
  });
});
describe('createRepeats', () => {
  const plan = () => { const r = planRepeats({ ...input, weeks: 4 }, ctx()); if (!r.ok) throw new Error('x'); return r.items; };
  it('RC-06 saves each class once with the academy timezone', async () => {
    const calls: string[] = []; const r = await createRepeats('a', plan(), 'Asia/Kolkata', async (_a, d, tz) => { calls.push(`${d.startDate}|${tz}`); });
    expect(r).toEqual({ created: 4, failed: 0, firstError: null }); expect(calls[0]).toBe('2026-12-05|Asia/Kolkata');
  });
  it('RC-06 partial failure reports counts and the first message; the others are still saved', async () => {
    let i = 0; const r = await createRepeats('a', plan(), 'Asia/Kolkata', async () => { i++; if (i === 2) throw new Error('Batch unavailable'); });
    expect(r).toEqual({ created: 3, failed: 1, firstError: 'Batch unavailable' });
  });
  it('RC-06 retry after partial failure creates only the missing classes (no duplicates)', () => {
    const first = plan(); const existing = first.slice(0, 2).map(i => ({ batch_id: 'b1', starts_at: new Date(Date.UTC(2026, 11, Number(i.date.slice(8)), 10, 30)).toISOString() }));
    const r = planRepeats({ ...input, weeks: 4 }, ctx({ existing })); if (!r.ok) throw new Error(r.reason);
    expect(r.items).toHaveLength(2); expect(r.skipped.filter(s => s.reason === 'already scheduled')).toHaveLength(2);
  });
  it('RC-06 non-Error rejections still give a readable message', async () => {
    const r = await createRepeats('a', plan().slice(0, 1), 'Asia/Kolkata', async () => { throw 'boom'; }); expect(r.failed).toBe(1); expect(r.firstError).toBeTruthy();
  });
});
