// Q41 R2: kit notes failure/retry + load failure (long wait) + empty/spaces text; My Class Page offline / load failure / roster read failure;
// batch trial requests: forced failure + retry, double tap, lost response, two tabs. Password in-process only.
import crypto from 'node:crypto';
import { open, BASE, shot, texts, controls, sect, dump } from './lib.mjs';
const RUN = process.env.RUN || 'r4a';
const pw = crypto.randomBytes(18).toString('base64url') + 'Aa1!';
const email = `qa-q36-${RUN}-coach@example.test`;
const { browser, ctx, page, log } = await open();
const step = async (name, fn, p = page) => { try { await fn(); } catch (e) { console.log('STEP-ERR', name, e.message.slice(0, 250)); await shot(p, 'Q41-ERR', `${RUN}-${name}`).catch(() => {}); } };
async function signIn(p) {
  await p.goto(BASE); await p.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 40000 });
  await p.getByRole('textbox', { name: 'Email address' }).fill(email); await p.getByLabel('Password', { exact: true }).fill(pw);
  await p.getByRole('button', { name: 'Sign in', exact: true }).click(); await p.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await p.waitForTimeout(4000);
}
const kit = async (p = page) => sect(p, 'One-minute class close', 1400);
await page.goto(BASE + '/coach/signup'); await page.getByRole('button', { name: 'Create account' }).waitFor({ timeout: 40000 });
await page.getByRole('textbox', { name: 'Email address' }).fill(email); await page.getByLabel('Password', { exact: true }).fill(pw); await page.getByLabel('Confirm password').fill(pw);
await page.getByRole('button', { name: 'Create account' }).click(); await page.getByRole('button', { name: 'Create my workspace' }).waitFor({ timeout: 40000 });
await page.getByRole('textbox', { name: 'Your name' }).fill('Meera Test'); await page.getByRole('textbox', { name: 'Academy name' }).fill('Q41 Fictional Clay Studio ' + RUN);
await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(3000);
await page.getByRole('textbox', { name: 'Class name' }).fill('Q41 Pinch pots'); await page.getByRole('textbox', { name: 'Start time today' }).fill('21:30');
await page.getByLabel('Children names').fill('Kiara\nRia\nAarav\nEsha\nDev');
await page.getByRole('button', { name: 'Create my class' }).click(); await page.getByRole('button', { name: 'Save attendance to class' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(4000);
for (const [n, m] of [['Kiara', 'present'], ['Ria', 'present'], ['Aarav', 'present'], ['Esha', 'present'], ['Dev', 'absent']]) await page.getByRole('radio', { name: `${n}: ${m}` }).click();
await page.getByRole('button', { name: 'Save attendance to class' }).click(); await page.waitForTimeout(6000);
await step('kit-empty', async () => {
  const box = page.getByLabel('Class update text');
  for (const [tag, v] of [['empty', ''], ['spaces', '     '], ['template', 'Bring {item} on {day}.']]) { await box.fill(v); await page.waitForTimeout(400); console.log('KIT-TEXT', tag, 'preview disabled', await page.getByRole('button', { name: 'Preview update' }).isDisabled(), '=>', (await kit()).slice(900, 1250)); await shot(page, 'coach-plus-class-share-X-003', `1-${tag}`); }
});
await step('kit-notes', async () => {
  await page.getByRole('button', { name: 'Aarav: Joined in' }).click(); await page.getByRole('button', { name: 'Esha: Focused well' }).click();
  let n = 0; await page.route(/rpc\/save_observation/, r => { if (n++ < 2) return r.fulfill({ status: 500, body: '{"message":"forced by QA"}' }); return r.continue(); });
  await page.getByRole('button', { name: 'Save notes' }).click(); await page.waitForTimeout(5000);
  console.log('NOTES-FAIL =>', (await kit()).slice(250, 1000)); await shot(page, 'coach-plus-class-share-X-012', '01-forced-failure');
  console.log('taps kept?', await page.getByRole('button', { name: 'Aarav: Joined in' }).getAttribute('aria-pressed'));
  await page.unroute(/rpc\/save_observation/);
  const w0 = log.writes.length; await page.getByRole('button', { name: 'Save notes' }).dblclick(); await page.waitForTimeout(6000);
  console.log('NOTES-RETRY writes', JSON.stringify(log.writes.slice(w0))); console.log('NOTES-RETRY =>', (await kit()).slice(250, 1000)); await shot(page, 'coach-plus-class-share-X-010', '01-after-double-tap-retry');
});
await step('spot-after-notes', async () => { await page.getByRole('tab', { name: 'Today' }).click(); await page.waitForTimeout(6000); console.log('SPOT-AFTER-NOTES =>', await sect(page, 'Spotlight today', 300)); await shot(page, 'coach-spotlight-X-002', '03-after-two-notes'); });
await step('kit-loadfail', async () => {
  await page.route(/rest\/v1\/observations/, r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
  await page.getByRole('button', { name: 'Run one-minute class' }).click(); await page.waitForTimeout(20000);
  console.log('KIT-FAIL-20s =>', (await kit()).slice(0, 600)); await shot(page, 'coach-plus-class-share-X-015', '01-notes-load-fails-20s');
  await page.unroute(/rest\/v1\/observations/);
});
// My Class Page (unverified coach)
const cp = async () => sect(page, 'My Class Page', 1500);
const good = { 'Activity': 'Clay modelling', 'About your classes': 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.', 'Age group': '4 to 7', 'Area or city': 'Baner, Pune', 'Price note': 'Fictional 1500 per month' };
await step('cp-open', async () => { await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'My Class Page', exact: true }).click(); await page.getByRole('button', { name: 'Save draft' }).waitFor({ timeout: 30000 }); for (const [k, v] of Object.entries(good)) await page.getByLabel(k, { exact: true }).fill(v); console.log(await controls(page)); });
await step('cp-offline', async () => {
  await ctx.setOffline(true); await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForTimeout(4000);
  console.log('CP-OFFLINE =>', await cp()); console.log('kept', await page.getByLabel('Activity', { exact: true }).inputValue()); await shot(page, 'coach-plus-coach-page-X-030', '01-offline-save');
  await ctx.setOffline(false); await page.waitForTimeout(1500); const w0 = log.writes.length;
  await page.getByRole('button', { name: 'Save draft' }).dblclick(); await page.waitForTimeout(5000);
  console.log('CP-RETRY writes', JSON.stringify(log.writes.slice(w0))); console.log('CP-RETRY =>', (await cp()).slice(0, 900)); await shot(page, 'coach-plus-coach-page-X-030', '02-online-retry');
});
await step('cp-roster-fail', async () => {
  await page.route(/rest\/v1\/students/, r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
  await page.getByLabel('About your classes', { exact: true }).fill('Pinch pots and clay play for ages 4 to 7, gentle and slow pace.');
  const w0 = log.writes.length; await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForTimeout(5000);
  console.log('CP-ROSTER-FAIL writes', JSON.stringify(log.writes.slice(w0))); console.log('CP-ROSTER-FAIL =>', (await cp()).slice(0, 900)); await shot(page, 'coach-plus-coach-page-X-057', '01-roster-read-fails');
  await page.unroute(/rest\/v1\/students/);
});
await step('cp-loadfail', async () => {
  await page.route(/rest\/v1\/coach_pages|rpc\/get_coach_page|rest\/v1\/provider_profiles/, r => r.request().method() === 'GET' || /get_/.test(r.request().url()) ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
  await page.getByRole('tab', { name: 'Today' }).click(); await page.waitForTimeout(2000);
  await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'My Class Page', exact: true }).click(); await page.waitForTimeout(12000);
  console.log('CP-LOADFAIL =>', await cp()); console.log(await controls(page)); await shot(page, 'coach-plus-coach-page-X-033', '01-load-fails');
  await page.unroute(/rest\/v1\/coach_pages|rpc\/get_coach_page|rest\/v1\/provider_profiles/);
});
// Batch trial requests
const tr = async (p = page) => sect(p, 'Trial requests', 1200);
const toBatch = async (p) => { await p.getByRole('tab', { name: 'Students' }).click(); await p.waitForTimeout(4000); await p.getByRole('button', { name: 'Batches', exact: true }).click(); await p.waitForTimeout(3000); await p.getByRole('button', { name: /Open batch Q41 Pinch pots/ }).click(); await p.waitForTimeout(5000); };
const fill = async (p, n, ph, o) => { const add = p.getByRole('button', { name: 'Add a trial request' }); if (await add.count()) { await add.click(); await p.waitForTimeout(600); } await p.getByLabel('Trial child name').fill(n); await p.getByLabel('Trial guardian phone').fill(ph); await p.getByLabel('Trial note').fill(o); };
await step('tr-open', async () => { await toBatch(page); console.log('TR-0 =>', await tr()); await shot(page, 'trial-requests-X-001', '01-batch-trials'); });
await step('tr-fail-retry', async () => {
  await fill(page, 'Ishita Test', '9000000202', 'Age 7');
  let n = 0; await page.route(/rpc\/log_trial_request/, r => { if (n++ === 0) return r.fulfill({ status: 500, body: '{"message":"forced by QA"}' }); return r.continue(); });
  await page.getByRole('button', { name: 'Save trial request' }).click(); await page.waitForTimeout(4000);
  console.log('TR-FAIL =>', await tr()); console.log('kept', await page.getByLabel('Trial child name').inputValue().catch(() => 'gone')); await shot(page, 'trial-requests-X-012', '01-forced-failure');
  const w0 = log.writes.length; await page.getByRole('button', { name: 'Save trial request' }).dblclick(); await page.waitForTimeout(5000);
  console.log('TR-RETRY writes', JSON.stringify(log.writes.slice(w0))); console.log('TR-RETRY =>', await tr()); await shot(page, 'trial-requests-X-010', '01-after-double-tap-retry');
  await page.unroute(/rpc\/log_trial_request/);
});
await step('tr-lost-response', async () => {
  await fill(page, 'Rohan Test', '9000000203', 'Age 6');
  let n = 0; await page.route(/rpc\/log_trial_request/, async r => { if (n++ === 0) { const resp = await r.fetch(); console.log('server answered', resp.status()); return r.abort('failed'); } return r.continue(); });
  await page.getByRole('button', { name: 'Save trial request' }).click(); await page.waitForTimeout(5000);
  console.log('TR-LOST =>', await tr()); await shot(page, 'trial-requests-X-013', '01-response-lost');
  await page.unroute(/rpc\/log_trial_request/);
  const sv = page.getByRole('button', { name: 'Save trial request' }); if (await sv.count()) { await sv.click(); await page.waitForTimeout(5000); }
  console.log('TR-LOST-RETRY =>', await tr()); await shot(page, 'trial-requests-X-013', '02-after-retry');
});
await step('tr-loadfail', async () => {
  await page.route(/rest\/v1\/trial_requests/, r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
  await page.reload(); await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(3000); await toBatch(page); await page.waitForTimeout(4000);
  console.log('TR-LOADFAIL =>', await tr()); await shot(page, 'trial-requests-X-015', '01-load-fails');
  await page.unroute(/rest\/v1\/trial_requests/);
});
// two tabs: decide the same request in both
const B = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const p2 = await B.newPage();
await step('tr-two-tabs', async () => {
  await signIn(p2); await toBatch(p2); await page.reload(); await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(3000); await toBatch(page);
  console.log('TAB1 btns', (await controls(page)).match(/button:(Accept|Decline|Propose|Waitlist)[^;]*/g)?.slice(0, 8));
  await Promise.all([page.getByRole('button', { name: /^Decline Ishita Test/ }).first().click(), p2.getByRole('button', { name: /^Accept Ishita Test/ }).first().click()]);
  await page.waitForTimeout(6000);
  console.log('TAB1 =>', await tr()); console.log('TAB2 =>', await tr(p2)); await shot(page, 'trial-requests-X-016', '01-tab1-decline'); await shot(p2, 'trial-requests-X-016', '02-tab2-accept');
  await page.reload(); await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(3000); await toBatch(page); console.log('TAB1 RELOAD =>', await tr()); await shot(page, 'trial-requests-X-016', '03-after-reload');
}, p2);
dump(log); await browser.close();
