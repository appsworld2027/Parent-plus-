// Accessibility, part 2 (P280, rounds 7 and 8): every control answers in 44 by 44 (QA-DEF-13324, 13325), the logo keeps one line at 320 (13327), the focus is never lost after an answer (13528, 13322 for the assistant),
// Space chooses what Enter chooses (13529), and Back asks before typed words are lost (13527). Fictional data. The look at 390 and Medium is compared with V6 elsewhere.
import { expect, test, type Page } from '@playwright/test';
import * as AS from './assistantFixture';
import * as C from './classesFixture';
import { reach } from './reach';
import * as ST from './studentsBackend';
import * as W6 from './w6-support';
import { SCREENS, layout, prepare, reached, type Opt } from './w7/a11y-kit';

const button = W6.button, SIZES = ['M'] as const;
const show = async (page: Page, n: number, o: Opt = {}) => { const [, id, open] = SCREENS.find(s => s[0] === n)!; await open(page, o); await reached(page, id); return `[data-testid=v6-${id}]`; };
const MANY = ['Aarav', 'Anvi', 'Diya', 'Ishaan', 'Kabir', 'Kiaan', 'Mira K', 'Mira S', 'Neil', 'Rohan', 'Sana', 'Tara', 'Ved', 'Zoya'];
const children = (names: string[]) => { const kids = names.map((name, i) => ({ id: ST.KID(i), name, age_years: null, archived_at: null, proficiency_level: 'unassessed' }));
  return ST.people(ST.SUBJECTS[0], { students: kids, enrolments: kids.map((k, i) => ({ id: ST.uuid(200 + i), student_id: k.id, batch_id: ST.BATCH, starts_on: '2026-01-01', ends_on: null })) }); };
/** Controls that answer in less than 44. V6 draws rows of chips 36.5 apart, so a chip with a row above and a row below cannot have 44 without taking its neighbours' taps: it has to answer in its whole share, with no dead gap (reach counts in halves on both sides, so 1 less is the same). */
async function small(page: Page, root: string) {
  const out: string[] = [];
  for (const c of await page.locator(`${root} :is(button,[data-testid=v6-slider],[role=button],[role=radio],[role=checkbox])`).all()) {
    const at = await c.evaluate(e => { const r = e.getBoundingClientRect(), rows = [...document.querySelectorAll('button,[role=button],[role=checkbox],[role=radio]')].filter(x => x !== e).map(x => x.getBoundingClientRect()).filter(q => q.left < r.right && q.right > r.left && Math.abs(q.height - r.height) < 1).map(q => q.top - r.top);
      const next = (s: number) => Math.min(...rows.map(d => d * s).filter(d => d > 1)); return { name: (e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 40), up: next(-1), down: next(1) }; });
    const r = await reach(c), least = at.up < 44 && at.down < 44 ? (at.up + at.down) / 2 - 1 : 44;
    if (r.w < 44 || r.h < least) out.push(`${at.name}: ${r.w} by ${r.h}, needs ${least}`);
  }
  return out;
}
/** What the keyboard is on: a control's name, or "nothing". */
const focused = (page: Page) => page.evaluate(() => { const e = document.activeElement as HTMLElement | null; return !e || e === document.body ? 'nothing' : e.getAttribute('aria-label') || (e.textContent ?? '').trim(); });
const enter = async (page: Page, name: string | RegExp) => { await expect(button(page, name).last()).toBeEnabled(); await button(page, name).last().focus(); await page.keyboard.press('Enter'); };

