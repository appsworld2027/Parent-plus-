// Q21: fictional coach signs up, creates academy, batch and two students (guardians = parent A / parent B emails).
import { open, snap, BASE, save } from './lib.mjs';
import { RUN, EM, ACADEMY, BATCH, STATE, signupVia, dump } from './common.mjs';
const { browser, ctx, page, diag } = await open();
const T = {};
try {
  let t0 = await signupVia(page, BASE, '/', 'coach');
  await page.getByLabel('Academy name', { exact: true }).waitFor({ timeout: 60000 }); T.coachSignup = Date.now() - t0;
  await page.getByLabel('Your name', { exact: true }).fill('Q21 Fictional Coach');
  await page.getByLabel('Academy name', { exact: true }).fill(ACADEMY);
  t0 = Date.now();
  await page.getByRole('button', { name: 'Create my workspace', exact: true }).click();
  await page.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 }); T.academy = Date.now() - t0;
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Create a batch', exact: true }).click();
  await page.getByLabel('Batch name', { exact: true }).fill(BATCH);
  await page.getByLabel('Room or location', { exact: true }).fill('Q21 Room');
  await page.getByLabel('Monthly fee (₹)', { exact: true }).fill('2500');
  await page.getByRole('button', { name: 'Save batch', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Batch saved' }).waitFor({ timeout: 30000 });
  for (const [student, who] of [['Mira Test', 'parentA'], ['Kabir Test', 'parentB']]) {
    await page.getByRole('button', { name: 'Students', exact: true }).click();
    await page.getByRole('button', { name: 'Add a student', exact: true }).click();
    await page.getByLabel('Student name', { exact: true }).fill(student);
    await page.getByLabel('Guardian name', { exact: true }).fill(`Q21 ${who}`);
    await page.getByLabel('Guardian email', { exact: true }).fill(EM(who));
    await page.getByRole('checkbox', { name: BATCH, exact: true }).click();
    await page.getByRole('button', { name: 'Save student', exact: true }).click();
    await page.getByRole('button', { name: 'View profile for ' + student, exact: true }).waitFor({ timeout: 30000 });
  }
  await snap(page, 'Q21-COACH', '01-students');
  await ctx.storageState({ path: STATE('coach') });
  console.log('OK', T);
} catch (e) { console.log('ERR', String(e).slice(0, 400)); await dump(page, 'fail'); await snap(page, 'Q21-COACH', '99-fail'); }
save('diag-01-coach.json', { T, diag });
await browser.close();
