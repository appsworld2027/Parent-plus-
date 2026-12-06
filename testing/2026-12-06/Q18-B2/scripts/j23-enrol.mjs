import { shot, controls } from './lib.mjs'; import { toBatch, sect } from './lib2.mjs';
const { browser, page } = await toBatch();
const who = process.env.WHO; const step = async (name, tag) => { const b = page.getByRole('button', { name }); if (!(await b.count())) { console.log(tag, 'NO BUTTON', name); return; } await b.first().click(); await page.waitForTimeout(3500); console.log(tag, await sect(page, who + ' ·', 900)); await shot(page, 'Q24-TR', tag); };
if (process.env.ACCEPT) await step('Accept ' + who, '40-accept-' + who.split(' ')[0]);
await step('Family said yes for ' + who, '41-family-yes-' + who.split(' ')[0]);
console.log(await controls(page));
const enrol = page.getByRole('button', { name: new RegExp('^Enrol', 'i') });
console.log('enrol buttons', await enrol.count());
const g = page.getByLabel(/guardian name/i); if (await g.count()) { await g.first().fill(''); }
if (process.env.SKIPBLANK) { /* skip blank attempt */ } else
if (await enrol.count()) { await enrol.first().click(); await page.waitForTimeout(3000); console.log('42-enrol-blank-guardian', await sect(page, who + ' ·', 900)); await shot(page, 'Q24-TR', '42-enrol-blank-' + who.split(' ')[0]); }
if (await g.count()) { await g.first().fill('Fictional Parent'); }
if (await enrol.count()) { await enrol.first().dblclick(); await page.waitForTimeout(5000); console.log('43-enrol', await sect(page, 'Trial requests |', 1500)); await shot(page, 'Q24-TR', '43-enrol-' + who.split(' ')[0]); }
const c = page.getByRole('button', { name: /confirm|new child|separate/i }); console.log('confirm btns', await c.count());
await browser.close();
