// Sign up a fictional coach (password generated in-process, never stored), academy, batch, 3 children, and today's/near classes.
import crypto from 'node:crypto';
import { open, shot, text, BASE, toClasses, buttons } from './lib.mjs';
const run = process.argv[2]; const email = `qa-q34-${run}-coach@example.test`;
const pw = crypto.randomBytes(18).toString('base64url') + 'aA1!';
const { ctx, page: p, log } = await open('coach');
try {
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Create an account', exact: true }).click();
  await p.getByLabel('Email address', { exact: true }).fill(email);
  await p.getByLabel('Password', { exact: true }).fill(pw);
  await p.getByLabel('Confirm password', { exact: true }).fill(pw);
  await p.getByRole('button', { name: 'Create account', exact: true }).click();
  await p.getByLabel('Your name', { exact: true }).waitFor({ timeout: 40000 });
  await p.getByLabel('Your name', { exact: true }).fill('Fictional Coach Q39');
  await p.getByLabel('Academy name', { exact: true }).fill(`QA-q34-${run}-Academy`);
  await p.getByRole('button', { name: 'Create my workspace', exact: true }).click();
  await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 40000 });
  await shot(p, 'Q39-setup--01-workspace');
  await p.getByRole('tab', { name: 'Students', exact: true }).click();
  await p.getByRole('button', { name: 'Batches', exact: true }).click();
  await p.getByRole('button', { name: 'Create a batch', exact: true }).click();
  await p.getByLabel('Batch name', { exact: true }).fill('Clay Q39');
  await p.getByLabel('Room or location', { exact: true }).fill('Studio Q39');
  await p.getByLabel('Monthly fee (₹)', { exact: true }).fill('2500');
  await p.getByRole('button', { name: 'Save batch', exact: true }).click();
  await p.getByRole('status').filter({ hasText: 'Batch saved' }).first().waitFor({ timeout: 20000 });
  for (const s of ['Aarav Test', 'Kiara Test', 'Ria Test']) {
    await p.getByRole('button', { name: 'Students', exact: true }).click();
    await p.getByRole('button', { name: 'Add a student', exact: true }).click();
    await p.getByLabel('Student name', { exact: true }).fill(s);
    await p.getByLabel('Guardian name', { exact: true }).fill('Fictional Guardian ' + s.split(' ')[0]);
    await p.getByRole('checkbox', { name: 'Clay Q39', exact: true }).click();
    await p.getByRole('button', { name: 'Save student', exact: true }).click();
    await p.getByRole('button', { name: 'View profile for ' + s, exact: true }).waitFor({ timeout: 25000 });
  }
  await shot(p, 'Q39-setup--02-students');
  console.log('SETUP OK', email);
} catch (e) { console.log('ERROR', String(e).split('\n')[0]); await shot(p, 'Q39-setup--99-error'); console.log((await text(p)).slice(0, 1200)); console.log(await buttons(p)); }
console.log('LOG', JSON.stringify({ c: log.console.slice(0, 5), f: log.failed.slice(0, 8) }));
await ctx.close();
