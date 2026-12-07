// Q41 R2: quick start (fault + retry + double tap), attendance, one-minute class close kit, Spotlight, two tabs, sign out/in.
import crypto from 'node:crypto';
import { open, BASE, shot, texts, controls, sect, dump } from './lib.mjs';
const RUN = process.env.RUN || 'r2c';
const pw = crypto.randomBytes(18).toString('base64url') + 'Aa1!'; // in-process only
const email = `qa-q36-${RUN}-coach@example.test`;
const { browser, ctx, page, log } = await open();
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log('STEP-ERR', name, e.message.slice(0, 300)); await shot(page, 'Q41-ERR', `${RUN}-${name}`).catch(() => {}); } };
async function signIn(p) {
  await p.goto(BASE); await p.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 40000 });
  await p.getByRole('textbox', { name: 'Email address' }).fill(email); await p.getByLabel('Password', { exact: true }).fill(pw);
  await p.getByRole('button', { name: 'Sign in', exact: true }).click(); await p.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await p.waitForTimeout(3000);
}
await page.goto(BASE + '/coach/signup'); await page.getByRole('button', { name: 'Create account' }).waitFor({ timeout: 40000 });
await page.getByRole('textbox', { name: 'Email address' }).fill(email); await page.getByLabel('Password', { exact: true }).fill(pw); await page.getByLabel('Confirm password').fill(pw);
await page.getByRole('button', { name: 'Create account' }).click(); await page.getByRole('button', { name: 'Create my workspace' }).waitFor({ timeout: 40000 });
await page.getByRole('textbox', { name: 'Your name' }).fill('Meera Test'); await page.getByRole('textbox', { name: 'Academy name' }).fill('Q41 Fictional Clay Studio ' + RUN);
await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(3000);
const card = async () => sect(page, 'Start with one class', 700);
const btn = page.getByRole('button', { name: 'Create my class' });
await step('qs-fill', async () => {
  await page.getByRole('textbox', { name: 'Class name' }).fill('Q41 Pinch pots');
  await page.getByRole('textbox', { name: 'Start time today' }).fill('22:30');
  await page.getByLabel('Children names').fill('Kiara\nRia\nAarav\nEsha\nDev');
  await shot(page, 'quick-start-safety-card-X-021', '00-filled');
});
// X-021: server error on the first write of quick start
await step('qs-fault', async () => {
  let n = 0; await page.route(/\/rest\/v1\//, r => { if (r.request().method() !== 'GET' && n === 0 && !/get_|list_|sweep|my_staff/.test(r.request().url())) { n++; console.log('FORCED 500 on', r.request().url().split('/v1/')[1].slice(0, 60)); return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"forced by QA"}' }); } return r.continue(); });
  await btn.click(); await page.waitForTimeout(8000);
  console.log('QS-FAULT =>', await card()); await shot(page, 'quick-start-safety-card-X-021', '01-forced-error');
  console.log('kept?', await page.getByRole('textbox', { name: 'Class name' }).inputValue().catch(() => 'gone'));
  await page.unroute(/\/rest\/v1\//);
});
await step('qs-retry', async () => {
  const w0 = log.writes.length; const t0 = Date.now();
  await page.getByRole('button', { name: /Create my class|Try again|Finish/ }).first().dblclick(); await page.waitForTimeout(12000);
  console.log('QS-RETRY ms', Date.now() - t0, 'writes', JSON.stringify(log.writes.slice(w0)));
  console.log('AFTER =>', (await texts(page)).slice(0, 1500)); await shot(page, 'quick-start-safety-card-X-021', '02-after-retry');
});
await step('attendance', async () => {
  console.log(await controls(page));
  console.log('ATT-CONTROLS'); for (const n of ['Kiara', 'Ria', 'Aarav']) { const b = page.getByRole('button', { name: new RegExp(`^(Mark )?${n}.*present|Present.*${n}`, 'i') }); if (await b.count()) await b.first().click(); else console.log('no present btn', n); }
  const abs = page.getByRole('button', { name: /Dev.*absent|absent.*Dev/i }); if (await abs.count()) await abs.first().click();
  await shot(page, 'coach-plus-class-share-X-001', '00-attendance-marked');
  const sv = page.getByRole('button', { name: /^Save attendance|Save$/ }); console.log('save btns', await sv.count()); if (await sv.count()) { await sv.first().click(); await page.waitForTimeout(6000); }
  console.log('AFTER SAVE =>', (await texts(page)).slice(0, 2500)); await shot(page, 'coach-plus-class-share-X-001', '01-kit-open');
});
dump(log);
console.log('STOPPED-HERE for inspection'); await browser.close();
