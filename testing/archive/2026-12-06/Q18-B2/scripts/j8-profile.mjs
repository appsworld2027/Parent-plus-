import { open, BASE, shot, texts, controls, signIn, rpcLog } from './lib.mjs';
const RUN = process.env.RUN; const L = '/home/claude/qa-q24/testing/2026-12-06/Q18-B2/logs/';
const { browser, ctx, page, log } = await open(); rpcLog(page, log);
await signIn(page, 'qa-q24-'+RUN+'-coach@example.test');
const go = async it => { await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: it, exact: true }).click(); await page.waitForTimeout(7000); };
const body = async () => { const t = await texts(page); const i = t.indexOf('Provider profile'); return t.slice(i, i + 900); };
await go('Profile and verification'); await page.getByRole('button', { name: 'Save profile' }).waitFor({ timeout: 30000 }).catch(async()=>{ console.log('PROFILE-STUCK', (await body()).slice(0,300)); await shot(page,'Q24-PV','00-loading-stuck'); });
console.log(await controls(page));
await page.getByRole('button', { name: 'Save profile' }).click(); await page.waitForTimeout(1500);
//:', await body()); await shot(page, 'Q24-PV', '01-empty-save');
await page.getByRole('button', { name: 'Submit for review' }).click(); await page.waitForTimeout(1500);
//:', await body()); await shot(page, 'Q24-PV', '02-empty-submit');
const tb = n => page.getByRole('textbox', { name: n });
await page.getByLabel('Full name').fill('Meera Test'); await page.getByLabel('Phone number').fill('12345');
await page.getByLabel('About you').fill('Clay teacher for small children, slow and patient.'); await page.getByLabel('Sports you coach').fill('Clay modelling'); await page.getByLabel('Years of experience').fill('-3');
await page.getByRole('button', { name: 'Save profile' }).click(); await page.waitForTimeout(2000);
console.log('BAD PHONE/YEARS:', await body()); await shot(page, 'Q24-PV', '03-bad-phone-years');
await page.getByLabel('Phone number').fill('+91 90000 00024'); await page.getByRole('button', { name: 'Save profile' }).click(); await page.waitForTimeout(1500); console.log('PLUS91:', (await body()).slice(0,200)); await shot(page,'Q24-PV','03b-plus91-refused'); await page.getByLabel('Phone number').fill('9000000024'); await page.getByLabel('Years of experience').fill('6');
await page.getByRole('button', { name: 'Save profile' }).dblclick(); await page.waitForTimeout(3000);
console.log('SAVED:', await body()); await shot(page, 'Q24-PV', '04-saved');
// non-image as photo ID
const fc = async (btn, file) => { const [fch] = await Promise.all([page.waitForEvent('filechooser', { timeout: 8000 }), page.getByRole('button', { name: btn }).click()]); await fch.setFiles(file); await page.waitForTimeout(3000); };
try { await fc('Attach photo ID', L + 'not-an-image.png'); console.log('BADFILE:', await body()); await shot(page, 'Q24-PV', '05-bad-file'); } catch (e) { console.log('fc err', e.message.slice(0, 150)); }
try { await fc('Attach photo ID', L + 'fictional-id.png'); await fc('Attach qualification', L + 'fictional-qual.pdf'); console.log('FILES:', await body()); await shot(page, 'Q24-PV', '06-files'); } catch (e) { console.log('fc err', e.message.slice(0, 150)); }
await page.getByRole('button', { name: 'Submit for review' }).dblclick(); await page.waitForTimeout(4000);
console.log('SUBMITTED:', await body()); await shot(page, 'Q24-PV', '07-submitted');
console.log(JSON.stringify(log)); await browser.close();