// ---------- touch ----------
for (const size of SIZES) test(`${size} text: every chip on Feedback answers in 44 by 44, or in its whole row where V6 has a row on both sides`, async ({ page }) => {
  await ST.signIn(page, ST.SUBJECTS[0], { size, data: children(MANY) }); await ST.tab(page, 'Feedback'); expect(await small(page, '[data-testid=v6-feedback] [data-testid=v6-body]')).toEqual([]);
});
test('a tap on the lower or upper edge of a chip chooses that chip, not its neighbour', async ({ page }) => {
  await ST.signIn(page, ST.SUBJECTS[0], { data: children(MANY) }); await ST.tab(page, 'Feedback');
  for (const [name, edge] of [['Aarav', 'low'], ['Zoya', 'high'], ['Kiaan', 'low'], ['Kiaan', 'high']] as const) { const chip = button(page, name); await button(page, 'Mira K').click(); await chip.scrollIntoViewIfNeeded(); const b = (await chip.boundingBox())!;
    await page.mouse.click(b.x + b.width / 2, edge === 'low' ? b.y + b.height - 1 : b.y + 1); await expect(chip, `${name}, ${edge}`).toHaveAttribute('aria-pressed', 'true'); }
});
for (const [n, what] of [[3, 'subjects'], [4, 'academy suggestions'], [13, 'the invited coach’s subjects'], [53, 'a parent’s questions'], [12, 'Ask the owner to change it'], [6, '+ Add a class'], [43, 'both sliders'], [9, 'fonts, tones and sizes']] as const) test(`touch: ${what} answer in 44 by 44`, async ({ page }) => { test.setTimeout(60_000); expect(await small(page, await show(page, n))).toEqual([]); });
for (const size of SIZES) for (const n of [6, 9, 43, 53]) test(`touch, ${size} text: screen ${n} answers in 44 by 44`, async ({ page }) => { test.setTimeout(60_000); if (n === 6 || n === 9) await prepare(page, { size }); expect(await small(page, await show(page, n, { size }))).toEqual([]); });
for (const size of SIZES) test(`${size} text: the shared small choices answer in 44 by 44`, async ({ page }) => {
  for (const part of ['segments', 'pills', 'paperTabs', 'palettes', 'later', 'classCard', 'buttons']) { await page.goto(`/?v6parts&only=${part}&size=${size}`); await expect(page.getByTestId(`part-${part}`)).toBeVisible(); expect.soft(await small(page, `[data-testid=part-${part}]`), part).toEqual([]); }
});
test('at 320 the logo keeps one line on the widest days', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 }); await ST.signIn(page); // Wednesday 23 December
  for (const tab of ['Students', 'Feedback'] as const) { await ST.tab(page, tab); const bar = page.getByTestId('v6-topbar').last(); expect((await bar.getByText('plus.').boundingBox())!.height).toBeLessThan(40);
    expect((await layout(page)).filter(l => /coach|plus\.|Dec/.test(l))).toEqual([]); await expect(bar.getByText('Wed, 23 Dec', { exact: true })).toBeVisible(); expect((await bar.boundingBox())!.height).toBeLessThan(90); }
});

for (const font of ['rounded', 'classic', 'clean']) for (const [width, date] of [[320, 'Wed, 30 Dec'], [340, 'Wed, 30 Dec'], [350, '📅 Wed, 30 Dec'], [375, '📅 Wed, 30 Dec 2026']] as const) test(`the widest day at ${width}, ${font} font: one line, and both buttons answer in 44`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await page.goto(`/?v6parts&only=topbar&font=${font}`); const bar = page.getByTestId('v6-topbar'); await expect(bar.getByText('plus.')).toBeVisible(); await page.evaluate(() => document.fonts.ready);
  const words = bar.getByText('21 Dec'); await words.evaluate(e => { e.firstChild!.textContent = e.textContent!.replace('Mon, 21', 'Wed, 30'); }); await expect(bar.getByText(font === 'rounded' ? date : /Wed, 30 Dec/, { exact: true })).toBeVisible(); // the gallery's day, made the widest. Our own font is the same everywhere; another one is the machine's, and there the year or the sign may give way
  expect((await bar.boundingBox())!.height).toBeLessThan(90); expect(await small(page, '[data-testid=v6-topbar]')).toEqual([]);
});

test('the slider’s edge, just above and just below its box, sets the same value as the box', async ({ page }) => {
  await show(page, 43); const fee = page.getByLabel('Monthly fee', { exact: true }); await fee.scrollIntoViewIfNeeded(); const b = (await fee.boundingBox())!, x = b.x + b.width * 0.75;
  await page.mouse.click(x, b.y + 20); const want = Number(await fee.inputValue());
  for (const y of [b.y - 1.5, b.y + b.height + 1.5]) { await fee.fill('500'); await page.mouse.click(x, y); expect(Math.abs(Number(await fee.inputValue()) - want)).toBeLessThanOrEqual(100); await expect(fee).toBeFocused(); } // one step
});

