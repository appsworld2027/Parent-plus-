// V6-XSC-26, 28 and 66: the safety card, Families and Enrolments of a student. V6 draws none of them, so there is no picture to compare with: their buttons and fields are
// measured against Settings and Add students in the same browser, and those are measured against the prototype. Fictional data only.
// The way in is this file's own: it puts the screen in the place of Settings, in this browser only (`door`). Nothing of it is in the app. Needs the development server, as every spec here does.
import { expect, test, type Page } from '@playwright/test';
import { measure, type Item } from './compare';
import { reach } from './reach';
import { BATCHES, KIDS, SUBJECTS, button, calls, openMenu, openToday, type Data } from './w6-support';

const names = KIDS.drawing, OLD = { id: 'b9', name: 'Summer camp', archived_at: '2026-06-30T00:00:00Z', monthly_fee_paise: 0 };
const family = (i: number, status: string, over = {}) => ({ student_id: `k${i}`, student_name: names[i], status, link_id: status === 'connected' ? `l${i}` : null, request_id: null, held_count: 0, oldest_held_expires_at: null, ...over });
const enrolment = (id: string, batch_id: string, over = {}) => ({ id, student_id: 'k0', batch_id, starts_on: '2026-01-05', ends_on: null, ...over });
const DATA: Data = {
  tables: { batches: [...BATCHES, OLD], feedback_facts: [], enrolment_pauses: [], student_contacts: [], enrolments: [enrolment('e0', 'b1'), enrolment('e7', 'b2', { ends_on: '2026-12-30' }), enrolment('e8', 'b9')],
    parent_feedback_handoffs: [{ id: 'h1', state: 'available_to_parent', reviewed_at: '2026-12-18T10:00:00Z', snapshot: { note: 'Fictional: Aarav drew a cat from two circles.' } }] },
  rpcs: { get_student_safety_card: { emergency_contact: 'Fictional Aunt, 00000 00000', pickup: 'Grandmother' }, save_safety_card_checked: null, end_enrolment: null, pause_enrolment: 'p1', resume_enrolment: null, add_batch_students: 1, disconnect_parent_link: null,
    get_coach_families: [family(0, 'connected'), family(1, 'not_invited', { held_count: 2, oldest_held_expires_at: '2026-12-28T10:00:00Z' }), family(2, 'requested'), family(3, 'invited'), family(4, 'connected')] },
};
const with_ = (over: Data): Data => ({ ...DATA, ...over, tables: { ...DATA.tables, ...over.tables }, rpcs: { ...DATA.rpcs, ...over.rpcs } });
type Screen = 'SafetyNote' | 'Families' | 'Enrolment'; const ID = { SafetyNote: 'v6-safety-card', Families: 'v6-families', Enrolment: 'v6-enrolment' } as const;
/** Signed in, and Settings opens `screen` instead: every kind of coach has that row. Its Back is the shell's own. */
const door = async (page: Page, screen: Screen, data: Data = {}, props: object = {}) => {
  await page.addInitScript(() => { const w = window as any, ids: Record<string, number> = w.__ids = {}; let define: any; // the development bundle names each file as it is defined
    Object.defineProperty(w, '__d', { configurable: true, get: () => define, set: v => { define = (...a: any[]) => { if (a[3]) ids[a[3]] = a[1]; return v(...a); }; } }); });
  await openToday(page, SUBJECTS[0], with_(data));
  await page.evaluate(([name, given]) => { const w = window as any, file = (f: string) => w.__r(w.__ids[f]), more = file('src/v6/more/index.ts'), growth = file('src/v6/growth/index.ts').lane, react = file('node_modules/react/index.js'), { useShell } = file('src/v6/shell/context.tsx');
    growth.screens.settings = function Door() { return react.createElement(more[name as string], { student: 'k0', name: 'Aarav', onBack: useShell().back, ...given as object }); }; }, [screen, props] as const);
  await openMenu(page); await button(page, /Settings/).click();
  await expect(page.getByTestId(ID[screen])).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
};
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true }), sent = async (page: Page, name: string) => (await calls(page)).filter(c => c[0] === name).map(c => c[1]);
const answer = (page: Page, over: Data) => page.evaluate(o => { const d = (window as any).__data; Object.assign(d.tables, o.tables); Object.assign(d.rpcs, o.rpcs); }, over as any);
/** This phone changed only who may pick up; another phone has saved a new number since. */
const quarrel = async (page: Page) => { await answer(page, { rpcs: { save_safety_card_checked: { fail: 409, code: 'P0409', message: 'This card was changed on another phone' }, get_student_safety_card: { emergency_contact: 'Fictional Uncle 11111', pickup: 'Grandmother' } } });
  await field(page, 'Who may pick up').fill('Fictional Neighbour'); await button(page, 'Save safety card').click(); await expect(page.getByText('This card was changed on another phone.')).toBeVisible(); };
