// G4 timed run: the whole one-minute class on the Schedule tab, from tapping the class to "Saved 2 private notes", must take under 60 seconds.
// The clock starts at the Schedule tap and covers opening the class, marking six children one by one (no "Mark all"), saving attendance, two notice taps and saving notes.
// Fixture backend (no real network latency), so this proves the number of steps and the absence of dead time, not real-network speed. SCREENS=1 also writes step times and screenshots.
import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { backend, login } from '../../../../e2e/support/backend';
import { mark, openClassFromSchedule, saveButton, BATCH, type Kid } from '../classday-support';
import { SCREEN_DIR, snap } from './screens';

const SIX: Kid[] = [{ name: 'Fictional Aarav', lastNoticed: '2026-11-10T09:00:00.000Z' }, { name: 'Fictional Dev', lastNoticed: '2026-10-01T09:00:00.000Z' }, { name: 'Fictional Esha', lastNoticed: '2026-11-20T09:00:00.000Z' }, { name: 'Fictional Farid', lastNoticed: '2026-10-15T09:00:00.000Z' }, { name: 'Fictional Kiara' }, { name: 'Fictional Ria', lastNoticed: '2026-11-01T09:00:00.000Z' }];
const MARKS: Record<string, 'present' | 'late' | 'absent' | 'excused'> = { 'Fictional Aarav': 'present', 'Fictional Dev': 'present', 'Fictional Esha': 'present', 'Fictional Farid': 'excused', 'Fictional Kiara': 'late', 'Fictional Ria': 'present' };

test('G4 timed: open class, mark 6 children one by one, save, 2 notice taps, save notes in under 60 seconds', async ({ page }) => {
  // Same setup as openAttendance, but stop before opening the class so the clock can start at the Schedule tap.
  await page.addInitScript(({ kids, batch }) => {
    const pad = (n: number) => `00000000-0000-0000-0000-0000000002${String(n).padStart(2, '0')}`;
    sessionStorage.setItem('__fictional_roster', JSON.stringify({ students: kids.map((k: { name: string }, i: number) => ({ id: pad(i + 1), name: k.name, age_years: 7, archived_at: null })), contacts: [], batches: [{ id: batch, name: 'Fictional Clay Class', room: 'Room 1', monthly_fee_paise: 250000, archived_at: null }], enrolments: kids.map((k: unknown, i: number) => ({ id: `00000000-0000-0000-0000-0000000004${String(i + 1).padStart(2, '0')}`, student_id: pad(i + 1), batch_id: batch, starts_on: '2020-01-01', ends_on: null })) }));
    const observations: unknown[] = [], recipients: Record<string, string[]> = {};
    kids.forEach((k: { name: string; lastNoticed?: string }, i: number) => { if (!k.lastNoticed) return; const id = `00000000-0000-0000-0000-0000000009${String(i + 1).padStart(2, '0')}`; observations.push({ id, academy_id: 'academy-test', batch_id: batch, session_id: null, note: 'Joined in today.', status: 'recorded', audience: 'student', revision: 1, author_id: '00000000-0000-0000-0000-000000000001', created_at: k.lastNoticed, updated_at: k.lastNoticed, recorded_at: k.lastNoticed, observed_on: k.lastNoticed.slice(0, 10) }); recipients[id] = [pad(i + 1)]; });
    sessionStorage.setItem('__fictional_observations', JSON.stringify({ observations, recipients, versions: {} }));
  }, { kids: SIX, batch: BATCH });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  const t0 = Date.now(), steps: Record<string, number> = {}; const lap = (n: string) => { steps[n] = (Date.now() - t0) / 1000; };
  await openClassFromSchedule(page); lap('class opened');
  for (const k of SIX) await mark(page, k.name, MARKS[k.name]); lap('6 children marked'); await snap(page, 'class-day-attendance-marked'); await snap(page, 'S-17-attendance-marked', saveButton(page));
  await saveButton(page).click(); await expect(page.getByTestId('class-close-kit')).toBeVisible(); lap('attendance saved'); await snap(page, 'class-day-close-kit'); await snap(page, 'S-18-one-minute-notice', page.getByTestId('notice-row').first());
  await expect(page.getByTestId('notice-row')).toHaveCount(3);
  await page.getByRole('button', { name: 'Fictional Kiara: Joined in' }).click(); await page.getByRole('button', { name: 'Fictional Ria: Focused well' }).click(); lap('2 notices tapped');
  await page.getByRole('button', { name: 'Save notes', exact: true }).click(); await expect(page.getByText(/Saved 2 private notes/)).toBeVisible(); lap('notes saved');
  const seconds = (Date.now() - t0) / 1000;
  if (process.env.SCREENS === '1') { mkdirSync(SCREEN_DIR, { recursive: true }); writeFileSync(`${SCREEN_DIR}/../one-minute-timing.json`, JSON.stringify({ seconds, limit: 60, steps, note: 'fixture backend, Chromium headless, no network latency' }, null, 1)); }
  expect(seconds, `timed run took ${seconds}s: ${JSON.stringify(steps)}`).toBeLessThan(60);
});
