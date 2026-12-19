import { BASE, state, save, launch, page, shot, note, flush, log } from './lib.mjs';
const b = await launch(); const p = await page(b);
const r = state.run; state.coachEmail = `qa-coach-${r}@example.test`; state.parentA = `qa-parent-${r}a@example.test`; state.parentB = `qa-parent-${r}b@example.test`;
state.academy = `QA-${r}-Academy`; state.batch = `QA ${r} Art`; state.student = `Fictional Aarav ${r}`; save();
try {
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Create an account', exact: true }).click();
  await p.getByLabel('Email address', { exact: true }).fill(state.coachEmail);
  await p.getByLabel('Password', { exact: true }).fill(state.pw);
  await p.getByLabel('Confirm password', { exact: true }).fill(state.pw);
  await p.getByRole('button', { name: 'Create account', exact: true }).click();
  await p.waitForTimeout(6000);
  note('coach', 'after signup: ' + (await p.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '));
  await shot(p, 'Q16-SETUP', '01-coach-after-signup');
  if (await p.getByLabel('Your name', { exact: true }).count() === 0) {
    // maybe needs sign in
    if (await p.getByRole('button', { name: 'Sign in', exact: true }).count()) {
      await p.getByLabel('Email address', { exact: true }).fill(state.coachEmail);
      await p.getByLabel('Password', { exact: true }).fill(state.pw);
      await p.getByRole('button', { name: 'Sign in', exact: true }).click();
      await p.waitForTimeout(6000);
    }
  }
  await p.getByLabel('Your name', { exact: true }).fill('Fictional Coach ' + r, { timeout: 20000 });
  await p.getByLabel('Academy name', { exact: true }).fill(state.academy);
  await p.getByRole('button', { name: 'Create my workspace', exact: true }).click();
  await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
  await shot(p, 'Q16-SETUP', '02-coach-workspace');
  await p.getByRole('tab', { name: 'Students', exact: true }).click();
  await p.getByRole('button', { name: 'Batches', exact: true }).click();
  await p.getByRole('button', { name: 'Create a batch', exact: true }).click();
  await p.getByLabel('Batch name', { exact: true }).fill(state.batch);
  await p.getByLabel('Room or location', { exact: true }).fill('QA Room');
  await p.getByLabel('Monthly fee (₹)', { exact: true }).fill('2500');
  await p.getByRole('button', { name: 'Save batch', exact: true }).click();
  await p.getByRole('status').filter({ hasText: 'Batch saved' }).first().waitFor({ timeout: 20000 });
  await p.getByRole('button', { name: 'Students', exact: true }).click();
  await p.getByRole('button', { name: 'Add a student', exact: true }).click();
  await p.getByLabel('Student name', { exact: true }).fill(state.student);
  await p.getByLabel('Guardian name', { exact: true }).fill('Fictional Priya ' + r);
  await p.getByLabel('Guardian email', { exact: true }).fill(state.parentA);
  await p.getByRole('checkbox', { name: state.batch, exact: true }).click();
  await p.getByRole('button', { name: 'Save student', exact: true }).click();
  await p.getByRole('button', { name: 'View profile for ' + state.student, exact: true }).waitFor({ timeout: 25000 });
  await shot(p, 'Q16-SETUP', '03-coach-student-saved');
  state.coachReady = true; save();
} catch (e) { note('coach', 'ERROR ' + String(e).slice(0, 400)); await shot(p, 'Q16-SETUP', '99-coach-error'); }
note('coach', 'diag ' + JSON.stringify(p._diag).slice(0, 1500));
flush('p1-coach'); await b.close();
