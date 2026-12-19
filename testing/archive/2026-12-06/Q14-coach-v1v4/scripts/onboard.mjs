// Academy onboarding on a fresh fictional coach, then landing on Today. Saves storage state for later scripts.
import { open, BASE, shot, texts, controls, log } from './lib.mjs';
const EMAIL = process.env.EMAIL, PW = process.env.PW, RUN = process.env.RUNID;
const { browser, context, page, diag } = await open();
const rpc = [];
page.on('request', r => { if (/rest\/v1|functions\/v1/.test(r.url()) && r.method() !== 'GET') rpc.push(`${r.method()} ${r.url().replace(/^.*supabase.co/, '').replace(/\?.*/, '')}`); });
await page.goto(BASE);
await page.getByRole('textbox', { name: 'Email address' }).fill(EMAIL);
await page.getByLabel('Password', { exact: true }).fill(PW);
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.getByLabel('Your name').waitFor({ timeout: 20000 });
const create = page.getByRole('button', { name: 'Create my workspace' });
// empty
await create.click(); await page.waitForTimeout(1500);
console.log('== empty', (await texts(page)).slice(0, 600), rpc);
await shot(page, 'core-academy-onboarding-X-005', '01-empty');
// whitespace + 101 chars
await page.getByLabel('Your name').fill('   ');
await page.getByLabel('Academy name').fill('A'.repeat(101));
await create.click(); await page.waitForTimeout(1500);
console.log('== ws/101', (await texts(page)).slice(0, 600), rpc, 'len', (await page.getByLabel('Academy name').inputValue()).length);
await shot(page, 'core-academy-onboarding-X-006', '01-whitespace-101');
// probe string
await page.getByLabel('Your name').fill('Asha <script>alert(1)</script> Rao');
await page.getByLabel('Academy name').fill(`QA-${RUN}-Academy`);
rpc.length = 0;
const t0 = Date.now();
await create.dblclick();
await page.waitForTimeout(8000);
console.log('== created ms', Date.now() - t0, rpc);
await shot(page, 'core-academy-onboarding-X-002', '01-after-create');
console.log(await texts(page)); console.log((await controls(page)).join('\n'));
await context.storageState({ path: new URL(`./state-${RUN}.json`, import.meta.url).pathname });
console.log(JSON.stringify(diag, null, 1));
log({ script: 'onboard', run: RUN, rpc, diag });
await browser.close();
