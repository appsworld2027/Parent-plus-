// P1.1 sign-up and P1.2 sign-in with a forced server error at the last step, then retry (new fictional parentC);
// P1.4 role switch with the family load failing; P10.3 turn on notifications with the save failing.
import { open, save, snap, body, signup, signin, EM, PW, BASE } from './lib.mjs';
const notes = {};
const alerts = async page => (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 300);
function failOnce(page, pat, status = 503) { const st = { hits: 0 }; const h = r => { if (st.hits++ === 0) return r.fulfill({ status, contentType: 'application/json', body: '{"message":"QA forced"}' }); return r.continue(); }; page.route(pat, h); st.off = () => page.unroute(pat, h); return st; }
const P = await open(); const page = P.page;
try {
  // X-005 sign-up
  let st = failOnce(page, '**/auth/v1/signup*');
  await signup(page, '/parent', 'parentC'); await page.waitForTimeout(4000);
  notes.signupFail = { alerts: await alerts(page), emailKept: await page.getByLabel('Email address', { exact: true }).inputValue().catch(() => 'gone'), pwKept: (await page.getByLabel('Password', { exact: true }).inputValue().catch(() => '')).length > 0 };
  await snap(page, 'parent-prd-trace-X-005', '01-signup-server-error'); await st.off();
  if (notes.signupFail.emailKept !== EM('parentC')) await page.getByLabel('Email address', { exact: true }).fill(EM('parentC'));
  if (!notes.signupFail.pwKept) { await page.getByLabel('Password', { exact: true }).fill(PW); await page.getByLabel('Confirm password', { exact: true }).fill(PW); }
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Your parent name', { exact: true }).waitFor({ timeout: 60000 }); await page.waitForTimeout(1500);
  await snap(page, 'parent-prd-trace-X-005', '02-retry-family-setup');
  await page.getByLabel('Your parent name', { exact: true }).fill('Q43 parentC');
  await page.getByLabel('Family name', { exact: true }).fill('Q43 parentC family');
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Add my first child', exact: true }).waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await page.getByLabel('Child name', { exact: true }).fill('Tara Test');
  const s = page.getByRole('button', { name: 'Save child', exact: true }); await s.scrollIntoViewIfNeeded(); await s.click();
  await page.getByRole('tab', { name: 'Choose child Tara Test', exact: true }).waitFor({ timeout: 60000 });
  notes.parentC = 'family + Tara Test created';
} catch (e) { notes.err1 = String(e).slice(0, 300); console.log(await body(page)); }
await P.ctx.close();
// X-013 sign-in
const Q = await open({ browser: P.browser }); const q = Q.page;
try {
  const st = failOnce(q, '**/auth/v1/token*');
  await signin(q, '/parent', 'parentC'); await q.waitForTimeout(4000);
  notes.signinFail = { alerts: await alerts(q), emailKept: (await q.getByLabel('Email address', { exact: true }).inputValue().catch(() => 'gone')) === EM('parentC'), pwKept: (await q.getByLabel('Password', { exact: true }).inputValue().catch(() => '')).length > 0 };
  await snap(q, 'parent-prd-trace-X-013', '01-signin-server-error'); await st.off();
  if (!notes.signinFail.pwKept) await q.getByLabel('Password', { exact: true }).fill(PW);
  await q.getByRole('button', { name: 'Sign in', exact: true }).click();
  await q.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await q.waitForTimeout(2000);
  await snap(q, 'parent-prd-trace-X-013', '02-retry-signed-in');
  // X-024 role switch: go to Coach space, then back to Parent space while the family load fails
  await q.getByText('Coach space', { exact: true }).first().click(); await q.waitForTimeout(4000);
  notes.coachSpace = (await body(q)).slice(0, 200);
  await snap(q, 'parent-prd-trace-X-024', '01-coach-space');
  const st2 = failOnce(q, '**/rest/v1/parent_families*');
  await q.getByText('Parent space', { exact: true }).first().click(); await q.waitForTimeout(5000);
  notes.roleSwitchFail = { alerts: await alerts(q), createFamilyFormShown: await q.getByLabel('Your parent name', { exact: true }).count(), text: (await body(q)).slice(0, 400) };
  await snap(q, 'parent-prd-trace-X-024', '02-parent-space-load-failed'); await st2.off();
  const retry = q.getByRole('button', { name: /Retry|Refresh/ }).first(); if (await retry.count()) await retry.click(); await q.waitForTimeout(5000);
  notes.roleSwitchRetry = { tara: await q.getByRole('tab', { name: 'Choose child Tara Test', exact: true }).count(), alerts: await alerts(q) };
  await snap(q, 'parent-prd-trace-X-024', '03-after-retry');
  // X-234 notifications
  await Q.ctx.grantPermissions(['notifications'], { origin: BASE });
  const st3 = failOnce(q, '**/rest/v1/rpc/save_push_subscription*');
  const tb = q.getByRole('button', { name: 'Turn on notifications', exact: true });
  notes.notifBtn = await tb.count();
  if (notes.notifBtn) { await tb.scrollIntoViewIfNeeded(); await tb.click(); await q.waitForTimeout(6000);
    notes.notifFail = { hits: st3.hits, alerts: await alerts(q), text: ((await body(q)).match(/[^\n]*(notification|alert)[^\n]*/gi) || []).slice(0, 6).join(' | ') };
    await snap(q, 'parent-prd-trace-X-234', '01-turn-on-failed'); await st3.off();
    const tb2 = q.getByRole('button', { name: /Turn on notifications|Try again|Retry/ }).first(); if (await tb2.count()) { await tb2.click(); await q.waitForTimeout(6000); }
    notes.notifRetry = { alerts: await alerts(q), text: ((await body(q)).match(/[^\n]*(notification|alert)[^\n]*/gi) || []).slice(0, 6).join(' | ') };
    await snap(q, 'parent-prd-trace-X-234', '02-retry'); }
} catch (e) { notes.err2 = String(e).slice(0, 300); console.log(await body(q)); await snap(q, 'Q43-AUTH', '99-fail'); }
save('diag-09-auth.json', { notes, diag: Q.diag }); console.log(JSON.stringify(notes, null, 1)); await P.browser.close();
