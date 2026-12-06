import { open, BASE, shot, texts, controls, signIn, rpcLog } from './lib.mjs';
const RUN = process.env.RUN; const TAG = process.env.TAG || 'pending';
const { browser, ctx, page, log } = await open(); rpcLog(page, log);
await signIn(page, 'qa-q24-'+RUN+'-coach@example.test');
await page.getByText('☰').first().click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'My Class Page', exact: true }).click();
await page.getByRole('button', { name: 'Save draft' }).waitFor({ timeout: 30000 });
const body = async () => { const t = await texts(page); const i = t.indexOf('My Class Page'); return t.slice(i, i + 1300); };
const f = async (o) => { for (const [k, v] of Object.entries(o)) await page.getByLabel(k, { exact: true }).fill(v); };
const good = { 'Activity': 'Clay modelling', 'About your classes': 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.', 'Age group': '4 to 7', 'Area or city': 'Baner, Pune', 'Price note': 'Fictional 1500 per month' };
console.log(await controls(page));
const tryText = async (label, about, extra = {}) => { await f({ ...good, 'About your classes': about, ...extra }); await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForTimeout(2500); const b = await body(); console.log(label, '=>', b.slice(b.indexOf('Coach page for parents'), b.indexOf('Coach page for parents') + 700)); await shot(page, 'Q24-CP', `${TAG}-${label}`); };
if (TAG === 'pending') {
  await page.getByRole('button', { name: 'Save draft' }).click(); await page.waitForTimeout(1500); console.log('EMPTY =>', (await body()).slice(0, 900)); await shot(page, 'Q24-CP', 'pending-01-empty');
  await tryText('02-flat', 'Clay classes at Flat 4B Rose Apts, ages 4 to 7, calm.');
  await tryText('03-phone', 'Clay classes ages 4 to 7, call 98765 43210 to join us.');
  await tryText('04-phone-plus91', 'Clay classes ages 4 to 7, call +91 98765 43210 to join.');
  await tryText('05-devanagari-digits', 'Clay classes ages 4 to 7, call ९८७६५४३२१० to join us.');
  await tryText('06-child-name', 'Ria is our best and Aarav loves the clay days, ages 4 to 7.');
  await tryText('07-maria-ok-wholeword', 'We love Maria and Ariana clay days, ages four to seven.');
  await tryText('08-19chars', 'Clay for small kid.');
  await tryText('09-601chars', 'a'.repeat(601));
  await tryText('10-url', 'Clay classes, see www.example.test for details, ages 4 to 7.');
  await tryText('11-email', 'Clay classes, write to meera@example.test, ages four to seven.');
  await tryText('12-markup', 'Clay <b>classes</b> for ages four to seven, calm and kind.');
  await tryText('13-area-street', 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.', { 'Area or city': '12 MG Road, Baner, Pune' });
  await tryText('14-clean-save', 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.');
  await page.getByRole('button', { name: 'Save draft' }).dblclick(); await page.waitForTimeout(3000);
}
// preview
const pv = page.getByRole('button', { name: 'Preview what parents see' }); await pv.click(); await page.waitForTimeout(2500);
console.log('PREVIEW =>', (await texts(page)).slice(0, 1400)); await shot(page, 'Q24-CP', `${TAG}-20-preview`);
await page.goBack().catch(() => {}); await page.waitForTimeout(1500);
for (const b of ['Close preview', 'Back', 'Done']) { const x = page.getByRole('button', { name: b }); if (await x.count()) { await x.first().click(); break; } }
await page.waitForTimeout(1500);
const sh = page.getByRole('button', { name: 'Share page by link' });
console.log('share count', await sh.count(), 'disabled?', await sh.first().isDisabled().catch(() => 'n/a'));
if (await sh.count()) { await sh.first().click({ force: true }).catch(e => console.log('click err', e.message.slice(0, 80))); await page.waitForTimeout(4000); }
const b = await body(); console.log('SHARE =>', b); await shot(page, 'Q24-CP', `${TAG}-21-share-attempt`);
console.log(JSON.stringify(log)); await browser.close();
