// Parent signs up, creates family, adds children (argv: who child1[,child2]).
import { open, snap, save, body, signup } from './lib.mjs';
const who = process.argv[2], kids = process.argv[3].split(',');
const { browser, page, diag } = await open();
const notes = [];
try {
  await signup(page, '/parent', who);
  await page.getByLabel('Your parent name', { exact: true }).waitFor({ timeout: 60000 });
  await page.getByLabel('Your parent name', { exact: true }).fill(`Q43 ${who}`);
  await page.getByLabel('Family name', { exact: true }).fill(`Q43 ${who} family`);
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Add my first child', exact: true }).waitFor({ timeout: 60000 });
  for (const [i, child] of kids.entries()) {
    if (i === 0) await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
    else { const b = page.getByRole('button', { name: /Add (a|another) child/ }).first(); await b.click(); }
    await page.getByLabel('Child name', { exact: true }).fill(child);
    const s = page.getByRole('button', { name: 'Save child', exact: true });
    await s.scrollIntoViewIfNeeded(); await s.click();
    await page.getByRole('tab', { name: 'Choose child ' + child, exact: true }).waitFor({ timeout: 60000 });
    notes.push('child ' + child);
  }
  await page.waitForTimeout(2000);
  await snap(page, 'Q43-SETUP', `03-${who}`);
} catch (e) { console.log('ERR', String(e).slice(0, 400)); console.log(await body(page)); await snap(page, 'Q43-SETUP', `99-${who}`); }
console.log(notes); save(`diag-02-${who}.json`, { notes, diag }); await browser.close();
