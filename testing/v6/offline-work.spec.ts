// QA-DEF-13304, V6-R-33: names, a plan and half-written feedback survive a lost connection and a reload; names and plans go by themselves, and nothing ever goes to a parent by itself.
import { expect, test, type Page } from '@playwright/test';
import * as classes from './classesFixture';
import { SUBJECTS, button, people, sent, signIn, tab, type Data } from './studentsBackend';

/** The preview's way: every tab has the one sign-in, so a new tab is signed in already. */
const SHARED = process.env.V6_SHARED_SIGN_IN === '1';
const PROMISE = '📡 You’re offline. Changes are saved on this phone and sync later.', KEPT = 'Kept on this phone. It saves by itself when you’re online';
const onPhone = (page: Page) => page.evaluate(() => Object.entries({ ...sessionStorage, ...localStorage }).filter(([k]) => /^parentplus\.(outbox|feedback-forms|coach\.attendance-draft)/.test(k)).map(([, v]) => decodeURIComponent(v)).join());
/** From now on a request really fails while the browser is offline; `answer` can also refuse one function with a code. */
const real = (page: Page) => page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); w.__no = {}; window.fetch = async (i: any, o?: any) => { const url = String(i?.url ?? i), fn = url.split('/rpc/')[1] ?? (url.includes('/session_plans') && String(o?.body ?? '').includes('source_plan_id') ? 'save_session_plan' : undefined); if ((!navigator.onLine || w.__cut) && url.includes('.supabase.co')) throw new TypeError('Failed to fetch'); if (fn && w.__no[fn]) { const code = typeof w.__no[fn] === 'string' ? w.__no[fn] : w.__no[fn][JSON.parse(o.body).student_name]; if (code) return new Response(JSON.stringify({ code, message: 'refused' }), { status: 400, headers: { 'Content-Type': 'application/json' } }); } return inner(i, o); }; });
const saves = (page: Page) => sent(page, 'save_student_profile').then(a => a.map(([, b]) => b.student_name));
const start = async (page: Page, data: Data = people(SUBJECTS[0], { students: [], enrolments: [] })) => { await signIn(page, SUBJECTS[0], { data }); await real(page); await tab(page, 'Students'); };
const names = (page: Page) => page.getByLabel('Student names', { exact: true });
const signOut = async (page: Page) => { await tab(page, 'Students'); await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: /Settings/ }).click(); await page.getByRole('button', { name: 'Sign out', exact: true }).click(); };
const out = async (page: Page) => { await page.getByRole('button', { name: 'Remove drafts and sign out', exact: true }).click(); await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible(); };

test('names typed without a connection are saved once when it returns, also from a screen opened offline', async ({ page, context }) => {
  await start(page); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await context.setOffline(true); await button(page, /^(\+ )?Add students$/).click();
  await names(page).fill('Aarav\nMira'); await button(page, 'Add these students').click(); await expect(page.getByText(KEPT)).toBeVisible(); await expect(page.getByTestId('v6-students')).toBeVisible(); await expect(page.getByText(PROMISE)).toBeVisible(); expect(await saves(page)).toEqual([]);
  await context.setOffline(false); await expect(page.getByText('2 students added', { exact: true })).toBeVisible(); await expect(page.getByText('2 children', { exact: true })).toBeVisible(); expect(await saves(page)).toEqual(['Aarav', 'Mira']); expect(await onPhone(page)).toBe('');
});
test('names kept, then a reload: saved when the app opens', async ({ page, context }) => {
  await start(page); await button(page, /^(\+ )?Add students$/).click(); await context.setOffline(true); await names(page).fill('Late One'); await button(page, 'Add these students').click(); await expect(page.getByText(KEPT)).toBeVisible();
  // The page itself needs the connection to load; until then no answer reaches this one.
  await page.evaluate(() => { (window as any).__cut = true; }); await context.setOffline(false); await page.reload();
  await expect(page.getByTestId('v6-today')).toBeVisible(); await expect.poll(() => saves(page)).toEqual(['Late One']); await expect.poll(() => onPhone(page)).toBe('');
});
test('one name is refused later: the others are saved, and that one is back in the box with the reason', async ({ page, context }) => {
  await start(page); await button(page, /^(\+ )?Add students$/).click(); await context.setOffline(true); await names(page).fill('Aarav\nMirа\nOm'); await button(page, 'Add these students').click(); await page.evaluate(() => { (window as any).__no = { save_student_profile: { 'Mirа': '22023' } }; }); await context.setOffline(false);
  await expect(page.getByTestId('v6-refused')).toContainText('Some students were not saved'); await button(page, 'See the names').click(); await expect(names(page)).toHaveValue('Mirа'); await expect(page.getByText('1 name could not be saved. Check it and try again.', { exact: true })).toBeVisible(); expect(await saves(page)).toEqual(['Aarav', 'Om']); expect(await onPhone(page)).toBe('');
});
test('someone who may no longer add students: told so, and no name stays', async ({ page, context }) => {
  await start(page); await button(page, /^(\+ )?Add students$/).click(); await context.setOffline(true); await names(page).fill('Zebulon'); await button(page, 'Add these students').click(); await expect.poll(() => onPhone(page)).toContain('Zebulon'); await page.evaluate(() => { (window as any).__no = { save_student_profile: '42501' }; }); await context.setOffline(false);
  await expect(page.getByTestId('v6-refused')).toContainText('The academy’s owner adds the students'); expect(await onPhone(page)).not.toContain('Zebulon');
});
test('signing out while names wait asks first, then leaves no name', async ({ page, context }) => {
  await start(page); await button(page, /^(\+ )?Add students$/).click(); await context.setOffline(true); await names(page).fill('Zebulon'); await button(page, 'Add these students').click(); await expect(page.getByText(KEPT)).toBeVisible(); await signOut(page); await out(page); expect(await onPhone(page)).toBe('');
});

