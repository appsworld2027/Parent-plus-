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
const show = async (child = 'k1') => { await act(async () => { root.render(<ParentSchedule key={child} owner="p1" child={child} childName="Tara" timezone="Asia/Kolkata" />); }); };
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T11:30:00Z') }); load.mockReset().mockResolvedValue([]); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.useRealTimers(); });
it('asks for seven days of this child only, and shows what is still to come, in order; a cancelled class says so', async () => {
  load.mockImplementation(async (_o: string, _c: string, day: string) => (day === '2026-12-24' ? [row('over', day, '09:00'), row('today', day, '12:00')] : day === '2026-12-26' ? [row('off', day, '10:00', 'cancelled')] : []));
  await show(); expect(load.mock.calls.map(c => c.slice(0, 3))).toEqual(['24', '25', '26', '27', '28', '29', '30'].map(d => ['p1', 'k1', `2026-12-${d}`]));
  const text = host.textContent!; expect(text.match(/Clay/g)).toHaveLength(2); expect(text).toContain('17:30'); expect(text).not.toContain('14:30'); expect(text.indexOf('24')).toBeLessThan(text.indexOf('26')); expect(text).toMatch(/Cancelled/); expect(text).not.toMatch(/present|absent/i);
});
it('no class in these days is said for these days only', async () => { await show(); expect(host.textContent).toContain('No classes for Tara in the next 7 days.'); });
it('one day that cannot be read: nothing is called empty, and it can be tried again', async () => {
  load.mockImplementation(async (_o: string, _c: string, day: string) => { if (day === '2026-12-27') throw new Error('down'); return []; }); await show();
  expect(host.textContent).toContain('Class times could not be loaded.'); expect(host.textContent).not.toContain('No classes'); load.mockResolvedValue([row('a', '2026-12-25')]);
  await act(async () => { (Array.from(host.querySelectorAll('[role=button],button')).find(b => b.textContent === 'Try again') as HTMLElement).click(); }); expect(host.textContent).toContain('Clay');
});
it('an answer for another child that comes late is not shown', async () => {
  let late: (r: unknown[]) => void = () => undefined; load.mockImplementation((_o: string, c: string) => (c === 'k1' ? new Promise(r => { late = r; }) : Promise.resolve([]))); await show('k1'); await show('k2'); await act(async () => { late([row('x', '2026-12-25')]); }); expect(host.textContent).not.toContain('Clay');
});
