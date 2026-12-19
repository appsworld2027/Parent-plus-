// Boundaries and validation: sign-up email/password (prd X-007, identity X-006 probes, identity X-005 spaces), child names (prd X-042, identity X-009),
// together minutes (prd X-131), plan dates (prd X-061), attendance date field (prd X-139, attendance X-022), compliance claims (prd X-208),
// recovery paths (prd X-010), resume without a second family (prd X-020), UI states (workspace X-018), observability (attendance X-019).
import { open, save, snap, body, login, api, BASE, PW, EM } from './lib.mjs';
const N = {}; const ONLY = process.argv[2]?.split(','); const R = async (k, f) => { if (ONLY && !ONLY.includes(k)) return; try { await f(); } catch (e) { N[k + '_err'] = String(e).slice(0, 200) + ' :: ' + (String(e).split('\n').filter(l => /intercepts|not visible|disabled|not stable|outside/.test(l)).slice(-1)[0] || ''); } console.log(k, JSON.stringify(N[k] ?? N[k + '_err'])); };
const alerts = async p => (await p.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 250);
const B = await open(); const browser = B.browser;
await R('signupBounds', async () => {
  const P = await open({ browser }); const p = P.page; const reqs = []; p.on('request', r => { if (r.url().includes('/auth/v1/signup')) reqs.push(1); });
  let dialogs = 0; p.on('dialog', d => { dialogs++; d.dismiss(); });
  await p.goto(BASE + '/parent'); await p.getByRole('button', { name: 'Create an account', exact: true }).click();
  const out = {};
  const tryIt = async (k, email, pw, pw2 = pw) => { await p.getByLabel('Email address', { exact: true }).fill(email); await p.getByLabel('Password', { exact: true }).fill(pw); await p.getByLabel('Confirm password', { exact: true }).fill(pw2); const n = reqs.length; await p.getByRole('button', { name: 'Create account', exact: true }).click(); await p.waitForTimeout(1500); out[k] = { alerts: await alerts(p), requestSent: reqs.length > n }; };
  await tryIt('pw14', 'qa-q38-r2c1-bound@example.test', 'Abcdefghij!12x'); await snap(p, 'parent-prd-trace-X-007', '01-password-14-refused');
  await tryIt('mismatch', 'qa-q38-r2c1-bound@example.test', PW, PW + 'x');
  await tryIt('malformed', 'not-an-email', PW); await snap(p, 'parent-prd-trace-X-007', '02-malformed-email-refused');
  for (const [k, v] of [['script', '<script>alert(1)</script>@example.test'], ['sqli', "' OR '1'='1"], ['img', '"><img src=x onerror=alert(1)>@x.test'], ['long', 'a'.repeat(300) + '@example.test']]) { await tryIt('probe_' + k, v, PW); }
  out.dialogs = dialogs; out.layoutOverflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  await snap(p, 'core-parent-identity-X-006', '01-probe-strings-in-parent-email');
  N.signupBounds = out; await P.ctx.close();
});
await R('emailSpaces', async () => {
  const P = await open({ browser }); const p = P.page;
  await p.goto(BASE + '/parent'); await p.getByRole('button', { name: 'Create an account', exact: true }).click();
  await p.getByLabel('Email address', { exact: true }).fill('  ' + EM('parentD') + '  '); await p.getByLabel('Password', { exact: true }).fill(PW); await p.getByLabel('Confirm password', { exact: true }).fill(PW);
  await p.getByRole('button', { name: 'Create account', exact: true }).click();
  await p.getByLabel('Your parent name', { exact: true }).waitFor({ timeout: 60000 }); await snap(p, 'core-parent-identity-X-005', '01-signed-up-with-spaces');
  await P.ctx.close(); const Q = await open({ browser }); await Q.page.goto(BASE + '/parent');
  await Q.page.getByLabel('Email address', { exact: true }).fill(EM('parentD')); await Q.page.getByLabel('Password', { exact: true }).fill(PW); await Q.page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await Q.page.getByLabel('Your parent name', { exact: true }).waitFor({ timeout: 60000 });
  const u = JSON.parse((await api('GET', '/auth/v1/user', null, Q.page.__token)).text || '{}');
  N.emailSpaces = { storedEmail: u.email, trimmed: u.email === EM('parentD').toLowerCase() };
  await snap(Q.page, 'core-parent-identity-X-005', '02-signed-in-with-trimmed-email'); await Q.ctx.close();
});
const P = await open({ browser }); const p = P.page; await login(p, 'parentC'); const tC = p.__token; await p.waitForTimeout(3000);
await R('childNames', async () => { await snap(p, 'Q43-DIAG', 'childnames-start');
  const out = {};
  await p.getByText('＋ Add child').first().click({ force: true }); await p.getByRole('button', { name: 'Save child', exact: true }).click(); await p.waitForTimeout(1000); out.blank = await alerts(p);
  await p.getByLabel('Child name', { exact: true }).fill('z'.repeat(101)); out.len101 = (await p.getByLabel('Child name', { exact: true }).inputValue()).length;
  await snap(p, 'parent-prd-trace-X-042', '01-blank-and-101');
  await p.getByRole('button', { name: 'Close Parent form', exact: true }).click().catch(() => {});
  for (const name of ['  आरव शर्मा  ', "Zoë O'Neil-D’Souza", 'Q', 'L'.repeat(100)]) {
    await p.getByText('＋ Add child').first().click({ force: true }); await p.getByLabel('Child name', { exact: true }).fill(name);
    const s = p.getByRole('button', { name: 'Save child', exact: true }); await s.scrollIntoViewIfNeeded(); await s.click({ force: true }); await p.waitForTimeout(3500); const dm = p.getByRole('button', { name: 'Dismiss' }); if (await dm.count()) await dm.first().click({ force: true }).catch(() => {});
  }
  await p.reload(); await p.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await p.waitForTimeout(2000);
  out.stored = JSON.parse((await api('GET', '/rest/v1/family_children?select=name', null, tC)).text).map(x => x.name.length > 20 ? `${x.name[0]}x${x.name.length}` : x.name);
  out.chips = await p.getByRole('tab', { name: /^Choose child / }).evaluateAll(es => es.map(e => e.getAttribute('aria-label')));
  await snap(p, 'core-parent-identity-X-009', '01-names-after-reload'); await snap(p, 'parent-prd-trace-X-042', '02-1-and-100-saved');
  N.childNames = out;
});
await R('minutes', async () => {
  const out = {}; await p.getByRole('tab', { name: 'Choose child Tara Test', exact: true }).click({ force: true });
  for (const v of ['0', '1', '1440', '1441', '-1', '']) {
    await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click({ force: true }); await p.getByRole('button', { name: 'Save a family memory', exact: true }).click();
    await p.getByLabel('Family moment', { exact: true }).fill('Q43 minutes ' + (v || 'empty')); await p.getByLabel('Together minutes', { exact: true }).fill(v);
    out['typed_' + v] = await p.getByLabel('Together minutes', { exact: true }).inputValue();
    await p.getByRole('button', { name: 'Save family record', exact: true }).click(); await p.waitForTimeout(2500);
    out[v || 'empty'] = (await alerts(p)) || ((await body(p)).match(/Saved to your family\./) ? 'saved' : '?');
    if (v === '1441') await snap(p, 'parent-prd-trace-X-131', '01-1441');
    await p.getByRole('button', { name: 'Close Parent form', exact: true }).click().catch(() => {});
  }
  out.stored = (await api('GET', '/rest/v1/family_moments?select=note,minutes', null, tC)).text.slice(0, 500);
  await p.getByRole('tab', { name: 'Parent Week', exact: true }).click({ force: true }); await p.waitForTimeout(1500); await snap(p, 'parent-prd-trace-X-131', '02-week-totals', true);
  N.minutes = out;
});
await R('planDates', async () => {
  const out = {};
  for (const [k, d, s, e] of [['feb30', '2026-02-30', '10:00', '11:00'], ['same', '2026-12-10', '10:00', '10:00'], ['bad-time', '2026-12-10', '25:00', '26:00'], ['late', '2026-12-31', '23:00', '23:59']]) {
    await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click({ force: true }); await p.getByRole('button', { name: 'Add a family plan', exact: true }).click();
    await p.getByLabel('Family plan title', { exact: true }).fill('Q43 plan ' + k); await p.getByLabel('Family plan date', { exact: true }).fill(d);
    await p.getByLabel('Family plan start time', { exact: true }).fill(s); await p.getByLabel('Family plan end time', { exact: true }).fill(e);
    await p.getByRole('button', { name: 'Save family record', exact: true }).click(); await p.waitForTimeout(2500);
    out[k] = (await alerts(p)) || 'no alert'; await snap(p, 'parent-prd-trace-X-061', `0-${k}`);
    await p.getByRole('button', { name: 'Close Parent form', exact: true }).click().catch(() => {});
  }
  out.stored = (await api('GET', '/rest/v1/family_events?select=title,starts_at,ends_at', null, tC)).text.slice(0, 600);
  N.planDates = out;
});
await R('uiStates', async () => {
  const out = {};
  await p.getByRole('tab', { name: 'Parent Home', exact: true }).click({ force: true }); await p.waitForTimeout(1500);
  out.oneOrMany = (await body(p)).match(/(Together mins|Open to-dos|Moments)\n\d+/g);
  for (let i = 1; i <= 12; i++) await api('POST', '/rest/v1/family_todos', { family_id: JSON.parse((await api('GET', '/rest/v1/parent_families?select=id', null, tC)).text)[0].id, title: `Q43 many ${i}`, done: false }, tC);
  await p.reload(); await p.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 90000 }); await p.waitForTimeout(2500);
  out.many = (await body(p)).match(/(Together mins|Open to-dos|Moments)\n\d+|[^\n]*Q43 many 1[0-2][^\n]*/g);
  await snap(p, 'core-parent-workspace-X-018', '03-many-items', true);
  const Q = await open({ browser }); await Q.page.route('**/rest/v1/**', async r => { await new Promise(x => setTimeout(x, 4000)); r.continue().catch(() => {}); });
  await Q.page.goto(BASE + '/parent'); await Q.page.getByLabel('Email address', { exact: true }).fill(EM('parentD')); await Q.page.getByLabel('Password', { exact: true }).fill(PW); await Q.page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await Q.page.waitForTimeout(2500); await snap(Q.page, 'core-parent-workspace-X-018', '01-loading'); out.loading = (await body(Q.page)).slice(0, 150);
  await Q.page.unroute('**/rest/v1/**'); await Q.page.waitForTimeout(8000); out.emptyNoFamily = (await body(Q.page)).slice(0, 200); await snap(Q.page, 'core-parent-workspace-X-018', '02-empty'); await Q.ctx.close();
  N.uiStates = out;
});
const A = await open({ browser }); const a = A.page; await login(a, 'parentA'); await a.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await a.waitForTimeout(2500);
await R('attDate', async () => {
  const out = {}; let calls = 0; a.on('request', r => { if (r.url().includes('get_parent_attendance_sessions')) calls++; });
  const f = a.getByLabel('Attendance class date', { exact: true });
  for (const v of ['2026-02-30', 'abc', '', '2026-12-05']) { const n = calls; await f.fill(v); await a.getByRole('button', { name: 'Refresh attendance', exact: true }).click().catch(() => {}); await a.waitForTimeout(2500); out[v || 'empty'] = { alerts: await alerts(a), request: calls > n }; if (v === '2026-02-30') { await f.scrollIntoViewIfNeeded(); await snap(a, 'parent-prd-trace-X-139', '01-feb30'); await snap(a, 'parent-attendance-X-022', '01-malformed-date'); } }
  await f.fill('2026-12-06'); await a.getByRole('button', { name: 'Refresh attendance', exact: true }).click(); await a.waitForTimeout(2500); out.usableAfter = ((await body(a)).match(/Coach recorded[^\n]*/g) || []).join('|');
  await snap(a, 'parent-attendance-X-022', '02-usable-after'); N.attDate = out;
});
await R('observability', async () => {
  const cons = []; a.on('console', m => cons.push(m.text()));
  await a.route('**/rest/v1/rpc/get_parent_attendance_sessions', r => r.fulfill({ status: 503, body: '{"message":"QA forced"}', contentType: 'application/json' }));
  await a.getByRole('button', { name: 'Refresh attendance', exact: true }).click(); await a.waitForTimeout(3000);
  N.observability = { alerts: await alerts(a), consoleLeaks: cons.filter(c => /eyJ|Mira|Ravi|password|@example/.test(c)).length, consoleCount: cons.length };
  await a.getByText('Class attendance', { exact: true }).scrollIntoViewIfNeeded(); await snap(a, 'parent-attendance-X-019', '01-failure-reference');
  await a.unroute('**/rest/v1/rpc/get_parent_attendance_sessions');
});
await R('compliance', async () => {
  const out = {};
  for (const t of ['Home', 'Week', 'Together', 'Explore']) { await a.getByRole('tab', { name: 'Parent ' + t, exact: true }).click(); await a.waitForTimeout(1500); out[t] = ((await body(a)).match(/[^\n]*(GDPR|DPDP|COPPA|complian|certified|legally)[^\n]*/gi) || []).join(' | '); }
  await snap(a, 'parent-prd-trace-X-208', '01-explore', true); N.compliance = out;
});
await R('resume', async () => {
  const fams = []; for (let i = 0; i < 2; i++) { const Q = await open({ browser }); await login(Q.page, 'parentA'); fams.push((await api('GET', '/rest/v1/parent_families?select=id,name', null, Q.page.__token)).text); if (i === 1) await snap(Q.page, 'parent-prd-trace-X-020', '01-resumed-same-family'); await Q.ctx.close(); }
  N.resume = { fams, same: fams[0] === fams[1] && JSON.parse(fams[0]).length === 1 };
});
await R('recovery', async () => {
  const Q = await open({ browser }); const q = Q.page; await q.goto(BASE + '/parent');
  await q.getByRole('button', { name: /Forgot password/ }).click(); await q.waitForTimeout(1500);
  const t1 = (await body(q)).slice(0, 600); await snap(q, 'parent-prd-trace-X-010', '01-forgot-password');
  const btn = q.getByRole('button', { name: /Send|reset|link/i }).first(); const em = q.getByLabel('Email address', { exact: true });
  if (await em.count()) await em.fill(EM('parentA')); if (await btn.count()) { await btn.click(); await q.waitForTimeout(3000); }
  N.recovery = { screen: t1.replace(/\n/g, ' | '), after: ((await body(q)).slice(0, 500)).replace(/\n/g, ' | '), alerts: await alerts(q) };
  await snap(q, 'parent-prd-trace-X-010', '02-after-request'); await Q.ctx.close();
});
save(ONLY ? 'diag-14b.json' : 'diag-14.json', N); await browser.close();
