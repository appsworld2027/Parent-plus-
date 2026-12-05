// S-20 Voice happy path: four children (Ria, Aarav, Kiara, Vihaan) and a group remark -> one note each, a group note, in-app only, each family's note only for that family. Browser leg.
// Oracle: 05-scenarios.md S-20; prototype `speak` P-1. The transcriber is stubbed (drafts as the splitter returns them for P-1); the review and approve screens are the real app.
import { expect, test } from '@playwright/test';
import { openSpeak } from './voiceStub';

const FILE = require('node:path').join(__dirname, '..', '..', '..', 'e2e', 'fixtures', 'voice-sample.wav');
const KID = (n: number) => `00000000-0000-0000-0000-0000000000d${n}`;

test('S-20 B1 speak, review five notes (four children and the class), approve: five in-app updates, one per child plus one for the class, nothing by WhatsApp', async ({ page }) => {
  await openSpeak(page, { scenario: 'p1' });
  await page.getByLabel('Upload a recording').setInputFiles(FILE);
  await expect(page.getByText('Review your voice note', { exact: true })).toBeVisible({ timeout: 15_000 });
  for (const n of ['Ria', 'Aarav', 'Kiara', 'Vihaan', 'Whole class note']) await expect(page.getByRole('textbox', { name: `Note for ${n}`, exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Note for Whole class note', exact: true })).toHaveValue('Everyone worked hard on pinch pots today.');
  await expect(page.getByText('Nothing is sent by WhatsApp', { exact: false })).toBeVisible();
  await page.getByRole('textbox', { name: 'Note for Aarav', exact: true }).fill('Aarav kept trying and finished his pot.');
  await page.getByRole('button', { name: 'Send to parents', exact: true }).click();
  await expect(page.getByText("Sent to each child's parent in the app.", { exact: true })).toBeVisible();
  const s = await page.evaluate(() => ({ v: window.__v4voice, o: (window as any).__coachFixture.observations, r: (window as any).__coachFixture.observationRecipients, calls: (window as any).__coachFixture.calls.map(String) }));
  expect(s.v.queued).toHaveLength(5); expect(s.v.finished).toHaveLength(1); expect(s.v.finished[0].approved).toHaveLength(5); expect(s.v.finished[0].skipped).toEqual([]);
  const sizes = s.v.queued.map(q => q.students.length).sort(); expect(sizes).toEqual([1, 1, 1, 1, 4]);
  const notes = Object.fromEntries(s.o.map((o: { id: string; note: string }) => [o.id, o.note]));
  const aarav = s.v.queued.find(q => q.students.length === 1 && q.students[0] === KID(2))!; expect(notes[aarav.observation]).toBe('Aarav kept trying and finished his pot.');   // the edit is what is sent
  for (const q of s.v.queued.filter(q => q.students.length === 1)) { const other = ['Ria', 'Aarav', 'Kiara', 'Vihaan'].filter(n => !notes[q.observation].includes(n)); expect(other, 'a child note names exactly one child').toHaveLength(3); }
  expect(s.calls.join(' ')).not.toMatch(/whatsapp|wa\.me/i); await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
});

test('S-20 B2 N2 a double tap on Send publishes once', async ({ page }) => {
  await openSpeak(page, { scenario: 'p1' });
  await page.getByLabel('Upload a recording').setInputFiles(FILE);
  await expect(page.getByText('Review your voice note', { exact: true })).toBeVisible({ timeout: 15_000 });
  const send = page.getByRole('button', { name: 'Send to parents', exact: true });
  await send.dblclick();   // a real double tap: two clicks a few milliseconds apart
  await expect(page.getByText("Sent to each child's parent in the app.", { exact: true })).toBeVisible();
  const v = await page.evaluate(() => window.__v4voice); expect(v.queued).toHaveLength(5); expect(new Set(v.queued.map(q => q.observation)).size).toBe(5);
});