/** Every state of the three screens. */
const STATES: Record<string, [Screen, (page: Page) => Promise<void>]> = {
  safety: ['SafetyNote', async page => { await expect(field(page, 'Emergency contact')).toHaveValue('Fictional Aunt, 00000 00000'); }],
  quarrel: ['SafetyNote', quarrel],
  'both lines': ['SafetyNote', async page => { await field(page, 'Emergency contact').fill('Fictional Friend 33333'); await quarrel(page); }],
  families: ['Families', async page => { await expect(page.getByText('2 of 5 families connected')).toBeVisible(); }],
  family: ['Families', async page => { await button(page, 'Open Aarav\'s family').click(); await expect(page.getByText('Fictional: Aarav drew a cat from two circles.')).toBeVisible(); await button(page, 'Disconnect parent').click(); }],
  enrolments: ['Enrolment', async page => { await expect(button(page, 'Undo leaving Intermediate')).toBeVisible(); }],
  pause: ['Enrolment', async page => { await button(page, 'Pause Beginners').click(); await button(page, 'Confirm pause in Beginners').waitFor(); await field(page, 'First paused day in Beginners (YYYY-MM-DD, blank = today)').fill('2026-12-01'); await button(page, 'Confirm pause in Beginners').click(); await expect(page.getByText('A pause cannot start in the past. Choose today or a later day.')).toBeVisible(); }],
  leaving: ['Enrolment', async page => { await button(page, 'Leave Beginners').click(); await expect(button(page, 'Confirm leaving Beginners')).toBeVisible(); }],
  transfer: ['Enrolment', async page => { await button(page, 'Transfer Beginners').click(); await expect(button(page, 'Transfer to Advanced')).toBeVisible(); }],
};
/** Makes the phone as tall as the page, so one picture shows all of it. */
const picture = async (page: Page, path: string) => { const was = page.viewportSize()!, more = await page.getByTestId('v6-body').evaluate(e => e.scrollHeight - e.clientHeight); await page.setViewportSize({ width: was.width, height: was.height + more }); await page.screenshot({ path }); await page.setViewportSize(was); };
const still = async (page: Page) => { await page.mouse.move(0, 0); await page.evaluate(() => (document.activeElement as HTMLElement)?.blur()); };

