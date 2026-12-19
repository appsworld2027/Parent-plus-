import { BASE, state, save, launch, page, shot, note, flush, result } from './lib.mjs';
const b = await launch();
const H = (p) => ({ by: n => p.getByRole('button', { name: n, exact: true }), lbl: n => p.getByLabel(n, { exact: true }), body: async () => p.locator('body').innerText() });
async function step(p, id, fn) { try { await fn(); } catch (e) { note(id, 'STEP ERROR ' + String(e).split('\n')[0].slice(0, 300)); try { await shot(p, id, 'zz-step-error'); } catch {} } }
async function signIn(p, url, email, ready) { const h = H(p); await p.goto(BASE + url, { waitUntil: 'networkidle' }); await h.lbl('Email address').fill(email); await h.lbl('Password').fill(state.pw); await h.by('Sign in').click(); await ready.waitFor({ timeout: 30000 }); await p.waitForTimeout(3000); }
const C = await page(b), A = await page(b); const c = H(C), a = H(A);
await signIn(C, '/', state.coachEmail, C.getByRole('tab', { name: 'Students', exact: true }));
await step(C, 'coach-today', async () => {
  await C.getByRole('tab', { name: 'Today', exact: true }).click(); await C.waitForTimeout(3000);
  const t = await c.body(); state.coachToday = { signal: /Running late/.test(t), reaction: /Thank you/.test(t), sig: t.match(/[^\n]*Running late[^\n]*/)?.[0], rx: (t.match(/[^\n]*(Thank you|reaction)[^\n]*/i) || [''])[0] }; save();
  note('coach-today', JSON.stringify(state.coachToday));
  await shot(C, 'parent-quick-signals', '01-coach-today-sees-signal');
});
await step(C, 'coach-msg', async () => {
  await C.getByRole('tab', { name: 'Students', exact: true }).click(); await c.by('View profile for ' + state.student).click(); await C.waitForTimeout(3000);
  const t = await c.body(); state.coachSeesMsg = t.includes('Fictional question from parent ' + state.run); save();
  note('coach-msg', String(state.coachSeesMsg) + ' ' + (t.match(/[^\n]*Messages[^\n]*/)?.[0] ?? ''));
  if (state.coachSeesMsg) { await C.getByText('Fictional question from parent ' + state.run).first().scrollIntoViewIfNeeded(); }
  await shot(C, 'parent-messages', '04-coach-sees-message');
});
await step(C, 'invoice', async () => {
  await C.getByRole('tab', { name: 'Fees', exact: true }).click(); await C.waitForTimeout(3000);
  await c.by('Create monthly invoices').click(); await C.waitForTimeout(1000);
  const m = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date());
  await c.by(m).click(); await C.waitForTimeout(1500);
  await c.by('Create these invoices').click(); await c.by('Confirm fee save').click(); await C.waitForTimeout(4000);
  await shot(C, 'Q16-FEES', '01-coach-invoice-created'); note('invoice', (await c.body()).match(/[^\n]*(Invoice created|invoice)[^\n]*/i)?.[0] ?? '');
});
await signIn(A, '/parent', state.parentA, A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }));
await step(A, 'fees-parent', async () => {
  await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click(); await A.waitForTimeout(2500);
  const found = [];
  for (const tab of ['Home', 'Week', 'Together', 'Explore']) { await A.getByRole('tab', { name: 'Parent ' + tab, exact: true }).click(); await A.waitForTimeout(700); const t = await a.body(); if (/₹|2,500|2500|invoice|I have paid|fee/i.test(t)) found.push(tab + ':' + (t.match(/[^\n]*(₹|2,500|invoice|I have paid|fee)[^\n]*/i)?.[0])); }
  await A.getByRole('tab', { name: 'Parent Home', exact: true }).click(); await A.waitForTimeout(500);
  // the Receipts filter in From coaches
  if (await a.by('Receipts').count()) { await a.by('Receipts').click(); await A.waitForTimeout(1500); const t = await a.body(); const i = t.indexOf('From coaches'); note('receipts', t.slice(i, i + 300).replace(/\n/g, ' | ')); await A.getByText('From coaches').first().scrollIntoViewIfNeeded(); }
  const ev = await shot(A, 'parent-prd-trace-X-169', '01-parent-no-fee-view');
  state.parentFeesFound = found; save(); note('fees-parent', JSON.stringify(found));
});
await step(A, 'whatsapp', async () => {
  const html = await A.content(); state.parentWa2 = { href: /wa\.me|whatsapp:\/\/|api\.whatsapp/i.test(html), shareBtn: await A.getByRole('button', { name: /share|whatsapp|forward/i }).count() }; save();
  await A.getByText(state.note).first().scrollIntoViewIfNeeded(); const ev = await shot(A, 'parent-prd-trace-X-153', '01-feedback-in-app-only');
  note('wa2', JSON.stringify(state.parentWa2));
});
// X-034 revoke
await step(C, 'core-parent-identity-X-034', async () => {
  await C.getByRole('tab', { name: 'Students', exact: true }).click(); await c.by('View profile for ' + state.student).click(); await C.waitForTimeout(2000);
  await c.by('Disconnect Parent access').click(); await C.waitForTimeout(1500);
  const conf = C.getByRole('button', { name: /Disconnect/ }).last(); if (await conf.isVisible().catch(() => false) && (await conf.innerText()) !== 'Disconnect Parent access') await conf.click();
  await C.waitForTimeout(3000); note('disc', (await c.body()).match(/[^\n]*(disconnected|Disconnect)[^\n]*/i)?.[0] ?? '');
  await shot(C, 'core-parent-identity-X-034', '01-coach-disconnected');
  await A.reload({ waitUntil: 'networkidle' }); await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 25000 }); await A.waitForTimeout(3500);
  const t = await a.body(); const stillNote = t.includes(state.note); const stillMsg = t.includes('Messages with ' + state.academy); const stillSignal = t.includes('Today’s class');
  await A.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await A.waitForTimeout(800); const te = await a.body();
  const ev = await shot(A, 'core-parent-identity-X-034', '02-parent-after-revoke');
  await A.getByRole('tab', { name: 'Parent Home', exact: true }).click(); await shot(A, 'core-parent-identity-X-034', '03-parent-home-after-revoke');
  state.x034 = { stillNote, stillMsg, stillSignal, explore: te.includes(state.academy) }; save(); note('x034', JSON.stringify(state.x034));
});
for (const [n, p] of [['C', C], ['A', A]]) note('diag-' + n, JSON.stringify({ console: p._diag.console.filter(x => !x.includes('lock')).slice(0, 8), failed: p._diag.failed.slice(0, 12), requests: p._diag.requests }));
flush('p7'); await b.close();
