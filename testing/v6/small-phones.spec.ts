// Long lists, full-size touch areas, and nothing cut at 320 and 430 wide (P280: QA-DEF-13325, 13326, 13330).
// The look at 390 and Medium is compared with V6 elsewhere: what is asked here is reached without moving a drawing there.
import { expect, test, type Page } from '@playwright/test';
import { reach } from './reach';
import * as ST from './studentsBackend';
import * as W6 from './w6-support';
import * as WK from './week-support';
import { layout } from './w7/a11y-kit';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, ...(typeof name === 'string' ? { exact: true } : {}) });
const children = (names: string[]) => { const kids = names.map((name, i) => ({ id: ST.KID(i), name, age_years: null, archived_at: null, proficiency_level: 'unassessed' }));
  return ST.people(ST.SUBJECTS[0], { students: kids, enrolments: kids.map((k, i) => ({ id: ST.uuid(200 + i), student_id: k.id, batch_id: ST.BATCH, starts_on: '2026-01-01', ends_on: null })) }); };

test('300 children are in name order on Students and on the Feedback chips (QA-DEF-13330)', async ({ page }) => {
  const names = Array.from({ length: 300 }, (_, i) => `Child ${(i * 7) % 300 + 1}`), want = Array.from({ length: 300 }, (_, i) => `Child ${i + 1}`);
  await ST.signIn(page, ST.SUBJECTS[0], { data: children(names) }); const shown = (tab: string) => page.getByTestId(`v6-${tab}`).evaluate(e => [...e.querySelectorAll('button,[role=button]')].map(b => (b.getAttribute('aria-label') ?? b.textContent ?? '').match(/Child \d+/)?.[0]).filter(Boolean));
  for (const tab of ['Students', 'Feedback'] as const) { await ST.tab(page, tab); expect(await shown(tab.toLowerCase())).toEqual(want); }
});
for (const size of ['M'] as const) test(`${size} text: the way to the full fee records answers in 44 by 44 and takes no tap from the row above (QA-DEF-13325)`, async ({ page }) => {
  await W6.openToday(page, W6.SUBJECTS[0], { size, tables: { enrolment_pauses: [], fee_invoice_balances: [] } }); await W6.openMenu(page); await button(page, /Fees/).click(); const line = button(page, /Open fee records and payment details$/); await expect(line).toBeVisible();
  const r = await reach(line); expect(r.h).toBeGreaterThanOrEqual(44); expect(r.w).toBeGreaterThanOrEqual(44);
  expect(await reach(button(page, /^Confirm /).last())).toEqual(await reach(button(page, /^Confirm /).first())); // the last row keeps all of its own
});
for (const [size, width] of [['M', 320], ['M', 390], ['M', 430]] as const) test(`page snapshot, ${size} text at ${width}: the facts and the coach's name are whole (QA-DEF-13326)`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width, height: 812 });
  await page.addInitScript(s => { const inner = window.fetch; const wrap = (f: typeof fetch): typeof fetch => async (i, n) => { const u = String(i instanceof Request ? i.url : i); if (!/\/rest\/v1\/coach_look/.test(u) || (n?.method ?? 'GET') !== 'GET') return f(i, n); const row = { size_id: `size:${s}` }; return new Response(JSON.stringify(String(new Headers(n?.headers).get('accept')).includes('object') ? row : [row]), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
    let now = wrap(inner); Object.defineProperty(window, 'fetch', { configurable: true, get: () => now, set: f => { now = wrap(f); } }); }, size);
  await WK.toReview(page, WK.SUBJECTS[0]); await button(page, 'Confirm my week').click(); await button(page, 'Your profile is ready →').click({ timeout: 15_000 }); await expect(page.getByTestId('v6-page-panel')).toContainText('Weekly'); await page.waitForTimeout(300);
  expect(await page.getByTestId('v6-page-panel').getByText('About the programme').evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeCloseTo(17, 1);
  // V6.5 itself, at 320 only, measured in the locked prototype: a title still too long at 15 ends in … (02-DESIGN-SPEC section 11) and so does the name on the two small cards. "Scan QR code" stays whole here, although the prototype has no room for it (05-DECISIONS section 23).
  const v65 = width === 320 ? ['CUT-SIDE "Your page is ready"', 'CUT-SIDE "How parents will see you"', 'CUT-SIDE "Coach Ananya"'] : [];
  expect((await layout(page)).filter(l => !/\/coach\//.test(l) && !v65.some(x => l.startsWith(x)))).toEqual([]); // the long web address ends in … on purpose
  // A word stays on one line: no name in pieces.
  expect(await page.getByTestId('v6-profprev').evaluate(e => { const out: string[] = [], walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const m of n.textContent!.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1) out.push(m[0]); } return out; })).toEqual([]);
});
