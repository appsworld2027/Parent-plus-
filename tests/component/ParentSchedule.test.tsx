// @vitest-environment happy-dom
// The parent inbox's Schedule tab: this child's classes of the next seven days (QA-DEF-13742). It said "No classes scheduled yet" to everyone.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const load = vi.hoisted(() => vi.fn());
vi.mock('../../src/parent/attendanceService', () => ({ loadAttendancePage: load }));
import { ParentSchedule } from '../../src/parent/ParentSchedule';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const row = (id: string, day: string, time = '10:00', status = 'scheduled') => ({ session_id: id, workspace_id: 'w', workspace_name: 'Fictional Arts', batch_name: 'Clay', starts_at: `${day}T${time}:00Z`, ends_at: `${day}T${time.replace(/^\d\d/, h => String(+h + 1).padStart(2, '0'))}:00Z`, session_status: status, attendance_status: null });
const show = async (child = 'k1', timezone = 'Asia/Kolkata') => { await act(async () => { root.render(<ParentSchedule key={child} owner="p1" child={child} childName="Tara" timezone={timezone} />); }); };
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T11:30:00Z') }); load.mockReset().mockResolvedValue([]); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.useRealTimers(); });
it('asks about this child only, a day more on both sides because the academy may live on another date, and shows what is still to come, in order; a cancelled class says so', async () => {
  load.mockImplementation(async (_o: string, _c: string, day: string) => (day === '2026-12-24' ? [row('over', day, '09:00'), row('today', day, '12:00')] : day === '2026-12-26' ? [row('off', day, '10:00', 'cancelled')] : []));
  await show(); expect(load.mock.calls.map(c => c.slice(0, 3))).toEqual(['23', '24', '25', '26', '27', '28', '29', '30', '31'].map(d => ['p1', 'k1', `2026-12-${d}`]));
  const text = host.textContent!; expect(text.match(/Clay/g)).toHaveLength(2); expect(text).toContain('17:30'); expect(text).not.toContain('14:30'); expect(text.indexOf('24')).toBeLessThan(text.indexOf('26')); expect(text).toMatch(/Cancelled/); expect(text).toContain('Class times are in India time.'); /* a family abroad (QA-DEF-14019) */ expect(text).not.toMatch(/present|absent/i);
});
it.each([['Asia/Singapore', '2026-12-24T17:00:00Z', '2026-12-24', '2026-12-24T17:30:00Z', 'after midnight in the family’s home, tonight in India'], ['America/New_York', '2026-12-24T23:00:00Z', '2026-12-25', '2026-12-25T03:30:00Z', 'evening in the family’s home, tomorrow in India']])('a family in %s sees the next class (QA-DEF-13754): %s', async (timezone, now, academyDay, starts) => {
  vi.setSystemTime(new Date(now)); const ends = new Date(Date.parse(starts) + 3_600_000).toISOString(); load.mockImplementation(async (_o: string, _c: string, day: string) => (day === academyDay ? [{ ...row('next', '2026-12-25'), starts_at: starts, ends_at: ends }] : [])); await show('k1', timezone); expect(host.textContent).toContain('Clay');
});
it('no more than seven days of the family’s own calendar are shown', async () => {
  load.mockImplementation(async (_o: string, _c: string, day: string) => (day === '2026-12-30' ? [{ ...row('last', day), batch_name: 'Seventh' }] : day === '2026-12-31' ? [{ ...row('beyond', day), batch_name: 'Eighth' }] : [])); await show(); expect(host.textContent).toContain('Seventh'); expect(host.textContent).not.toContain('Eighth');
});
it('the zone that is named is the one the times are in', async () => { load.mockImplementation(async (_o: string, _c: string, day: string) => (day === '2026-12-25' ? [row('x', day)] : [])); await show('k1', 'America/New_York'); expect(host.textContent).toContain('Class times are in New York time.'); expect(host.textContent).toContain('05:00'); });
it('no class in these days is said for these days only', async () => { await show(); expect(host.textContent).toContain('No classes for Tara in the next 7 days.'); });
it('one day that cannot be read: nothing is called empty, and it can be tried again', async () => {
  load.mockImplementation(async (_o: string, _c: string, day: string) => { if (day === '2026-12-27') throw new Error('down'); return []; }); await show();
  expect(host.textContent).toContain('Class times could not be loaded.'); expect(host.textContent).not.toContain('No classes'); load.mockResolvedValue([row('a', '2026-12-25')]);
  await act(async () => { (Array.from(host.querySelectorAll('[role=button],button')).find(b => b.textContent === 'Try again') as HTMLElement).click(); }); expect(host.textContent).toContain('Clay');
});
it('an answer for another child that comes late is not shown', async () => {
  let late: (r: unknown[]) => void = () => undefined; load.mockImplementation((_o: string, c: string) => (c === 'k1' ? new Promise(r => { late = r; }) : Promise.resolve([]))); await show('k1'); await show('k2'); await act(async () => { late([row('x', '2026-12-25')]); }); expect(host.textContent).not.toContain('Clay');
});
it('left open: a class that is over goes by itself, and after midnight the new seventh day is read without a blank page (QA-DEF-13757)', async () => {
  vi.useRealTimers(); vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: new Date('2026-12-24T18:10:00Z') }); // 23:40 in India
  load.mockImplementation(async (_o: string, _c: string, day: string) => (day === '2026-12-24' ? [{ ...row('late', day), batch_name: 'Late class', starts_at: '2026-12-24T17:25:00Z', ends_at: '2026-12-24T18:25:00Z' }] : day === '2026-12-31' ? [{ ...row('seventh', day), batch_name: 'New seventh day' }] : [row(day, day)]));
  await show(); expect(host.textContent).toContain('Late class'); expect(host.textContent).not.toContain('New seventh day'); const asked = load.mock.calls.length;
  await act(async () => { vi.advanceTimersByTime(16 * 60_000); }); expect(host.textContent).not.toContain('Late class'); expect(load.mock.calls.length).toBe(asked);
  let free = () => {}; const wait = new Promise<void>(r => { free = r; }), answer = load.getMockImplementation()!; load.mockImplementation(async (...a: unknown[]) => { await wait; return answer(...a); });
  await act(async () => { vi.advanceTimersByTime(10 * 60_000); }); expect(load.mock.calls.length).toBe(asked + 9); expect(host.textContent).toContain('Clay'); // what is known stays while the new day is read
  await act(async () => { free(); }); await act(async () => {}); expect(host.textContent).toContain('New seventh day');
});
