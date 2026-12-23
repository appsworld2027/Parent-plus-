// Every control answers in 44 by 44 at every text size, and nothing is cut or lies over something else at 320 and 430 wide or at Large text (P280: QA-DEF-13324 to 13327, 13368).
// The look at 390 and Medium is compared with V6 elsewhere: what is asked here is reached without moving a drawing there.
import { expect, test, type Page } from '@playwright/test';
import { reach } from './reach';
import * as ST from './studentsBackend';
import * as W6 from './w6-support';
import * as WK from './week-support';
import { layout } from './w7/a11y-kit';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, ...(typeof name === 'string' ? { exact: true } : {}) });
/** Controls of the screen that answer in less than 44. V6 draws rows of chips 36.5 apart, so a chip with a row above it and a row below it cannot have 44 without taking its neighbours' taps:
 *  that one has to answer in its whole share, half-way to the next row on both sides, with no dead gap. Every other chip reaches 44 to the free side. */
async function small(page: Page, root: string) {
  const out: string[] = [];
  for (const c of await page.locator(`${root} :is(button,[role=button],[role=radio],[role=checkbox])`).all()) {
    const at = await c.evaluate(e => { const r = e.getBoundingClientRect(), rows = [...e.parentElement!.children].filter(x => x !== e && x.matches('button,[role=button],[role=checkbox],[role=radio]')).map(x => x.getBoundingClientRect().top - r.top);
      const next = (s: number) => Math.min(...rows.map(d => d * s).filter(d => d > 1)); return { name: (e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 40), chip: getComputedStyle(e).borderRadius === '999px', up: next(-1), down: next(1) }; });
    const r = await reach(c), least = at.chip && at.up < 44 && at.down < 44 ? (at.up + at.down) / 2 - 0.5 : 44;
    if (r.w < 44 || r.h < least) out.push(`${at.name}: ${r.w} by ${r.h}, needs ${least}`);
  }
  return out;
}
const MANY = ['Aarav', 'Anvi', 'Diya', 'Ishaan', 'Kabir', 'Kiaan', 'Mira K', 'Mira S', 'Neil', 'Rohan', 'Sana', 'Tara', 'Ved', 'Zoya'];
const children = (names: string[]) => { const kids = names.map((name, i) => ({ id: ST.KID(i), name, age_years: null, archived_at: null, proficiency_level: 'unassessed' }));
  return ST.people(ST.SUBJECTS[0], { students: kids, enrolments: kids.map((k, i) => ({ id: ST.uuid(200 + i), student_id: k.id, batch_id: ST.BATCH, starts_on: '2026-01-01', ends_on: null })) }); };

