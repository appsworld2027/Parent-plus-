// Q19 write journey: quick-start one class with three fictional children, then open attendance.
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'a1';
const { browser, page, log } = await open();
await signIn(page, emailFor(RUN));
const hh = new Date(Date.now() + 5.5 * 3600e3 + 3600e3).toISOString().slice(11, 13) + ':00'; // one hour ahead IST
await page.getByLabel('Class name').fill('Q19 Clay Class');
await page.getByLabel('Start time today').fill(hh);
await page.getByLabel('Children names').fill('Aarav Test\nKiara Test\nRia Test');
await shot(page, 'coach-v3-topbar-today-tiles-SC-001', '01-quickstart-filled');
const t = Date.now();
await page.getByRole('button', { name: 'Create my class' }).dblclick();
await page.waitForTimeout(5000);
console.log('quickstart ms', Date.now() - t);
console.log('AFTER', await text(page));
await shot(page, 'coach-v3-topbar-today-tiles-SC-001', '02-after-quickstart');
console.log(JSON.stringify(log));
await browser.close();
