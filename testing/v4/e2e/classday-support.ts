// Shared browser helpers for the class-day journeys (S-17, S-18, S-19). Uses the existing fixture backend in e2e/support/backend.ts (a transport fixture; no real service).
// Adds: a roster of several fictional children, optional earlier "last noticed" notes, and an offline-aware fetch (context.setOffline makes navigator.onLine false).
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isExpectFailure } from './blocked';
import { backend, login } from '../../../e2e/support/backend';

export const BATCH = '00000000-0000-0000-0000-000000000031';
export const sid = (n: number) => `00000000-0000-0000-0000-0000000002${String(n).padStart(2, '0')}`;
export type Kid = { name: string; lastNoticed?: string };
export const KIDS: Kid[] = [{ name: 'Fictional Aarav' }, { name: 'Fictional Kiara' }, { name: 'Fictional Ria' }];

export async function openAttendance(page: Page, kids: Kid[] = KIDS) {
  await page.addInitScript(({ kids, batch }) => {
    const pad = (n: number) => `00000000-0000-0000-0000-0000000002${String(n).padStart(2, '0')}`;
    if (!sessionStorage.getItem('__fictional_roster')) {
      sessionStorage.setItem('__fictional_roster', JSON.stringify({
        students: kids.map((k, i) => ({ id: pad(i + 1), name: k.name, age_years: 7, archived_at: null })), contacts: [],
        batches: [{ id: batch, name: 'Fictional Clay Class', room: 'Room 1', monthly_fee_paise: 250000, archived_at: null }],
        enrolments: kids.map((k, i) => ({ id: `00000000-0000-0000-0000-0000000004${String(i + 1).padStart(2, '0')}`, student_id: pad(i + 1), batch_id: batch, starts_on: '2020-01-01', ends_on: null })),
      }));
    }
    if (!sessionStorage.getItem('__fictional_observations')) {
      const observations: unknown[] = [], recipients: Record<string, string[]> = {};
      kids.forEach((k, i) => { if (!k.lastNoticed) return; const id = `00000000-0000-0000-0000-0000000009${String(i + 1).padStart(2, '0')}`;
        observations.push({ id, academy_id: 'academy-test', batch_id: batch, session_id: null, note: 'Joined in today.', status: 'recorded', audience: 'student', revision: 1, author_id: '00000000-0000-0000-0000-000000000001', created_at: k.lastNoticed, updated_at: k.lastNoticed, recorded_at: k.lastNoticed });
        recipients[id] = [pad(i + 1)]; });
      sessionStorage.setItem('__fictional_observations', JSON.stringify({ observations, recipients, versions: {} }));
    }
  }, { kids, batch: BATCH });
  await backend(page, { academy: true, readyClass: true });
  // Offline-aware transport: when the browser is offline (context.setOffline(true)) a request fails like a lost connection, before it reaches the fixture.
  await page.addInitScript(() => { const orig = window.fetch.bind(window); window.fetch = (...a: Parameters<typeof fetch>) => navigator.onLine === false ? Promise.reject(new TypeError('Failed to fetch')) : orig(...a); });
  await login(page);
  await openClassFromSchedule(page);
}
export async function openClassFromSchedule(page: Page) {
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Attendance for Fictional Clay Class at 16:00', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Class attendance', exact: true })).toBeVisible();
}
export const saveButton = (page: Page) => page.getByRole('button', { name: 'Save attendance to class', exact: true });
export const mark = (page: Page, kid: string, status: 'present' | 'late' | 'absent' | 'excused') => page.getByRole('radio', { name: `${kid}: ${status}`, exact: true }).click();
export const fixtureState = (page: Page) => page.evaluate(() => { const f = window.__coachFixture; return { revision: f.classes[0].attendance_revision, marks: f.attendance[f.classes[0].id] ?? {}, saveCalls: f.calls.filter(c => c.endsWith('/rpc/save_class_attendance_checked')).length }; });

// Same contract as blockedTest in ./blocked.ts (red BY ASSERTION while the lane is open; a crash or an unexpected pass is red; strict or a passed gate = plain test),
// but written so Playwright accepts it: ./blocked.ts declares `async (fixtures, info)`, which Playwright refuses ("First argument must use the object destructuring pattern").
const gates = JSON.parse(readFileSync(join(__dirname, '..', 'gates.json'), 'utf8')) as { gates: Record<string, string> };
export function blockedPage(by: string, title: string, phase: string, body: (args: { page: Page }) => Promise<void>) {
  const name = `${title} [BLOCKED-BY ${by}]`;
  if (process.env.V4_STRICT === '1' || gates.gates[phase] === 'passed') return test(name, async ({ page }) => { await body({ page }); });
  return test(name, async ({ page }) => {
    try { await body({ page }); } catch (e) {
      if (isExpectFailure(e)) return;
      throw new Error(`${name}: failed for the WRONG reason (not an expect failure): ${(e as Error).message}`);
    }
    throw new Error(`${name}: now passes. Remove blockedPage(...) and set the REGISTER row to pass with evidence.`);
  });
}
