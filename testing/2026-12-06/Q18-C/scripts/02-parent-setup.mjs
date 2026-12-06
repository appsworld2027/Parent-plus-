// Q21: parent signs up through the app, creates a family, adds a child (with validation checks).
import { open, snap, BASE, save } from './lib.mjs';
import { EM, STATE, signupVia, dump } from './common.mjs';
const who = process.argv[2], child = process.argv[3], width = +(process.argv[4] || 390), height = +(process.argv[5] || 844);
const id = `Q21-${who}`;
const { browser, ctx, page, diag } = await open({ width, height });
const T = {}, notes = [];
try {
  let t0 = await signupVia(page, BASE, '/parent', who);
  await snap(page, id, '01-signup-submitted');
  await page.getByLabel('Your parent name', { exact: true }).waitFor({ timeout: 60000 }); T.signup = Date.now() - t0;
  await snap(page, id, '02-family-setup');
  // empty family form
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await page.waitForTimeout(1200); notes.push('empty family form: ' + (await page.getByRole('alert').allInnerTexts()).join(' / '));
  await snap(page, id, '03-family-empty-submit');
  await page.getByLabel('Your parent name', { exact: true }).fill(`Q21 ${who}`);
  await page.getByLabel('Family name', { exact: true }).fill(`Q21 ${who} family`);
  t0 = Date.now();
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Add my first child', exact: true }).waitFor({ timeout: 60000 }); T.family = Date.now() - t0;
  await snap(page, id, '04-workspace-ready');
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await page.getByRole('button', { name: 'Save child', exact: true }).click();
  await page.waitForTimeout(1500);
  notes.push('empty child name alerts: ' + (await page.getByRole('alert').allInnerTexts()).join(' / '));
  notes.push('retry-family-connection buttons on empty name: ' + await page.getByRole('button', { name: 'Retry family connection', exact: true }).count());
  await snap(page, id, '05-child-empty-name');
  await page.getByLabel('Child name', { exact: true }).fill('x'.repeat(101));
  notes.push('child name maxlength value length after 101 typed: ' + (await page.getByLabel('Child name', { exact: true }).inputValue()).length);
  await page.getByLabel('Child name', { exact: true }).fill(child);
  const save1 = page.getByRole('button', { name: 'Save child', exact: true });
  notes.push('Save child in viewport: ' + await save1.evaluate(el => { const r = el.getBoundingClientRect(); return `${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}`; }));
  await snap(page, id, '06-child-form');
  t0 = Date.now();
  try { await save1.click({ timeout: 8000 }); } catch (e) { notes.push('Save child click failed: ' + String(e).slice(0, 160)); await save1.scrollIntoViewIfNeeded(); await save1.click({ timeout: 8000, force: true }); }
  await page.getByRole('tab', { name: 'Choose child ' + child, exact: true }).waitFor({ timeout: 60000 }); T.child = Date.now() - t0;
  await page.waitForTimeout(2500);
  await snap(page, id, '07-home');
  await ctx.storageState({ path: STATE(who) });
  console.log('OK', T, notes);
} catch (e) { console.log('ERR', String(e).slice(0, 400), notes); await dump(page, 'fail'); await snap(page, id, '99-fail'); }
save(`diag-02-${who}.json`, { T, notes, diag });
await browser.close();
