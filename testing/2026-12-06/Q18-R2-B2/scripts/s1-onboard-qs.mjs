// Q41 R2: onboarding + quick start with fault injection (route abort/500), double tap, reload, second context.
import { open, BASE, shot, texts, controls, save, signUpCoach, sect, dump } from './lib.mjs';
const RUN = process.env.RUN || 'r2a';
const { browser, ctx, page, log } = await open();
const t0 = Date.now();
await signUpCoach(page, RUN, 'Q41 Fictional Clay Studio ' + RUN, 'Meera Test');
console.log('signup ms', Date.now() - t0);
// X-018 onboarding: server error on create_academy
let hits = 0;
await page.route('**/rest/v1/rpc/create_academy', r => { hits++; return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"forced by QA"}' }); });
await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.waitForTimeout(4000);
console.log('ONB-500 hits', hits, '=>', (await texts(page)).slice(0, 700));
console.log('kept name', await page.getByRole('textbox', { name: 'Academy name' }).inputValue().catch(() => 'gone'));
await shot(page, 'core-academy-onboarding-X-018', '01-server-error');
await page.unroute('**/rest/v1/rpc/create_academy');
await page.context().setOffline(true);
await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.waitForTimeout(3000);
console.log('ONB-offline =>', (await texts(page)).slice(0, 600)); await shot(page, 'core-academy-onboarding-X-018', '02-offline');
await page.context().setOffline(false); await page.waitForTimeout(1000);
// X-016 double tap on retry
const before = log.writes.length;
await page.getByRole('button', { name: 'Create my workspace' }).dblclick();
await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }).catch(() => console.log('NO TODAY'));
await page.waitForTimeout(3000);
console.log('writes after retry', log.writes.slice(before));
await shot(page, 'core-academy-onboarding-X-016', '01-after-double-tap');
console.log('TODAY =>', (await texts(page)).slice(0, 900));
await save(ctx, RUN);
// X-014 reload + second device
await page.reload(); await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await page.waitForTimeout(3000);
const head1 = (await texts(page)).slice(0, 200); console.log('RELOAD head', head1); await shot(page, 'core-academy-onboarding-X-014', '01-reload');
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, storageState: `/tmp/claude-0/s/934626150196/scratchpad/state/${RUN}.json` });
const p2 = await ctx2.newPage(); await p2.goto(BASE); await p2.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 40000 }); await p2.waitForTimeout(3000);
console.log('DEVICE2 head', (await texts(p2)).slice(0, 200)); await shot(p2, 'core-academy-onboarding-X-014', '02-second-device-1280');
// X-021: data load fails (academy/membership read) on reload
await p2.route(/rest\/v1\/(academy_members|academies|staff_roles|profiles)/, r => r.request().method() === 'GET' ? r.fulfill({ status: 503, body: '{}' }) : r.continue());
await p2.route(/rpc\/(my_staff_academy|staff_role)/, r => r.fulfill({ status: 503, body: '{}' }));
await p2.reload(); await p2.waitForTimeout(12000);
console.log('LOADFAIL =>', (await texts(p2)).slice(0, 700)); await shot(p2, 'core-academy-onboarding-X-021', '01-load-fails');
await ctx2.close();
dump(log); await browser.close();