// GitHub's machine has a wider system font than a developer's: "Clean sans" is whatever the phone has. Our own font with its letters further apart stands in for it here, so that every machine asks the same.
for (const wide of ['0.05em', '0.08em'] /* as wide as DejaVu Sans Bold, and a little more */) for (const width of [320, 350, 375, 390]) test(`a wide system font, letters ${wide} apart, at ${width}: one line, nothing cut, both buttons in 44`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await page.addInitScript(w => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = `[data-testid=v6-topbar] * { letter-spacing: ${w} !important; }`; document.head.append(s); }), wide);
  await page.goto('/?v6parts&only=topbar&font=rounded'); const bar = page.getByTestId('v6-topbar'); await expect(bar.getByText('plus.')).toBeVisible(); await page.waitForTimeout(400);
  expect((await bar.boundingBox())!.height).toBeLessThan(90); expect(await small(page, '[data-testid=v6-topbar]')).toEqual([]); expect((await layout(page)).filter(l => /coach|plus|Dec/.test(l))).toEqual([]); await expect(bar.getByText(/Mon, 21 Dec/)).toBeVisible();
});

// ---------- focus ----------
test('after a class is cancelled the focus is on a control of the class, and the message is said', async ({ page }) => {
  await C.open(page); await C.toClasses(page); await C.press(page, /, Beginners,/); await enter(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('The hall is closed');
  await enter(page, /^Approve|^Cancel (and|the class)/); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); await expect(page.getByTestId('v6-toast')).not.toBeEmpty();
  await expect.poll(() => focused(page)).toMatch(/^(Tell parents|Put (it|the class) back|Cancel the class|Provide feedback|Send broadcast)/);
});
test('after Confirm paid the focus is on the same child’s row; the next one is not pressed by itself', async ({ page }) => {
  const kids = W6.KIDS.drawing.slice(0, 3).sort(), row = (i: number) => ({ id: `00000000-0000-4000-8000-00000000000${i}`, academy_id: 'academy-test', enrolment_id: `e${i}`, billing_month: '2026-12-01', due_on: '2026-12-31', amount_paise: 200000, paid_paise: 200000, balance_paise: 0, excess_paise: 0, test_paise: 0, student_name: kids[i], batch_name: 'Beginners', created_at: '2026-12-01T00:00:00Z', created_by: null, voided_at: null, voided_by: null, void_reason: null });
  await W6.openToday(page, W6.SUBJECTS[0], { rpcs: { collect_student_fee: row(0).id }, tables: { students: kids.map((name, i) => ({ id: `k${i}`, name, archived_at: null })), enrolments: kids.map((_, i) => ({ id: `e${i}`, batch_id: 'b1', student_id: `k${i}`, starts_on: '2026-01-01', ends_on: null })), fee_invoice_balances: [], enrolment_pauses: [] } });
  await page.evaluate(paid => { const w = window as any, push = w.__calls.push.bind(w.__calls); w.__calls.push = (c: any) => { if (c[0] === 'collect_student_fee') w.__data.tables.fee_invoice_balances.push(paid); return push(c); }; }, row(0));
  await W6.openMenu(page); await button(page, /Fees/).click(); await enter(page, `Confirm paid, ${kids[0]}, ₹2,000`); await enter(page, 'UPI'); await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible();
  await expect.poll(() => focused(page)).toMatch(new RegExp(`Open ${kids[0]}’s fee record$`)); await page.waitForTimeout(500); expect((await W6.calls(page)).filter(c => c[0] === 'collect_student_fee')).toHaveLength(1);
});
// Review of #827: the focus never goes to an action of another child or class, where a second or held Enter would do something nobody chose.
const FEES = W6.KIDS.drawing.slice(0, 3).sort(), late = FEES[1];
async function overdue(page: Page) { // the middle child is overdue, so they stand first; once paid they go back to their place
  const row = (over = {}) => ({ id: '00000000-0000-4000-8000-000000000001', academy_id: 'academy-test', enrolment_id: 'e1', billing_month: '2026-12-01', due_on: '2026-12-10', amount_paise: 200000, paid_paise: 0, balance_paise: 200000, excess_paise: 0, test_paise: 0, student_name: late, batch_name: 'Beginners', created_at: '2026-12-01T00:00:00Z', created_by: null, voided_at: null, voided_by: null, void_reason: null, status: 'overdue', ...over });
  await W6.openToday(page, W6.SUBJECTS[0], { rpcs: { collect_student_fee: row().id }, tables: { students: FEES.map((name, i) => ({ id: `k${i}`, name, archived_at: null })), enrolments: FEES.map((_, i) => ({ id: `e${i}`, batch_id: 'b1', student_id: `k${i}`, starts_on: '2026-01-01', ends_on: null })), fee_invoice_balances: [row()], enrolment_pauses: [] } });
  await page.evaluate(paid => { const w = window as any, push = w.__calls.push.bind(w.__calls); w.__calls.push = (c: any) => { if (c[0] === 'collect_student_fee') w.__data.tables.fee_invoice_balances = [paid]; return push(c); }; }, row({ paid_paise: 200000, balance_paise: 0, status: 'paid' }));
  await W6.openMenu(page); await button(page, /Fees/).click(); await expect(button(page, /^Confirm /).first()).toHaveAccessibleName(`Confirm paid, ${late}, ₹2,000`);
}
const sentFees = async (page: Page) => (await W6.calls(page)).filter(c => c[0] === 'collect_student_fee').map(c => c[1].target_enrolment);
test('Confirm paid on an overdue fee: the list sorts itself again, the focus stays with that child', async ({ page }) => {
  await overdue(page); await enter(page, `Confirm paid, ${late}, ₹2,000`); await enter(page, 'UPI'); await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible();
  await expect.poll(() => focused(page)).toMatch(new RegExp(`Open ${late}’s fee record$`)); await page.waitForTimeout(400); expect(await focused(page)).toMatch(new RegExp(`Open ${late}’s fee record$`)); expect(await sentFees(page)).toEqual(['e1']);
});
test('Confirm paid held down, and pressed again before the list is read again, records one fee', async ({ page }) => {
  await overdue(page); await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = async (i: any, n: any) => { if (w.__slow && /fee_invoice_balances/.test(String(i?.url ?? i))) await new Promise(r => setTimeout(r, 1500)); return inner(i, n); }; w.__slow = true; });
  const paid = button(page, `Confirm paid, ${late}, ₹2,000`), hold = async () => { await page.keyboard.down('Enter'); for (let i = 0; i < 12; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(60); } await page.keyboard.up('Enter'); };
  await paid.focus(); await hold(); await expect(button(page, 'UPI')).toBeVisible(); expect(await sentFees(page), 'holding it only opens the question how they paid').toEqual([]); await expect(button(page, 'UPI')).toBeEnabled(); await button(page, 'UPI').focus(); await hold();
  await expect(page.getByText('Marked paid by you', { exact: true })).toBeVisible(); expect(await paid.evaluateAll(l => l.every(e => (e as HTMLButtonElement).disabled || e.getAttribute('aria-disabled') === 'true')), 'off until the list is read again').toBe(true); await page.keyboard.press('Enter'); await page.waitForTimeout(2200);
  expect(await sentFees(page)).toEqual(['e1']); await expect(page.getByText(/This fee changed/)).toHaveCount(0);
});
test('Your week: Remove held down removes one class, and the focus is on no other class’s Remove', async ({ page }) => {
  test.setTimeout(60_000); await show(page, 6); const all = button(page, /^Remove /); await expect(all).toHaveCount(3); await all.first().focus();
  await page.keyboard.down('Enter'); for (let i = 0; i < 12; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(60); } await page.keyboard.up('Enter'); await page.waitForTimeout(500);
  await expect(all).toHaveCount(2); const now = await focused(page); expect(now).not.toBe('nothing'); expect(await page.evaluate(() => document.activeElement!.matches('button,a,[role=button]'))).toBe(false); await page.keyboard.press('Enter'); await expect(all).toHaveCount(2);
  await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement!.closest('[data-testid=v6-b_review]'))).toBe(true); // Tab goes on from there
});
test('End class with two classes at once: the focus is not on End class of the other class, and one press ends one class', async ({ page }) => {
  const at = (h: string) => new Date(`2026-12-21T${h}:00+05:30`).toISOString(), session = (id: string, batch_id: string, from: string) => ({ id, batch_id, starts_at: at(from), ends_at: at('10:30'), status: 'scheduled', room: '' }), run = (id: string) => ({ session_id: id, started_at: at('09:05'), ended_at: null });
  await W6.openToday(page, W6.SUBJECTS[0], { tables: { class_sessions: [session('sA', 'b1', '09:00'), session('sB', 'b2', '09:10')], class_runs: [run('sA'), run('sB')] } }); await expect(button(page, 'End class')).toBeVisible();
  await page.evaluate(() => { const w = window as any, push = w.__calls.push.bind(w.__calls); w.__calls.push = (c: any) => { const id = c[1] && JSON.stringify(c[1]).match(/"(s[AB])"/)?.[1]; if (id && /class|run/.test(c[0])) { w.__ended = [...(w.__ended ?? []), id]; w.__data.tables.class_runs = w.__data.tables.class_runs.map((r: any) => r.session_id === id ? { ...r, ended_at: r.started_at } : r); } return push(c); }; });
  const title = () => page.getByTestId('v6-today').getByText(/^(Beginners|Intermediate)$/).first().innerText(), first = await title();
  await button(page, 'End class').focus(); await page.keyboard.press('Enter'); await expect.poll(title).not.toBe(first); await page.waitForTimeout(500);
  expect(await focused(page)).not.toBe('End class'); expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false); await page.keyboard.press('Enter'); await page.waitForTimeout(400); expect(await page.evaluate(() => (window as any).__ended)).toHaveLength(1);
});
test('a refused Continue keeps the focus on Continue', async ({ page }) => {
  await show(page, 3); await page.getByLabel('Name', { exact: true }).fill(''); await enter(page, 'Continue'); await expect(page.getByRole('alert').filter({ hasText: /name/i }).first()).toBeVisible();
  await page.waitForTimeout(500); expect(await focused(page)).toBe('Continue');
});
test('a tap on an empty place takes no focus back, and a screen that opens still has it', async ({ page }) => {
  await C.open(page); await C.toClasses(page); await button(page, /, Beginners,/).first().focus(); await page.evaluate(() => (document.activeElement as HTMLElement).blur()); await page.waitForTimeout(600); expect(await focused(page)).toBe('nothing');
  await enter(page, /^👥|Students$/); await expect(page.getByTestId('v6-students')).toBeVisible(); await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('role'))).toBe('main');
});
test('the assistant: opening a class names it and takes the focus; after saving the focus is on the list; the title names nobody', async ({ page }) => {
  await AS.start(page); await AS.signIn(page); await AS.list(page); await expect(page).toHaveTitle('Attendance · Coach Plus'); const main = page.getByRole('main'); await expect(main).toHaveAttribute('aria-label', 'Fictional Clay Studio');
  await enter(page, /^Open Beginners/); await expect(page.getByText('Mark each student', { exact: true })).toBeVisible(); await expect(main).toBeFocused(); await expect(main).toHaveAttribute('aria-label', /^Beginners, /);
  await enter(page, 'Mark everyone present'); await expect.poll(() => focused(page)).toBe('Mark everyone present'); await enter(page, 'Save attendance'); await expect(page.getByText('Attendance saved.', { exact: true })).toBeVisible();
  await expect(main).toHaveAttribute('aria-label', 'Fictional Clay Studio'); await expect(main).toBeFocused(); await expect(page).toHaveTitle('Attendance · Coach Plus');
});

