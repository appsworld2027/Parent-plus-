// Q19 SO-01: sign out, then Back and reload show no private data (account a1).
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const { browser, page } = await open();
await signIn(page, emailFor('a1'));
await page.getByRole('button', { name: 'Open support and diagnostics' }).click(); await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'Settings and account' }).click(); await page.waitForTimeout(1500);
await page.getByRole('button', { name: /^Sign out$/ }).first().click(); await page.waitForTimeout(1500);
if (/Remove drafts and sign out/.test(await text(page))) await page.getByRole('button', { name: 'Remove drafts and sign out' }).click();
await page.waitForTimeout(3000); console.log('OUT', (await text(page)).slice(0, 150));
await page.goBack().catch(() => {}); await page.waitForTimeout(2000); console.log('BACK url', page.url());
await page.goto(process.env.BASE || 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app'); await page.waitForTimeout(4000); await page.reload(); await page.waitForTimeout(4000);
const t = await text(page); console.log('RELOAD private?', /Q19 Fictional Studio|Aarav Test/.test(t), t.slice(0, 100));
await shot(page, 'login-signout-change-password-X-001', '01-after-signout-back-reload');
await browser.close();
