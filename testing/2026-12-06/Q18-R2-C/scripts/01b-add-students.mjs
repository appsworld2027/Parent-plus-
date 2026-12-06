// Coach adds remaining students (Kabir Test for parentB, Ravi Nair for parentA).
import { open, snap, save, body, login, EM, BATCH } from './lib.mjs';
const { browser, page, diag } = await open();
const notes = [];
try {
  await login(page, 'coach');
  for (const [student, p] of [['Kabir Test', 'parentB'], ['Ravi Nair', 'parentA']]) {
    await page.getByRole('tab', { name: 'Students', exact: true }).click();
    await page.getByRole('button', { name: 'Add a student', exact: true }).click();
    await page.getByLabel('Student name', { exact: true }).fill(student);
    await page.getByLabel('Guardian name', { exact: true }).fill(`Q43 ${p}`);
    await page.getByLabel('Guardian email', { exact: true }).fill(EM(p));
    await page.getByRole('checkbox', { name: BATCH, exact: true }).click();
    await page.getByRole('button', { name: 'Save student', exact: true }).click();
    await page.getByRole('button', { name: 'View profile for ' + student, exact: true }).waitFor({ timeout: 30000 });
    notes.push('added ' + student);
  }
  await snap(page, 'Q43-SETUP', '02-students');
} catch (e) { console.log('ERR', String(e).slice(0, 400)); console.log(await body(page)); }
console.log(notes); save('diag-01b.json', { notes, diag }); await browser.close();