for (const [name, [screen, go]] of Object.entries(STATES)) {
  test(`${name}: the V6 frame, with the shared buttons, fields and Back`, async ({ page }, info) => {
    const look = ({ size, bg, radius, border, color, h }: Item) => ({ size, bg, radius, border, color, h });
    await openToday(page, SUBJECTS[0], with_({})); await button(page, 'Add Students').click(); await expect(page.getByTestId('v6-addstudents')).toBeVisible(); await still(page); const add = await measure(page, '[data-testid=v6-addstudents]');
    await button(page, 'Back').click(); await openMenu(page); await button(page, /Settings/).click(); await expect(page.getByTestId('v6-settings')).toBeVisible(); await still(page); const settings = await measure(page, '[data-testid=v6-settings]');
    const main = add.find(i => i.kind === 'button' && i.w > 300 && i.bg === 'rgb(58, 190, 255)')!, plain = settings.find(i => i.kind === 'button' && i.text === 'Sign out')!, box = add.find(i => i.kind === 'field')!, back = settings.find(i => i.kind === 'button' && i.text === 'Back')!, head = settings.find(i => i.kind === 'text' && i.text === 'Settings')!;
    expect([main, plain, box, back, head].every(Boolean), 'the known parts were found').toBe(true);
    await page.evaluate(() => sessionStorage.clear()); await door(page, screen); await go(page); await still(page); await picture(page, info.outputPath(`${name}.png`));
    await expect(page.getByTestId('workspace-scroll')).toHaveCount(0); await expect(page.getByTestId('v6-bottombar')).toBeVisible();
    const got = await measure(page, `[data-testid=${ID[screen]}]`), whole = got.filter(i => i.kind === 'button' && i.w > 280 && (i.radius ?? 0) > 18 && i.h < 50);
    expect(look(got.find(i => i.kind === 'button' && i.text === 'Back')!)).toEqual(look(back)); const first = got.find(i => i.kind === 'text' && i.size === head.size); expect([first?.color, first?.weight]).toEqual([head.color, head.weight]);
    for (const f of got.filter(i => i.kind === 'field')) expect(look(f), f.text).toEqual({ ...look(box), h: 43.6 }); // Add students has the tall box; these are one line high
    for (const b of whole) expect([look(main), look(plain)], b.text).toContainEqual(look(b));
    expect(whole.filter(b => b.bg === main.bg).length, 'one main button at most').toBeLessThanOrEqual(1);
  });
  for (const size of ['M'] as const) test(`${name}, ${size} text at 320, 390 and 430: nothing is cut off or on top of something else, and every button answers in 44 points`, async ({ page }, info) => {
    test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 812 }); await door(page, screen, { size }); await go(page);
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: 812 }); await still(page); await picture(page, info.outputPath(`${name}-${width}.png`)); const root = page.getByTestId(ID[screen]);
      for (const w of (await measure(page, `[data-testid=${ID[screen]}]`)).filter(i => i.kind === 'text')) { expect.soft(w.x, w.text).toBeGreaterThanOrEqual(-1); expect.soft(w.x + w.w, `${width}: ${w.text}`).toBeLessThanOrEqual(width + 1); }
      const body = await root.getByTestId('v6-body').evaluate(e => { const out: string[] = [], leaves = [...e.querySelectorAll('*')].filter(x => !x.closest('[aria-hidden=true]') && [...x.childNodes].some(n => n.nodeType === 3 && n.textContent?.trim())), box = leaves.map(x => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect(); });
        box.forEach((a, i) => box.slice(i + 1).forEach((b, j) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) out.push(`${leaves[i].textContent} / ${leaves[i + 1 + j].textContent}`); }));
        return { over: out, wide: e.scrollWidth - e.clientWidth }; });
      expect.soft(body, String(width)).toEqual({ over: [], wide: 0 });
      for (const b of await root.getByRole('button').all()) { const r = await reach(b), what = await b.getAttribute('aria-label') ?? await b.textContent(); expect.soft(Math.min(r.w, r.h), `${width}: ${what} ${r.w} by ${r.h}`).toBeGreaterThanOrEqual(44); }
    }
  });
}
test('safety card: saved for this child only, and nothing of it is in a toast, the address or the device', async ({ page }) => {
  const said: string[] = []; page.on('console', m => said.push(m.text())); await door(page, 'SafetyNote'); await field(page, 'Emergency contact').fill('Fictional Uncle 11111'); await button(page, 'Save safety card').click(); await expect(page.getByText('Safety card saved. Only you can see it.')).toBeVisible();
  expect(await sent(page, 'save_safety_card_checked')).toEqual([{ target_student: 'k0', contact_text: 'Fictional Uncle 11111', pickup_text: 'Grandmother', was_contact: 'Fictional Aunt, 00000 00000', was_pickup: 'Grandmother' }]); await expect(page.getByTestId('v6-toast')).toHaveCount(0);
  expect(JSON.stringify([page.url(), said, await page.evaluate(() => [{ ...localStorage }, { ...sessionStorage }])])).not.toMatch(/Uncle|11111|Grandmother/);
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-menu')).toBeVisible();
});
test('safety card changed on another phone: both are shown, nothing is saved until the owner has chosen, and then over the card that was shown', async ({ page }) => {
  await door(page, 'SafetyNote'); await quarrel(page); for (const words of ['Grandmother', 'Fictional Neighbour']) await expect(page.getByText(words, { exact: true })).toBeVisible();
  await expect(field(page, 'Emergency contact')).toHaveValue('Fictional Uncle 11111'); await expect(page.getByText(/00000 00000/)).toHaveCount(0); await expect(button(page, 'Emergency contact: use what I typed')).toHaveCount(0); // the old number is offered nowhere
  await expect(page.getByText('Safety card saved. Only you can see it.')).toHaveCount(0); await expect(button(page, 'Save safety card')).toBeDisabled(); await expect(page.getByTestId('v6-toast')).toHaveCount(0);
  await button(page, 'Who may pick up: use what I typed').click(); await expect(page.getByText('Card saved.', { exact: true })).toHaveCount(0);
  await expect(field(page, 'Emergency contact')).toHaveValue('Fictional Uncle 11111'); await expect(field(page, 'Who may pick up')).toHaveValue('Fictional Neighbour'); await answer(page, { rpcs: { save_safety_card_checked: null } }); await button(page, 'Save safety card').click(); await expect(page.getByText('Safety card saved. Only you can see it.')).toBeVisible();
  expect((await sent(page, 'save_safety_card_checked')).at(-1)).toEqual({ target_student: 'k0', contact_text: 'Fictional Uncle 11111', pickup_text: 'Fictional Neighbour', was_contact: 'Fictional Uncle 11111', was_pickup: 'Grandmother' });
});
test('an invited coach: the safety card is not asked for and warns, families only tell and have no Invite', async ({ page }) => {
  await door(page, 'SafetyNote', { role: 'coach' });
  await expect(page.getByText('The safety card could not load. Do not assume there is none: try again later.')).toBeVisible(); await expect(page.getByRole('textbox')).toHaveCount(0); expect(await sent(page, 'get_student_safety_card')).toEqual([]);
  await page.evaluate(() => sessionStorage.clear()); await door(page, 'Families', { role: 'coach' }); await expect(page.getByText('2 of 5 families connected')).toBeVisible(); await expect(page.getByText('Invite ›')).toHaveCount(0); await button(page, 'Open Aarav\'s family').click(); await expect(page.getByText('Fictional: Aarav drew a cat from two circles.')).toBeVisible(); await expect(button(page, 'Disconnect parent')).toHaveCount(0);
});
test('families: Invite goes to that student in V6, Back returns; a list that fails can be tried again', async ({ page }) => {
  await door(page, 'Families', { rpcs: { get_coach_families: { fail: 500 } } }); await expect(page.getByText('The Families list could not be loaded. Please try again.')).toBeVisible();
  await answer(page, { rpcs: DATA.rpcs }); await button(page, 'Try again').click(); await button(page, 'Invite Mira S\'s family').click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await expect(page.getByTestId('v6-student').getByRole('heading', { name: 'Mira S' })).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Connect Mira S’s parent', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-sheet-settling')).toHaveCount(0); /* it listens for Escape a moment after it is drawn */ await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); // the invitation itself (QA-DEF-15036)
  await button(page, 'Back').click(); await expect(page.getByTestId(ID.Families)).toBeVisible();
});
test('families: disconnecting asks first, and a failure keeps the family', async ({ page }) => {
  await door(page, 'Families', { rpcs: { disconnect_parent_link: { fail: 500 } } }); await button(page, 'Open Aarav\'s family').click(); await button(page, 'Disconnect parent').click(); expect(await sent(page, 'disconnect_parent_link')).toEqual([]);
  await button(page, 'Disconnect now').click(); await expect(page.getByText('The Parent could not be disconnected. Please try again.')).toBeVisible(); await answer(page, { rpcs: { disconnect_parent_link: null } }); await button(page, 'Disconnect now').click();
  await expect(page.getByText('Not connected yet')).toBeVisible(); expect((await sent(page, 'disconnect_parent_link')).at(-1)).toEqual({ target_link: 'l0' });
});
test('enrolments: a pause, then a transfer that only half worked, say exactly what is true', async ({ page }, info) => {
  await door(page, 'Enrolment'); await button(page, 'Pause Beginners').click(); await answer(page, { tables: { enrolment_pauses: [{ id: 'p1', enrolment_id: 'e0', paused_from: '2026-12-21', paused_until: null, cancelled_at: null }] } }); await button(page, 'Confirm pause in Beginners').click();
  await expect(page.getByText('Aarav is paused in Beginners until you resume. Enrolment, fees history and past attendance are kept.')).toBeVisible(); expect(await sent(page, 'pause_enrolment')).toEqual([{ target_student: 'k0', target_batch: 'b1', from_day: '2026-12-21', until_day: null }]); await expect(button(page, 'Resume Beginners')).toBeEnabled(); await picture(page, info.outputPath('paused.png'));
  await answer(page, { rpcs: { end_enrolment: { fail: 500 } } }); await button(page, 'Transfer Beginners').click(); await button(page, 'Transfer to Advanced').click();
  await expect(page.getByText('Aarav is now in both Beginners and Advanced: joining Advanced worked, but leaving Beginners could not be confirmed. Use Leave on Beginners to finish.')).toBeVisible(); await picture(page, info.outputPath('both.png'));
  expect((await calls(page)).map(c => c[0]).filter(n => /add_batch_students|end_enrolment/.test(n))).toEqual(['add_batch_students', 'end_enrolment']);
});
