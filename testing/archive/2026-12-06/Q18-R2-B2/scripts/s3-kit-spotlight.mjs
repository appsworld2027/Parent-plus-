// Q41 R2: one account end to end: quick start -> attendance -> one-minute class close kit (invalid text, preview/cancel, double tap, forced failures)
// -> Spotlight on Today -> reload / second tab / sign out and in -> device time zone. Password in-process only.
import crypto from 'node:crypto';
import { open, BASE, shot, texts, controls, sect, dump } from './lib.mjs';
const RUN = process.env.RUN || 'r3a';
const pw = crypto.randomBytes(18).toString('base64url') + 'Aa1!';
const email = `qa-q36-${RUN}-coach@example.test`;
const { browser, ctx, page, log } = await open();
const step = async (name, fn, p = page) => { try { await fn(); } catch (e) { console.log('STEP-ERR', name, e.message.slice(0, 300)); await shot(p, 'Q41-ERR', `${RUN}-${name}`).catch(() => {}); } };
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
console.log('LANDED =>', (await texts(page)).slice(0, 600)); await shot(page, 'quick-start-safety-card-X-017', '00-landed-on-attendance');
// Spotlight before any note (X-002)
await step('attendance', async () => {
  for (const [n, m] of [['Kiara', 'present'], ['Ria', 'present'], ['Aarav', 'present'], ['Esha', 'present'], ['Dev', 'absent']]) await page.getByRole('radio', { name: `${n}: ${m}` }).click();
  await page.getByRole('button', { name: 'Save attendance to class' }).click(); await page.waitForTimeout(6000);
  console.log('KIT-0 =>', await kit()); console.log(await controls(page)); await shot(page, 'coach-plus-class-share-X-001', '01-kit-open');
});
// X-003 invalid update texts
await step('kit-invalid', async () => {
  const box = page.getByLabel('Class update text');
  for (const [tag, v] of [['child-name', 'Ria made a lovely pot today.'], ['phone', 'Call 98765 43210 for the next class.'], ['too-long', 'a'.repeat(501)]]) {
    await box.fill(v); await page.waitForTimeout(500);
    const dis = await page.getByRole('button', { name: 'Preview update' }).isDisabled().catch(() => 'n/a');
    console.log('INVALID', tag, 'preview disabled', dis, '=>', (await kit()).slice(500, 1300)); await shot(page, 'coach-plus-class-share-X-003', `0-${tag}`);
  }
});
// X-018 / X-002: draft, preview, edit (cancel), preview again; nothing sent
await step('kit-preview', async () => {
  const w0 = log.writes.length;
  await page.getByRole('button', { name: 'Topic: Warm-up' }).click().catch(() => console.log('no topic btn'));
  await page.getByRole('button', { name: 'Draft update' }).click(); await page.waitForTimeout(2500);
  console.log('DRAFT =>', (await kit()).slice(400, 1400)); await shot(page, 'coach-plus-class-share-X-002', '01-draft');
  await page.getByRole('button', { name: 'Preview update' }).click(); await page.waitForTimeout(1000); await shot(page, 'coach-plus-class-share-X-002', '02-preview');
  console.log('PREVIEW =>', (await kit()).slice(600, 1500));
  await page.getByLabel('Class update text').fill('We practised pinch pots and warm-up games today.'); await page.waitForTimeout(500);
  console.log('AFTER EDIT preview visible?', await page.getByLabel('Update preview text').count()); await shot(page, 'coach-plus-class-share-X-018', '01-edit-cancels-preview');
  await page.getByRole('button', { name: 'Preview update' }).click(); await page.waitForTimeout(800); await shot(page, 'coach-plus-class-share-X-018', '02-preview-again');
  console.log('writes during draft/preview', JSON.stringify(log.writes.slice(w0)));
});
// X-012 forced failure on note save, then X-010 double tap retry
await step('kit-notes', async () => {
  await page.getByRole('button', { name: /^Kiara: Joined in/ }).click(); await page.getByRole('button', { name: /^Ria: Focused well/ }).click();
  let n = 0; await page.route(/rpc\/save_observation/, r => { if (n++ < 2) return r.fulfill({ status: 500, body: '{"message":"forced by QA"}' }); return r.continue(); });
  await page.getByRole('button', { name: 'Save notes' }).click(); await page.waitForTimeout(4000);
  console.log('NOTES-FAIL =>', (await kit()).slice(0, 1200)); await shot(page, 'coach-plus-class-share-X-012', '01-forced-failure');
  await page.unroute(/rpc\/save_observation/);
  const w0 = log.writes.length; await page.getByRole('button', { name: 'Save notes' }).dblclick(); await page.waitForTimeout(5000);
  console.log('NOTES-RETRY writes', JSON.stringify(log.writes.slice(w0))); console.log('NOTES-RETRY =>', (await kit()).slice(0, 1000)); await shot(page, 'coach-plus-class-share-X-010', '01-after-double-tap-retry');
});
// Spotlight after notes (X-002 order) + X-008 load failure
await step('spot-after', async () => {
  await page.getByRole('tab', { name: 'Today' }).click(); await page.waitForTimeout(5000);
  console.log('SPOT-1 =>', await sect(page, 'Spotlight today', 500)); await shot(page, 'coach-spotlight-X-002', '02-today-after-notes');
  const row = page.getByRole('button', { name: /Aarav|Esha/ }).first(); console.log('spot row label', await row.getAttribute('aria-label').catch(() => '?'));
});
// X-015 kit notes load fails (reopen class with notes read failing)
await step('kit-loadfail', async () => {
  await page.route(/rest\/v1\/(observations|class_observations|student_observations)/, r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
  await page.reload(); await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(15000);
  console.log('SPOT-FAIL =>', await sect(page, 'Spotlight', 400)); await shot(page, 'coach-spotlight-X-008', '01-notes-load-fails');
  await page.getByRole('button', { name: 'Run one-minute class' }).click(); await page.waitForTimeout(6000);
  console.log('KIT-FAIL =>', (await kit()).slice(0, 700)); await shot(page, 'coach-plus-class-share-X-015', '01-notes-load-fails');
  await page.unroute(/rest\/v1\/(observations|class_observations|student_observations)/);
  await page.getByRole('tab', { name: 'Today' }).click(); await page.waitForTimeout(6000); console.log('SPOT-RECOVER =>', await sect(page, 'Spotlight', 300));
});
// X-006/X-017: second tab signed in separately, then sign out and in
const B = await ctx.browser().newContext({ viewport: { width: 1280, height: 800 } }); const p2 = await B.newPage();
await step('second-device', async () => {
  await signIn(p2); console.log('DEV2 SPOT =>', await sect(p2, 'Spotlight today', 400)); console.log('DEV2 classes =>', await sect(p2, 'Today’s classes', 200)); await shot(p2, 'coach-spotlight-X-006', '01-second-device-1280');
  await p2.getByRole('tab', { name: 'Schedule' }).click(); await p2.waitForTimeout(4000); console.log('DEV2 SCHED =>', await sect(p2, 'Sun, 6 Dec | Q', 300)); await shot(p2, 'quick-start-safety-card-X-017', '01-second-device-schedule');
}, p2);
await step('fresh-signin', async () => { const C = await ctx.browser().newContext({ viewport: { width: 390, height: 844 } }); const p4 = await C.newPage(); await signIn(p4); console.log('RE-SIGNIN SPOT =>', await sect(p4, 'Spotlight today', 400)); await shot(p4, 'coach-spotlight-X-006', '02-fresh-sign-in'); await C.close(); });
// X-019/X-010/X-026: device in another time zone (UTC+14, already 7 Dec there)
const K = await ctx.browser().newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Pacific/Kiritimati' }); const p3 = await K.newPage();
await step('tz', async () => {
  await signIn(p3); console.log('TZ device date', await p3.evaluate(() => new Date().toString()));
  console.log('TZ TODAY =>', (await texts(p3)).slice(0, 300)); console.log('TZ SPOT =>', await sect(p3, 'Spotlight today', 300)); console.log('TZ classes =>', await sect(p3, 'Today’s classes', 120));
  await shot(p3, 'coach-spotlight-X-010', '01-device-utc14'); await shot(p3, 'quick-start-safety-card-X-026', '01-device-utc14-today');
  await p3.getByRole('button', { name: 'Run one-minute class' }).click(); await p3.waitForTimeout(6000);
  console.log('TZ KIT =>', (await kit(p3)).slice(0, 400)); await shot(p3, 'coach-plus-class-share-X-019', '01-device-utc14-kit');
}, p3);
dump(log); await browser.close();
