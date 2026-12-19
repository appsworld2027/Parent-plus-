import { open, BASE, shot, texts } from './lib.mjs';
const o = await open(); const { page, context } = o;
let calls = []; page.on('request', r => { if (r.url().includes('/auth/v1/signup')) calls.push(r.method()); });
const go = async () => { await page.goto(BASE); await page.getByRole('button', { name: 'Create an account', exact: true }).click(); await page.getByLabel('Confirm password').waitFor(); };
const E = () => page.getByRole('textbox', { name: 'Email address' }), P = () => page.getByLabel('Password', { exact: true }), C = () => page.getByLabel('Confirm password'), B = () => page.getByRole('button', { name: 'Create account', exact: true });
const msg = async () => [...new Set((await texts(page)).split('\n').filter(l => /Enter|Choose|match|bytes|could not|Reference/.test(l)))].slice(0, 3);
async function t(id, step, e, p, c = p) { await go(); calls = []; await E().fill(e); await P().fill(p); await C().fill(c); await B().click(); await page.waitForTimeout(2000); console.log(id, step, JSON.stringify(e), p.length, '->', JSON.stringify(await msg()), 'signup calls', calls.length, 'kept', (await E().inputValue()) === e); await shot(page, id, step); }
let i = 1; for (const e of ['', 'coach01', 'coach01@', 'coach 01@example.test', '@example.test']) await t('login-signup-password-rules-X-015', `0${i++}-invalid-email`, e, 'river lamp orange chair');
await t('login-signup-password-rules-X-019', '01-empty-password', 'qa-coach-q14x@example.test', '');
await t('login-signup-password-rules-X-019', '02-14-chars', 'qa-coach-q14x@example.test', 'abcdefghijklmn');
await t('login-signup-password-rules-X-019', '03-mismatch', 'qa-coach-q14x@example.test', 'river lamp orange chair', 'river lamp orange chairs');
await t('login-signup-password-rules-X-019', '04-73-bytes', 'qa-coach-q14x@example.test', 'a'.repeat(73));
await t('login-signup-password-rules-X-019', '05-hindi-25-chars-75-bytes', 'qa-coach-q14x@example.test', 'नदीदीपकमेज़शांतनदीदीपकमेज़शा'.slice(0, 25));
await t('login-signup-password-rules-X-018', '01-sql-probe-email', "' OR '1'='1", 'river lamp orange chair');
await t('login-signup-password-rules-X-018', '02-script-probe-email', '<script>alert(1)</script>@example.test', 'river lamp orange chair');
// keyboard Enter on sign-up
await go(); calls = []; await E().fill('qa-coach-q14x@example.test'); await P().fill('abcdefghijklmno'); await C().fill('abcdefghijklmno'); await C().press('Enter'); await page.waitForTimeout(2500);
console.log('X-036 Enter in confirm field -> signup calls', calls.length); await shot(page, 'login-signup-password-rules-X-036', '01-enter-does-not-submit');
// offline
await go(); calls = []; await E().fill('qa-coach-q14d-d@example.test'); await P().fill('quiet river lamp table'); await C().fill('quiet river lamp table');
await context.setOffline(true); await B().click(); await page.waitForTimeout(4000);
console.log('X-030 offline ->', JSON.stringify(await msg()), 'kept', await E().inputValue(), (await P().inputValue()).length, (await C().inputValue()).length); await shot(page, 'login-signup-password-rules-X-030', '01-offline');
await context.setOffline(false); calls = []; await B().dblclick(); await page.waitForTimeout(6000);
console.log('X-030/X-028 online retry double tap -> signup calls', calls.length, 'setup?', await page.getByLabel('Your name').count()); await shot(page, 'login-signup-password-rules-X-028', '01-double-tap-after-reconnect');
await o.browser.close();
