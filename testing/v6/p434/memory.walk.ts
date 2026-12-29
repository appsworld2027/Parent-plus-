// V6-ACT-213: the memory of an activity, opened from Home while the class runs.
import { expect, test, type Page } from '@playwright/test';
import { klass, line } from '../memoryRows';
import { twice } from '../bigText';
import { SESSIONS, calls } from '../w6-support';
import { watch } from '../record-support';
import { check, errors, inClass, say, settled, sheet, shot, button } from './kit';

/** Home with the first activity of the running lesson, which two earlier classes remember. */
async function home(page: Page) {
  const first = await page.context().newPage(); await inClass(first); const tick = first.getByRole('checkbox', { name: /^We did / }).first(); await expect(tick).toBeVisible(); const name = (await tick.getAttribute('aria-label'))!.slice(7);
  await tick.click(); await expect.poll(async () => (await calls(first)).filter(([n]) => n === 'set_activity_done').length).toBe(1); const key = ((await calls(first)).find(([n]) => n === 'set_activity_done')![1] as any).p_activity as string; await first.close();
  const past = (day: string, n: number, body: string) => klass({ ...SESSIONS[0], id: `past${n}`, starts_at: `2026-12-${day}T10:30:00Z`, ends_at: `2026-12-${day}T11:30:00Z` }, { notes: [line({ section: 'class', body: `${name} worked well`, worked: true, activity_key: key, activity_name: name }), line({ section: 'student', student: 'k0', student_name: 'Aarav', body, activity_key: key, activity_name: name }) /* the newest line is the one Home shows */] });
  await watch(page); await inClass(page, { rpcs: { class_memory: [past('18', 1, 'Unsure at first'), past('16', 2, 'Found it hard')] } }); await expect(page.getByText('Last time: Aarav, unsure at first', { exact: true })).toBeVisible(); return { name, key };
}
const line_ = (page: Page, name: string) => page.getByTestId('v6-today').getByText(name, { exact: true });
test('Home shows last time; a tap opens what is remembered; a moment recorded there knows class and activity; Back is Home', async ({ page }) => {
  const e = errors(page), { name, key } = await home(page); await line_(page, name).scrollIntoViewIfNeeded(); await shot(page, 'home-last-time'); await line_(page, name).click(); const at = page.getByTestId('v6-actm'); await expect(at).toBeVisible(); await expect(at.getByText('In 2 classes. Worked well 2 times.')).toBeVisible(); await expect(at.getByText('Unsure at first')).toBeVisible(); await expect(at.getByText('Found it hard')).toBeVisible(); await shot(page, 'actm-from-home');
  await button(page, 'Record a moment here').click(); await expect(sheet(page)).toBeVisible(); await settled(page); await button(page, /Write it instead/).click(); await expect(check(page).getByText(/^Beginners, Mon/)).toBeVisible(); await page.getByLabel('What happened?').fill('Better today'); await button(page, /^Save/).last().click(); await expect(page.getByText('Saved', { exact: true }).first()).toBeVisible(); const saved = (await calls(page)).filter(([n]) => n === 'save_capture'); expect(saved).toHaveLength(1); expect(JSON.stringify(saved[0][1])).toContain(key); expect((saved[0][1] as any).p_capture.session).toBe('s0210');
  await button(page, 'Done').click(); await expect(at).toBeVisible(); await button(page, 'Back').click(); await expect(page.getByTestId('v6-today')).toBeVisible(); expect(e).toEqual([]); say('ACT-213', 'from Home, with its moments, a new one, and Back', 'PASS');
});
test('a second tap opens it once; the browser’s Back is Home', async ({ page }) => { const { name } = await home(page); await line_(page, name).dblclick(); await expect(page.getByTestId('v6-actm')).toBeVisible(); await page.waitForTimeout(600); await page.goBack(); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-actm')).toHaveCount(0); say('ACT-213', 'second tap, Back', 'PASS'); });
test('without a connection it opens, or says so and comes back with Try again', async ({ page, context }) => {
  const { name } = await home(page); await context.setOffline(true); await page.evaluate(() => { (window as any).__data.rpcs.class_memory = { fail: 503 }; }); await line_(page, name).click(); const at = page.getByTestId('v6-actm'); await expect(at).toBeVisible(); await page.waitForTimeout(2500); await shot(page, 'actm-offline'); const words = await at.innerText(); say('ACT-213', 'offline: the page says', words.slice(0, 260)); expect(/In 2 classes|Try again/.test(words)).toBe(true); expect(words).not.toContain('No moments yet');
});
test('nothing remembered yet', async ({ page }) => { await inClass(page); const box = page.getByRole('checkbox', { name: /^We did / }).first(), name = (await box.getAttribute('aria-label'))!.slice(7); await line_(page, name).click(); await expect(page.getByText('No moments yet')).toBeVisible(); await shot(page, 'actm-empty'); say('ACT-213', 'nothing yet', 'PASS'); });
test('200 percent text', async ({ page }) => { const { name } = await home(page); await twice(page); await line_(page, name).click(); await expect(page.getByTestId('v6-actm')).toBeVisible(); await twice(page); await page.waitForTimeout(400); await shot(page, 'actm-200'); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391); await expect(button(page, 'Record a moment here')).toBeInViewport(); say('ACT-213', '200 percent', 'PASS'); });