// While a tab still loads its top bar is there already; it stays the same one when the rows arrive.
const holds = (page: Page) => page.evaluate(() => { const w = window as any, inner = w.fetch; w.__go = []; w.__hold = true; w.fetch = async (i: any, n: any) => { if (w.__hold && /\/rest\/v1\//.test(String(i?.url ?? i)) && (n?.method ?? 'GET') === 'GET') await new Promise<void>(r => w.__go.push(r)); return inner(i, n); }; });
const lets = (page: Page) => page.evaluate(() => { const w = window as any; w.__hold = false; for (const go of w.__go.splice(0)) go(); });
for (const tab of ['Home', 'Classes', 'Students', 'Feedback']) for (const name of ['Menu', 'Notifications']) test(`${tab}: ${name}, focused while the screen loads, keeps the focus when the rows arrive and answers Enter`, async ({ page }) => {
  await W6.openToday(page); await W6.openMenu(page); await holds(page); // from the menu every tab reads again
  if (tab === 'Home') await page.clock.setFixedTime(await page.evaluate(() => Date.now() + 86_400_000)); // on the same day Home comes back with what it showed (walk-back.spec.ts)
  await page.getByTestId('v6-bottombar').getByRole('button', { name: tab, exact: true }).click(); await expect(page.getByTestId('v6-loading')).toBeVisible();
  await button(page, name).focus(); await lets(page); await expect(page.getByTestId('v6-loading')).toHaveCount(0); expect(await focused(page)).toBe(name); await page.keyboard.press('Enter'); await expect(page.getByTestId(name === 'Menu' ? 'v6-menu' : 'v6-notif')).toBeVisible();
});

// ---------- Space ----------
const space = async (page: Page, role: 'radio' | 'checkbox', name: string) => { const c = page.getByRole(role, { name, exact: true }); await expect(c).toHaveAttribute('aria-checked', 'false'); await c.focus(); await page.keyboard.press('Space'); await expect(c, `${name}, Space`).toHaveAttribute('aria-checked', 'true'); return c; };
test('Space chooses a subject and a gender, once, and does not scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 }); await show(page, 3); const tick = await space(page, 'checkbox', 'Football'); await page.keyboard.press('Space'); await expect(tick).toHaveAttribute('aria-checked', 'false'); await page.keyboard.press('Enter'); await expect(tick).toHaveAttribute('aria-checked', 'true');
  const male = page.getByRole('radio', { name: 'Male', exact: true }); await male.focus(); const y = await male.evaluate(e => e.getBoundingClientRect().y); await page.keyboard.press('Space'); await expect(male).toHaveAttribute('aria-checked', 'true'); expect(await male.evaluate(e => e.getBoundingClientRect().y)).toBeCloseTo(y, 0);
});
test('Space chooses a font, a tone and a size', async ({ page }) => { test.setTimeout(60_000); await show(page, 9); await space(page, 'radio', 'Classic serif'); });

// ---------- Back ----------
test('Staff: Back asks before a typed coach invitation is lost; with nothing typed it asks nothing', async ({ page }) => {
  await W6.openToday(page, undefined, { rpcs: { v6_academy_members: [{ name: 'Meera Rao', role: 'owner', subject: null }], list_staff: [], list_pending_changes: [], list_coach_invites: [], list_assistants: [], list_assistant_invites: [] } });
  await W6.openMenu(page); const staff = page.getByRole('heading', { name: 'Staff and roles', exact: true }), ask = page.getByText('Leave without saving?', { exact: true }), name = page.getByLabel('Coach name', { exact: true });
  const enterStaff = async () => { await button(page, 'Meera Rao · Owner').click(); await expect(staff).toBeVisible(); };
  await button(page, /🏫 Academy/).click(); await enterStaff(); await button(page, 'Back').click(); await expect(staff).toHaveCount(0); await expect(ask).toHaveCount(0);
  await enterStaff(); await name.fill('Fictional Ravi');
  for (const back of [() => button(page, 'Back').click(), () => page.evaluate(() => { setTimeout(() => history.back()); }), () => page.getByTestId('v6-bottombar').getByRole('button', { name: 'Students' }).click()]) { await back(); await expect(ask).toBeVisible(); await button(page, 'Keep editing').click(); await expect(ask).toHaveCount(0); await expect(name).toHaveValue('Fictional Ravi'); }
  await button(page, 'Back').click(); await button(page, 'Leave').click(); await expect(staff).toHaveCount(0); await expect(button(page, 'Meera Rao · Owner')).toBeVisible();
});
