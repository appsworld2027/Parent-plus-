import fs from 'node:fs'; import crypto from 'node:crypto';
import { launch, page, U, shot, PRIV, log } from './lib.mjs';
const run = 'q15' + Date.now().toString(36).slice(-5);
const pw = () => 'qa ' + crypto.randomBytes(12).toString('base64url') + ' violet harbour';
const accounts = { coach: { email: `qa-coach-${run}@example.test`, password: pw() }, parent: { email: `qa-parent-${run}@example.test`, password: pw() }, staff: { email: `qa-staff-${run}@example.test`, password: pw() } };
fs.writeFileSync(PRIV, JSON.stringify({ run, accounts }, null, 2), { mode: 0o600 });
const b = await launch();
for (const role of ['coach', 'parent', 'staff']) {
  const p = await page(b);
  await p.goto(U + (role === 'parent' ? '/parent' : '/'), { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Create an account' }).click();
  await p.getByLabel('Email address', { exact: true }).fill(accounts[role].email);
  await p.getByLabel('Password', { exact: true }).fill(accounts[role].password);
  await p.getByLabel('Confirm password', { exact: true }).fill(accounts[role].password);
  const resp = p.waitForResponse(r => r.url().includes('/auth/v1/signup'), { timeout: 30000 });
  await p.getByRole('button', { name: 'Create account', exact: true }).click();
  const r = await resp; console.log(role, r.status());
  await p.waitForTimeout(4000);
  await shot(p, 'Q15-SETUP', `signup-${role}`);
  console.log((await p.locator('body').innerText()).slice(0, 400));
  log({ step: 'signup', role, status: r.status(), diag: p.diag });
}
console.log('RUN', run);
await b.close();
