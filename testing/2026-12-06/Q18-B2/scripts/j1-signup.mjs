import { open, BASE, shot, texts, controls } from './lib.mjs';
const RUN = process.env.RUN || 'r1'; const email = `qa-q24-${RUN}-coach@example.test`; const pw = 'Fictional clay river lantern 2026';
const { browser, ctx, page, log } = await open();
await page.goto(BASE + '/coach/signup'); await page.getByRole('button', { name: 'Create account' }).waitFor({ timeout: 30000 });
// negative: empty submit
let authCalls = 0; page.on('request', r => { if (r.url().includes('/auth/v1/signup')) authCalls++; });
await page.getByRole('button', { name: 'Create account' }).click(); await page.waitForTimeout(1200);
console.log('EMPTY:', authCalls, await texts(page)); await shot(page, 'Q24-SU', '01-empty-submit');
// short password + mismatch
await page.getByRole('textbox', { name: 'Email address' }).fill(email);
await page.getByLabel('Password', { exact: true }).fill('short1');
await page.getByLabel('Confirm password').fill('short2');
await page.getByRole('button', { name: 'Create account' }).click(); await page.waitForTimeout(1200);
console.log('SHORT/MISMATCH:', authCalls, await texts(page)); await shot(page, 'Q24-SU', '02-short-mismatch');
await page.getByLabel('Password', { exact: true }).fill(pw); await page.getByLabel('Confirm password').fill(pw);
const t0 = Date.now();
await page.getByRole('button', { name: 'Create account' }).dblclick();
await page.waitForTimeout(8000);
console.log('SIGNUP calls', authCalls, 'ms', Date.now() - t0, page.url()); console.log(await texts(page)); console.log(await controls(page));
await shot(page, 'Q24-SU', '03-after-create');
await ctx.storageState({ path: `/home/claude/qa-q24/testing/2026-12-06/Q18-B2/logs/state-${RUN}.json` });
console.log(JSON.stringify(log)); await browser.close();