for (const size of ['S', 'M', 'L'] as const) test(`${size} text: every chip on Feedback answers in 44 by 44, or in its whole row where V6 has a row on both sides`, async ({ page }) => {
  await ST.signIn(page, ST.SUBJECTS[0], { size, data: children(MANY) }); await ST.tab(page, 'Feedback'); expect(await small(page, '[data-testid=v6-feedback] [data-testid=v6-body]')).toEqual([]);
});
test('a tap on the lower edge of a chip chooses that chip, not the one under it', async ({ page }) => {
  await ST.signIn(page, ST.SUBJECTS[0], { data: children(MANY) }); await ST.tab(page, 'Feedback'); const chip = button(page, 'Aarav'); await chip.scrollIntoViewIfNeeded();
  const b = (await chip.boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + b.height - 1); await expect(chip).toHaveAttribute('aria-pressed', 'true');
});
for (const size of ['S', 'M', 'L'] as const) test(`${size} text: the shared small choices answer in 44 by 44`, async ({ page }) => {
  for (const part of ['segments', 'pills', 'paperTabs', 'palettes', 'later', 'classCard', 'buttons']) { await page.goto(`/?v6parts&only=${part}&size=${size}`); await expect(page.getByTestId(`part-${part}`)).toBeVisible(); expect.soft(await small(page, `[data-testid=part-${part}]`), part).toEqual([]); }
});
test('at 320 the logo keeps one line on the widest days', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 }); await ST.signIn(page); // Wednesday 23 December
  for (const tab of ['Students', 'Feedback'] as const) { await ST.tab(page, tab); const bar = page.getByTestId('v6-topbar').last(); expect((await bar.getByText('plus.').boundingBox())!.height).toBeLessThan(40);
    expect((await layout(page)).filter(l => /coach|plus\.|Dec/.test(l))).toEqual([]); await expect(bar.getByText('Wed, 23 Dec', { exact: true })).toBeVisible(); }
});
for (const width of [320, 390]) test(`a very long name stays inside Feedback and Students at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await ST.signIn(page, ST.SUBJECTS[0], { size: 'L', data: children(['Venkatanarasimharajuvaripeta Lakshmi Satyanarayana 235', 'Venkatanarasimharajuvaripetasatyanarayanaswamy']) });
  for (const tab of ['Students', 'Feedback'] as const) { await ST.tab(page, tab); expect((await layout(page)).filter(l => /Venkata|SIDEWAYS/.test(l))).toEqual([]); }
});
test('300 children are in name order on Students and on the Feedback chips (QA-DEF-13330)', async ({ page }) => {
  const names = Array.from({ length: 300 }, (_, i) => `Child ${(i * 7) % 300 + 1}`), want = Array.from({ length: 300 }, (_, i) => `Child ${i + 1}`);
  await ST.signIn(page, ST.SUBJECTS[0], { data: children(names) }); const shown = (tab: string) => page.getByTestId(`v6-${tab}`).evaluate(e => [...e.querySelectorAll('button,[role=button]')].map(b => (b.getAttribute('aria-label') ?? b.textContent ?? '').match(/Child \d+/)?.[0]).filter(Boolean));
  for (const tab of ['Students', 'Feedback'] as const) { await ST.tab(page, tab); expect(await shown(tab.toLowerCase())).toEqual(want); }
});
for (const size of ['S', 'M', 'L'] as const) test(`${size} text: the way to the full fee records answers in 44 by 44 and takes no tap from the row above (QA-DEF-13325)`, async ({ page }) => {
  await W6.openToday(page, W6.SUBJECTS[0], { size, tables: { enrolment_pauses: [], fee_invoice_balances: [] } }); await W6.openMenu(page); await button(page, /Fees/).click(); const line = button(page, 'Open fee records and payment details'); await expect(line).toBeVisible();
  const r = await reach(line); expect(r.h).toBeGreaterThanOrEqual(44); expect(r.w).toBeGreaterThanOrEqual(44);
  expect(await reach(button(page, /^Confirm /).last())).toEqual(await reach(button(page, /^Confirm /).first())); // the last row keeps all of its own
});
for (const [size, width] of [['S', 320], ['M', 320], ['L', 320], ['L', 390], ['M', 430], ['L', 430]] as const) test(`page snapshot, ${size} text at ${width}: the facts and the coach's name are whole (QA-DEF-13326)`, async ({ page }) => {
  // At 390 and Medium V6 itself cuts the last line of the facts; there the app is the exact copy (page-ready.spec.ts).
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width, height: 812 });
  await page.addInitScript(s => { const inner = window.fetch; const wrap = (f: typeof fetch): typeof fetch => async (i, n) => { const u = String(i instanceof Request ? i.url : i); if (!/\/rest\/v1\/coach_look/.test(u) || (n?.method ?? 'GET') !== 'GET') return f(i, n); const row = { size_id: `size:${s}` }; return new Response(JSON.stringify(String(new Headers(n?.headers).get('accept')).includes('object') ? row : [row]), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
    let now = wrap(inner); Object.defineProperty(window, 'fetch', { configurable: true, get: () => now, set: f => { now = wrap(f); } }); }, size);
  await WK.toReview(page, WK.SUBJECTS[0]); await button(page, 'Confirm my week').click(); await button(page, 'Your profile is ready →').click({ timeout: 15_000 }); await expect(page.getByTestId('v6-page-panel')).toContainText('Weekly'); await page.waitForTimeout(300);
  expect(await page.getByTestId('v6-page-panel').getByText('About the programme').evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeCloseTo(17 * { S: 0.92, M: 1, L: 1.12 }[size], 1);
  expect((await layout(page)).filter(l => !/\/coach\//.test(l))).toEqual([]); // the long web address ends in … on purpose
  // A word stays on one line: no name in pieces.
  expect(await page.getByTestId('v6-profprev').evaluate(e => { const out: string[] = [], walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const m of n.textContent!.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1) out.push(m[0]); } return out; })).toEqual([]);
});
