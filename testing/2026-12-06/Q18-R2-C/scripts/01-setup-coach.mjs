// Coach (and coach2) sign up, create academy; coach adds a batch and students Mira Test (parentA) and Kabir Test (parentB).
import { open, snap, save, body, signup, EM, ACADEMY, ACADEMY2, BATCH } from './lib.mjs';
const who = process.argv[2] || 'coach';
const { browser, page, diag } = await open();
const notes = [];
try {
  await signup(page, '/', who);
  await page.getByLabel('Academy name', { exact: true }).waitFor({ timeout: 60000 });
  await page.getByLabel('Your name', { exact: true }).fill(`Q43 Fictional ${who}`);
  await page.getByLabel('Academy name', { exact: true }).fill(who === 'coach' ? ACADEMY : ACADEMY2);
  await page.getByRole('button', { name: 'Create my workspace', exact: true }).click();
  await page.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 60000 });
  if (who === 'coach') {
    await page.getByRole('tab', { name: 'Students', exact: true }).click();
    await page.getByRole('button', { name: 'Batches', exact: true }).click();
    await page.getByRole('button', { name: 'Create a batch', exact: true }).click();
    await page.getByLabel('Batch name', { exact: true }).fill(BATCH);
    await page.getByLabel('Room or location', { exact: true }).fill('Q43 Room');
    await page.getByLabel('Monthly fee (₹)', { exact: true }).fill('2500');
    await page.getByRole('button', { name: 'Save batch', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'Batch saved' }).waitFor({ timeout: 30000 });
    for (const [student, p] of [['Mira Test', 'parentA'], ['Kabir Test', 'parentB'], ['Ravi Nair', 'parentA']]) {
      await page.getByRole('button', { name: 'Students', exact: true }).click();
      await page.getByRole('button', { name: 'Add a student', exact: true }).click();
      await page.getByLabel('Student name', { exact: true }).fill(student);
      await page.getByLabel('Guardian name', { exact: true }).fill(`Q43 ${p}`);
      await page.getByLabel('Guardian email', { exact: true }).fill(EM(p));
      await page.getByRole('checkbox', { name: BATCH, exact: true }).click();
      await page.getByRole('button', { name: 'Save student', exact: true }).click();
      await page.getByRole('button', { name: 'View profile for ' + student, exact: true }).waitFor({ timeout: 30000 });
      notes.push('added ' + student);
    }
  }
  await snap(page, 'Q43-SETUP', `01-${who}`);
  console.log('OK', notes);
} catch (e) { console.log('ERR', String(e).slice(0, 400)); console.log(await body(page)); await snap(page, 'Q43-SETUP', `99-${who}-fail`); }
save(`diag-01-${who}.json`, { notes, diag });
await browser.close();
