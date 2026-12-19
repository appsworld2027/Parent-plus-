import { open, BASE, shot, texts, controls, signIn, rpcLog } from './lib.mjs';
const RUN = process.env.RUN; const L = '/home/claude/qa-q24/testing/2026-12-06/Q18-B2/logs/';
const { browser, ctx, page, log } = await open(); rpcLog(page, log);
await signIn(page, 'qa-q24-'+RUN+'-coach@example.test');
await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'Profile and verification', exact: true }).click();
await page.getByRole('button', { name: 'Save profile' }).waitFor({ timeout: 30000 });
const body = async () => { const t = await texts(page); const i = t.indexOf('Documents'); return t.slice(i, i + 500); };
const fc = async (btn, file, tag) => { const [fch] = await Promise.all([page.waitForEvent('filechooser', { timeout: 15000 }), page.getByRole('button', { name: btn }).click()]); await fch.setFiles(file); await page.waitForTimeout(7000); console.log(tag, await body()); await shot(page, 'Q24-PV', tag); };
for (const [b, f, t] of [['Attach photo ID', 'not-an-image.png', '05-bad-file'], ['Attach photo ID', 'fictional-id.png', '06a-id'], ['Attach qualification', 'fictional-qual.pdf', '06b-qual']]) { try { await fc(b, L + f, t); } catch (e) { console.log('ERR', t, e.message.slice(0, 120)); } }
await page.getByRole('button', { name: 'Submit for review' }).dblclick(); await page.waitForTimeout(5000);
const t = await texts(page); const i = t.indexOf('Provider profile'); console.log('SUBMITTED', t.slice(i, i + 700)); await shot(page, 'Q24-PV', '07-submitted');
console.log(JSON.stringify(log)); await browser.close();