const toPrep = async (page: Page) => { await classes.toClass(page); await page.getByText('Make it your own', { exact: true }).click(); await expect(page.getByTestId('v6-prep')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const plan = (page: Page) => page.getByLabel('Your plan', { exact: true });
test('a plan written without a connection is shown as mine, and saved once when it returns', async ({ page, context }) => {
  await classes.open(page); await real(page); await toPrep(page); await context.setOffline(true); await plan(page).fill('Leaf rubbings'); await classes.press(page, 'Save my plan'); await expect(page.getByText(KEPT)).toBeVisible(); await expect(page.getByText(PROMISE)).toBeVisible();
  await classes.press(page, 'Back', 'class'); await page.getByText('Make it your own', { exact: true }).click(); await expect(plan(page)).toHaveValue('Leaf rubbings'); await plan(page).fill('Leaf rubbings outside'); await classes.press(page, 'Save my plan');
  await context.setOffline(false); await expect(page.getByText('Plan saved. It’s yours')).toBeVisible(); const all = await classes.sent(page, 'save_session_plan'); expect(all).toHaveLength(1); expect(all[0].plan.own).toBe('Leaf rubbings outside'); expect(await onPhone(page)).toBe('');
});
test('the plan was changed on another phone meanwhile: that one stays, and my words are there to save again', async ({ page, context }) => {
  await classes.open(page); await real(page); await toPrep(page); await context.setOffline(true); await plan(page).fill('My words'); await classes.press(page, 'Save my plan'); await expect(page.getByText(KEPT)).toBeVisible(); await classes.press(page, 'Back', 'class');
  await page.evaluate(() => { (window as any).__data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 4, plan: { pack: 'drawing', stages: [], own: 'Other phone' }, source_plan_id: null }]; }); await context.setOffline(false);
  await expect(page.getByTestId('v6-refused')).toContainText('Your plan was not saved'); expect(await classes.sent(page, 'save_session_plan')).toEqual([]);
  await classes.press(page, 'Open my plan', 'prep'); await expect(plan(page)).toHaveValue('My words'); await classes.press(page, 'Save my plan'); await expect(page.getByText('Plan saved. It’s yours')).toBeVisible(); expect((await classes.sent(page, 'save_session_plan')).map(s => s.plan.own)).toEqual(['My words']); expect(await onPhone(page)).toBe('');
});
test('typing while the connection comes back: my words stay, and the plan of another phone is not saved over unseen', async ({ page, context }) => {
  await classes.open(page); await real(page); await toPrep(page); await context.setOffline(true); await plan(page).fill('My words'); await page.evaluate(() => { (window as any).__data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 4, plan: { pack: 'drawing', stages: [], own: 'Other phone' }, source_plan_id: null }]; });
  const asked = page.evaluate(() => new Promise<void>(done => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { const r = await inner(i, o); if (String(i?.url ?? i).includes('/session_plans')) done(); return r; }; })); await context.setOffline(false); await asked; await page.waitForTimeout(300);
  await expect(plan(page)).toHaveValue('My words'); await classes.press(page, 'Save my plan'); await expect(page.getByText('It could not be saved over the plan that is there now. Your words are kept.')).toBeVisible(); expect(await classes.sent(page, 'save_session_plan')).toEqual([]); await expect(plan(page)).toHaveValue('My words');
  await classes.press(page, 'Save my plan'); await expect(page.getByText('Plan saved. It’s yours')).toBeVisible(); expect(await classes.sent(page, 'save_session_plan')).toHaveLength(1);
});

test('refused while Prepare is still open: told there, and the words stay in the box', async ({ page, context }) => {
  await classes.open(page); await real(page); await toPrep(page); await context.setOffline(true); await plan(page).fill('My words'); await classes.press(page, 'Save my plan'); await page.evaluate(() => { (window as any).__no = { save_session_plan: '42501' }; }); await context.setOffline(false);
  await expect(page.getByTestId('v6-refused')).toContainText('Your plan was not saved'); await classes.press(page, 'OK'); await expect(page.getByTestId('v6-refused')).toHaveCount(0); await expect(plan(page)).toHaveValue('My words');
});

