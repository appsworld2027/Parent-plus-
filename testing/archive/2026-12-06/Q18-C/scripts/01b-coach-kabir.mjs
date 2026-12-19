import { open, snap, BASE, save } from './lib.mjs';
import { EM, BATCH, STATE, signinVia, dump } from './common.mjs';
const { browser, ctx, page, diag } = await open();
try {
  await signinVia(page, BASE, '/', 'coach');
  await page.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 });
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Add a student', exact: true }).click();
  await page.getByLabel('Student name', { exact: true }).fill('Kabir Test');
  await page.getByLabel('Guardian name', { exact: true }).fill('Q21 parentB');
  await page.getByLabel('Guardian email', { exact: true }).fill(EM('parentB'));
  await page.getByRole('checkbox', { name: BATCH, exact: true }).click();
  await snap(page, 'Q21-COACH', '02-add-kabir');
  await page.getByRole('button', { name: 'Save student', exact: true }).click();
  await page.waitForTimeout(4000);
  await dump(page, 'after save');
  await page.getByRole('button', { name: 'View profile for Kabir Test', exact: true }).waitFor({ timeout: 30000 });
  await snap(page, 'Q21-COACH', '03-students');
  await ctx.storageState({ path: STATE('coach') });
  console.log('OK');
} catch (e) { console.log('ERR', String(e).slice(0, 400)); await dump(page, 'fail'); }
save('diag-01b-coach.json', { diag });
await browser.close();
