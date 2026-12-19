// Q41 R2: kit notes failure/retry + load failure (long wait) + empty/spaces text; My Class Page offline / load failure / roster read failure;
// batch trial requests: forced failure + retry, double tap, lost response, two tabs. Password in-process only.
import crypto from 'node:crypto';
import { open, BASE, shot, texts, controls, sect, dump } from './lib.mjs';
const RUN = process.env.RUN || 'r5a'; // focused rerun of the My Class Page probes with longer waits
const pw = crypto.randomBytes(18).toString('base64url') + 'Aa1!';
const email = `qa-q36-${RUN}-coach@example.test`;
const { browser, ctx, page, log } = await open();
const step = async (name, fn, p = page) => { try { await fn(); } catch (e) { console.log('STEP-ERR', name, e.message.slice(0, 250)); await shot(p, 'Q41-ERR', `${RUN}-${name}`).catch(() => {}); } };
async function signIn(p) {
  await p.goto(BASE); await p.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 40000 });
  await p.getByRole('textbox', { name: 'Email address' }).fill(email); await p.getByLabel('Password', { exact: true }).fill(pw);
  await p.getByRole('button', { name: 'Sign in', exact: true }).click(); await p.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await p.waitForTimeout(4000);
}
const kit0 = async (p = page) => sect(p, 'One-minute class close', 1400);
await page.goto(BASE + '/coach/signup'); await page.getByRole('button', { name: 'Create account' }).waitFor({ timeout: 40000 });
await page.getByRole('textbox', { name: 'Email address' }).fill(email); await page.getByLabel('Password', { exact: true }).fill(pw); await page.getByLabel('Confirm password').fill(pw);
await page.getByRole('button', { name: 'Create account' }).click(); await page.getByRole('button', { name: 'Create my workspace' }).waitFor({ timeout: 40000 });
await page.getByRole('textbox', { name: 'Your name' }).fill('Meera Test'); await page.getByRole('textbox', { name: 'Academy name' }).fill('Q41 Fictional Clay Studio ' + RUN);
await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(3000);
await page.getByRole('textbox', { name: 'Class name' }).fill('Q41 Pinch pots'); await page.getByRole('textbox', { name: 'Start time today' }).fill('21:30');
await page.getByLabel('Children names').fill('Kiara\nRia\nAarav\nEsha\nDev');
await page.getByRole('button', { name: 'Create my class' }).click(); await page.getByRole('button', { name: 'Save attendance to class' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(4000);
// My Class Page (unverified coach)
const cp = async () => sect(page, 'My Class Page', 1500);
const good = { 'Activity': 'Clay modelling', 'About your classes': 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.', 'Age group': '4 to 7', 'Area or city': 'Baner, Pune', 'Price note': 'Fictional 1500 per month' };
await step('cp-open', async () => { await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'My Class Page', exact: true }).click(); await page.getByRole('button', { name: 'Save draft' }).waitFor({ timeout: 30000 }); for (const [k, v] of Object.entries(good)) await page.getByLabel(k, { exact: true }).fill(v); console.log(await controls(page)); });
await step('cp-offline', async () => {
  await ctx.setOffline(true); await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForTimeout(25000);
  console.log('CP-OFFLINE =>', await cp()); console.log('kept', await page.getByLabel('Activity', { exact: true }).inputValue()); await shot(page, 'coach-plus-coach-page-X-030', '01-offline-save');
  await ctx.setOffline(false); await page.waitForTimeout(1500); const w0 = log.writes.length;
  await page.getByRole('button', { name: 'Save draft' }).dblclick(); await page.waitForTimeout(20000);
  console.log('CP-RETRY writes', JSON.stringify(log.writes.slice(w0))); console.log('CP-RETRY =>', (await cp()).slice(0, 900)); await shot(page, 'coach-plus-coach-page-X-030', '02-online-retry');
});
await step('cp-roster-fail', async () => {
  await page.route(/rest\/v1\/students/, r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
  await page.getByLabel('About your classes', { exact: true }).fill('Pinch pots and clay play for ages 4 to 7, gentle and slow pace.');
  const w0 = log.writes.length; await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForTimeout(20000);
  console.log('CP-ROSTER-FAIL writes', JSON.stringify(log.writes.slice(w0))); console.log('CP-ROSTER-FAIL =>', (await cp()).slice(0, 900)); await shot(page, 'coach-plus-coach-page-X-057', '01-roster-read-fails');
  await page.unroute(/rest\/v1\/students/);
});
await step('cp-loadfail', async () => {
  await page.route(/rest\/v1\/coach_pages|rpc\/get_coach_page|rest\/v1\/provider_profiles/, r => r.request().method() === 'GET' || /get_/.test(r.request().url()) ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
  await page.getByRole('tab', { name: 'Today' }).click(); await page.waitForTimeout(2000);
  await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'My Class Page', exact: true }).click(); await page.waitForTimeout(30000);
  console.log('CP-LOADFAIL =>', await cp()); console.log(await controls(page)); await shot(page, 'coach-plus-coach-page-X-033', '01-load-fails');
  await page.unroute(/rest\/v1\/coach_pages|rpc\/get_coach_page|rest\/v1\/provider_profiles/);
});
dump(log); await browser.close();
