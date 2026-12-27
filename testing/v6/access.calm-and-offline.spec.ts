// Accessibility, the rest of part 1 (P280): the timer is calm with reduced motion (QA-DEF-13365), setup and the invited steps say when the phone is offline (13367), a very long name fits (13368), and each fee button of one child says its class (13372). Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import * as ST from './studentsBackend';
import * as W6 from './w6-support';
import { SCREENS, layout, reached } from './w7/a11y-kit';

const timer = (page: Page) => page.getByTestId('v6-today').getByText(/^in \d+ h/).innerText();
test('with reduced motion the next-class timer shows no seconds and changes once a minute; without it V6’s seconds go on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await W6.openToday(page); // 09:41, the next class is at 16:00
  const at = (time: string) => page.clock.setFixedTime(new Date(`2026-12-21T${time}+05:30`)); expect(await timer(page)).toBe('in 6 h 19 m');
  await page.evaluate(() => { const w = window as any, el = [...document.querySelectorAll('[data-testid=v6-today] *')].find(e => e.childNodes.length === 1 && e.firstChild!.nodeType === 3 && /^in \d+ h/.test(e.textContent!))!; w.__changes = 0; new MutationObserver(() => { w.__changes++; }).observe(el, { characterData: true, childList: true, subtree: true }); });
  await at('09:41:20'); await page.waitForTimeout(2300); await at('09:41:50'); await page.waitForTimeout(1200); expect(await page.evaluate(() => (window as any).__changes)).toBe(0); expect(await timer(page)).toBe('in 6 h 19 m');
  await at('09:42:01'); await expect.poll(() => timer(page)).toBe('in 6 h 18 m'); await at('15:59:30'); await expect.poll(() => timer(page)).toBe('in 0 h 01 m');
  await at('09:42:01'); await page.emulateMedia({ reducedMotion: 'no-preference' }); await expect.poll(() => timer(page)).toBe('in 6 h 17 m 59 s'); await at('09:42:03'); await expect.poll(() => timer(page)).toBe('in 6 h 17 m 57 s');
});
const LINE = '📡 You’re offline. Connect to the internet to go on.';
for (const n of [3, 4, 10, 12, 13, 14]) { const [, id, open] = SCREENS.find(s => s[0] === n)!; test(`offline is said on screen ${n} ${id}, once, and gone again after; typed words stay`, async ({ page, context }) => {
  test.setTimeout(60_000); await open(page, {}); await reached(page, id); const line = page.getByTestId('v6-offline'), name = page.getByLabel('Name', { exact: true }), typed = n === 3 || n === 13; await expect(line).toHaveCount(0); if (typed) await name.fill('Fictional Ananya');
  const title = page.getByRole('heading', { level: 1 }), was = await title.boundingBox(); await context.setOffline(true); await expect(line).toHaveText(LINE); expect((await layout(page)).filter(l => !/^FIELD-CUT/.test(l))).toEqual([]); expect(await title.boundingBox()).toEqual(was);
  await context.setOffline(false); await expect(line).toHaveCount(0); if (typed) await expect(name).toHaveValue('Fictional Ananya');
}); }
// The pages before the app: Create account, Sign in and a forgotten password (QA-DEF-13367). The line stands under the page's name, so nothing above it moves.
for (const [name, id, steps] of [['Create account', 'v6-account', ['Get started']], ['Sign in', 'v6-account', ['I already have an account']], ['Forgot password', 'v6-recover', ['I already have an account', 'Forgot password?']]] as const) test(`offline is said on ${name}, once, and gone again after; the typed address stays`, async ({ page, context }) => {
  await backend(page, {}); await page.goto('/'); for (const s of steps) await page.getByRole('button', { name: s, exact: true }).click(); await expect(page.getByTestId(id)).toBeVisible();
  const line = page.getByTestId('v6-offline'), email = page.getByRole('textbox').first(), title = page.getByRole('heading', { level: 1 }), was = await title.boundingBox(); await expect(line).toHaveCount(0); await email.fill('coach@example.test');
  for (const width of [320, 390]) { await page.setViewportSize({ width, height: 812 }); await context.setOffline(true); await expect(line).toHaveText(LINE); expect((await layout(page)).filter(l => !/^FIELD-CUT/.test(l)), String(width)).toEqual([]); await context.setOffline(false); await expect(line).toHaveCount(0); }
  await context.setOffline(true); await expect(line).toBeVisible(); expect(await title.boundingBox()).toEqual(was); await expect(email).toHaveValue('coach@example.test');
});
const children = (names: string[]) => { const kids = names.map((name, i) => ({ id: ST.KID(i), name, age_years: null, archived_at: null, proficiency_level: 'unassessed' }));
  return ST.people(ST.SUBJECTS[0], { students: kids, enrolments: kids.map((k, i) => ({ id: ST.uuid(200 + i), student_id: k.id, batch_id: ST.BATCH, starts_on: '2026-01-01', ends_on: null })) }); };
for (const width of [320, 390]) for (const size of ['M', 'L'] as const) test(`a very long name, also one long word, stays inside Feedback and Students at ${width}, ${size} text`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await ST.signIn(page, ST.SUBJECTS[0], { size, data: children(['Venkatanarasimharajuvaripeta Lakshmi Satyanarayana 235', 'Venkatanarasimharajuvaripetasatyanarayanaswamylakshmi']) });
  for (const tab of ['Students', 'Feedback'] as const) { await ST.tab(page, tab); expect((await layout(page)).filter(l => /Venkata|SIDEWAYS/.test(l)), tab).toEqual([]); }
});
test('one child in two classes: each Confirm paid says its class', async ({ page }) => {
  await W6.openToday(page, undefined, { tables: { students: [{ id: 'k0', name: 'Aarav', archived_at: null }], enrolments: ['b1', 'b2'].map((batch_id, i) => ({ id: `e${i}`, batch_id, student_id: 'k0', starts_on: '2026-01-01', ends_on: null })), fee_invoice_balances: [], enrolment_pauses: [] } });
  await W6.openMenu(page); await W6.button(page, /Fees/).click(); for (const c of ['Beginners', 'Intermediate']) await expect(W6.button(page, `Confirm paid, Aarav, ₹2,000, ${c}`)).toHaveCount(1);
});