const write = async (page: Page) => { await signIn(page, SUBJECTS[0]); await real(page); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await button(page, 'Aarav').click(); await page.getByLabel('Write feedback', { exact: true }).fill('Aarav drew a cat'); };
test('half-written feedback survives a reload and is never sent by itself', async ({ page }) => {
  await write(page); await expect.poll(() => onPhone(page)).toContain('Aarav drew a cat'); await page.reload(); await expect(page.getByTestId('v6-today')).toBeVisible(); await tab(page, 'Feedback'); await expect(page.getByLabel('Write feedback', { exact: true })).toHaveValue('Aarav drew a cat'); expect(await sent(page)).toEqual([]);
});
test('approving without a connection says it was not sent and promises nothing; the coach sends it, and then it is off the phone', async ({ page, context }) => {
  await write(page); await button(page, 'Preview message').click(); await context.setOffline(true); await expect(page.getByText('📡 You’re offline. Nothing goes to parents until you are online and tap again.', { exact: true })).toBeVisible(); await expect(page.getByText(PROMISE)).toHaveCount(0);
  await button(page, 'Approve and send').click(); await expect(button(page, 'Approve and send')).toBeEnabled(); await context.setOffline(false); await page.waitForTimeout(1500); expect(await sent(page, 'save_observation')).toEqual([]); expect(await onPhone(page)).toContain('Aarav drew a cat');
  await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect(await sent(page, 'save_observation')).toHaveLength(1); await expect.poll(() => onPhone(page)).toBe('');
});
test('signing out with half-written feedback asks first, then leaves no word of it', async ({ page }) => { await write(page); await signOut(page); await out(page); expect(await onPhone(page)).toBe(''); });

/** Opens the app again with no answer from the service, as in a hall without signal; `stored` changes the kept sign-in first. */
const again = async (page: Page, stored: 'old' | 'none') => {
  await page.evaluate(how => { for (const area of [sessionStorage, localStorage]) for (const k of Object.keys(area)) if (/^sb-.*auth-token/.test(k)) { if (how === 'none') area.removeItem(k); else { const was = area.getItem(k)!, old = was.replace(/%22expires_at%22%3A\d+/, '%22expires_at%22%3A1000').replace(/\\"expires_at\\":\d+/, '\\"expires_at\\":1000'); /* in pieces, or as one entry where the tabs share it */ if (old !== was) { area.setItem(k, old); (window as any).__aged = true; } } } }, stored);
  if (stored === 'old') expect(await page.evaluate(() => (window as any).__aged)).toBe(true);
  await page.addInitScript(() => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).includes('.supabase.co')) throw new TypeError('Failed to fetch'); return inner(i, o); }; }); await page.reload();
};
const keepAll = async (page: Page, context: import('@playwright/test').BrowserContext) => { await start(page, people(SUBJECTS[0])); await button(page, /^(\+ )?Add students$/).click(); await context.setOffline(true); await names(page).fill('Zebulon'); await button(page, 'Add these students').click(); await expect(page.getByText(KEPT)).toBeVisible();
  await page.evaluate(() => { (window as any).__cut = true; }); await context.setOffline(false); };
test('an old sign-in that cannot be renewed without a connection is not a sign-out: the names stay', async ({ page, context }) => {
  test.setTimeout(90_000); await keepAll(page, context); await again(page, 'old'); await expect(page.getByText(/Your session could not be restored/)).toBeVisible({ timeout: 60_000 }); await page.waitForTimeout(500); expect(await onPhone(page)).toContain('Zebulon');
});
test('no sign-in is stored any more: the names stay for their coach, unseen (S-46, QA-DEF-15068)', async ({ page, context }) => { await keepAll(page, context); await again(page, 'none'); await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible(); await page.waitForTimeout(500); expect(await onPhone(page)).toContain('Zebulon'); await expect(page.getByText('Zebulon')).toHaveCount(0); });
test('QA-DEF-15068: kept offline and the page closed: the same coach signs in and it is sent once', async ({ page, context }) => {
  test.setTimeout(90_000); await start(page, people(SUBJECTS[0])); await button(page, /^(\+ )?Add students$/).click(); await context.setOffline(true); await names(page).fill('Zebulon'); await button(page, 'Add these students').click(); await expect(page.getByText(KEPT)).toBeVisible();
  await page.close(); await context.setOffline(false); // the tab's own sign-in goes with it, as on the live address
  const back = await context.newPage(); if (SHARED) { back.setDefaultTimeout(4000); await signIn(back, SUBJECTS[0]).catch(() => undefined); await expect(back.getByTestId('v6-today')).toBeVisible(); back.setDefaultTimeout(0); } else await signIn(back, SUBJECTS[0]);
  await expect.poll(() => saves(back)).toEqual(['Zebulon']); await expect.poll(() => onPhone(back)).toBe(''); await back.waitForTimeout(500); expect(await saves(back)).toEqual(['Zebulon']);
});
