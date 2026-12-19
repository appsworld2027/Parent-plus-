// Failure/recovery at the last step (forced 503 or offline), then retry; and lost-response-after-save (server saves, client loses the reply).
// For each case: screenshot after the failure and after the retry; count stored records with the parent's own token.
import { open, login, api, save, snap, body, signup, EM, PW } from './lib.mjs';
const only = process.argv[2];
const R = [];
function failNext(page, pred, mode = '503') {
  const st = { hits: 0 };
  const h = async route => {
    const req = route.request();
    if (st.hits === 0 && req.url().includes('supabase.co') && pred(req)) {
      st.hits++;
      if (mode === 'lost') { const resp = await route.fetch(); st.savedStatus = resp.status(); return route.abort('failed'); }
      if (mode === 'abort') return route.abort('internetdisconnected');
      return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"QA forced 503"}' });
    }
    return route.continue();
  };
  page.route('**/*', h); st.off = () => page.unroute('**/*', h); return st;
}
const nonGet = r => r.method() !== 'GET' && !r.url().includes('/rpc/get_');
const alerts = async page => (await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0, 300);
async function run(id, page, { open: o, fill, submit, pred = nonGet, mode = '503', count, field }) {
  const rec = { id, mode };
  try {
    if (o) await o(); if (fill) await fill();
    const st = failNext(page, pred, mode);
    await submit(); await page.waitForTimeout(4000);
    rec.hits = st.hits; rec.savedStatus = st.savedStatus; rec.alerts1 = await alerts(page);
    rec.kept = field ? await page.getByLabel(field, { exact: true }).first().inputValue().catch(() => 'field gone') : 'n/a';
    rec.claimedSuccess1 = ((await body(page)).match(/[^\n]*(saved|Saved|sent|Sent|added|Added|✓)[^\n]*/g) || []).slice(0, 4).join(' | ');
    await snap(page, id, '01-after-failure');
    await st.off(); await page.waitForTimeout(500);
    if (field && rec.kept === 'field gone') { if (o) await o(); if (fill) await fill(); }
    await submit(); await page.waitForTimeout(4500);
    rec.alerts2 = await alerts(page);
    await snap(page, id, '02-after-retry');
    if (count) rec.count = await count();
  } catch (e) { rec.err = String(e).slice(0, 250); await snap(page, id, '99-error').catch(() => {}); }
  R.push(rec); console.log(JSON.stringify(rec));
}
const P = await open(); const page = P.page; await login(page, 'parentA'); const tok = () => page.__token;
await page.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await page.waitForTimeout(2500);
const cnt = async (q, re) => { const t = (await api('GET', q, null, tok())).text; return (t.match(re) || []).length; };
const tab = async t => { await page.getByRole('tab', { name: 'Parent ' + t, exact: true }).click(); await page.waitForTimeout(1200); };
const want = id => !only || only.split(',').includes(id);
// P2.2 family summary: add a child
if (want('X-040')) await run('parent-prd-trace-X-040', page, { field: 'Child name',
  open: async () => { await page.getByRole('button', { name: 'Add a child', exact: true }).first().click(); },
  fill: async () => { await page.getByLabel('Child name', { exact: true }).fill('Asha Retry'); },
  submit: async () => { const s = page.getByRole('button', { name: 'Save child', exact: true }); await s.scrollIntoViewIfNeeded(); await s.click(); },
  count: () => cnt('/rest/v1/family_children?select=name', /Asha Retry/g) });
// P2.1 action queue: reminder (to-do)
if (want('X-032')) await run('parent-prd-trace-X-032', page, { field: 'Reminder',
  open: async () => { await tab('Explore'); await page.getByRole('button', { name: 'Add a reminder', exact: true }).click(); },
  fill: async () => { await page.getByLabel('Reminder', { exact: true }).fill('Q43 retry reminder'); },
  submit: async () => { await page.getByRole('button', { name: 'Save family record', exact: true }).click(); },
  count: () => cnt('/rest/v1/family_todos?select=title', /Q43 retry reminder/g) });
// P2.3 weekly preparation: family plan
if (want('X-051')) await run('parent-prd-trace-X-051', page, { field: 'Family plan title',
  open: async () => { await tab('Explore'); await page.getByRole('button', { name: 'Add a family plan', exact: true }).click(); },
  fill: async () => { await page.getByLabel('Family plan title', { exact: true }).fill('Q43 retry plan'); await page.getByLabel('Family plan date', { exact: true }).fill('2026-12-08'); await page.getByLabel('Family plan start time', { exact: true }).fill('10:00'); await page.getByLabel('Family plan end time', { exact: true }).fill('11:00'); },
  submit: async () => { await page.getByRole('button', { name: 'Save family record', exact: true }).click(); },
  count: () => cnt('/rest/v1/family_events?select=title', /Q43 retry plan/g) });
// P3.1 calendar: Week > Add (plan from the calendar)
if (want('X-059')) await run('parent-prd-trace-X-059', page, { field: 'Family plan title', mode: 'abort',
  open: async () => { await tab('Week'); await page.getByRole('button', { name: 'Add', exact: true }).first().click(); },
  fill: async () => { await page.getByLabel('Family plan title', { exact: true }).fill('Q43 calendar retry'); await page.getByLabel('Family plan date', { exact: true }).fill('2026-12-09'); await page.getByLabel('Family plan start time', { exact: true }).fill('16:00'); await page.getByLabel('Family plan end time', { exact: true }).fill('17:00'); },
  submit: async () => { await page.getByRole('button', { name: 'Save family record', exact: true }).click(); },
  count: () => cnt('/rest/v1/family_events?select=title', /Q43 calendar retry/g) });
// workspace X-014: moment while offline
if (want('W-014')) {
  const rec = { id: 'core-parent-workspace-X-014', mode: 'offline' };
  try {
    await tab('Explore'); await page.getByRole('button', { name: 'Save a family memory', exact: true }).click();
    await page.getByLabel('Family moment', { exact: true }).fill('Q43 offline moment'); await page.getByLabel('Together minutes', { exact: true }).fill('15');
    await P.ctx.setOffline(true); await page.getByRole('button', { name: 'Save family record', exact: true }).click(); await page.waitForTimeout(4000);
    rec.alerts1 = await alerts(page); rec.kept = await page.getByLabel('Family moment', { exact: true }).inputValue().catch(() => 'field gone');
    await snap(page, rec.id, '01-offline-save'); await P.ctx.setOffline(false); await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Save family record', exact: true }).click(); await page.waitForTimeout(4500);
    rec.alerts2 = await alerts(page); await snap(page, rec.id, '02-reconnected-retry');
    rec.count = await cnt('/rest/v1/family_moments?select=note', /Q43 offline moment/g);
  } catch (e) { rec.err = String(e).slice(0, 250); await P.ctx.setOffline(false); }
  R.push(rec); console.log(JSON.stringify(rec));
}
// P6.1 activity discovery: Together > Try … > save time
if (want('X-129')) {
  const rec = { id: 'parent-prd-trace-X-129' };
  try {
    await tab('Together'); await page.getByRole('button', { name: 'Try Paper boat race', exact: true }).click(); await page.waitForTimeout(1200);
    const names = await page.evaluate(() => [...document.querySelectorAll('[role=button],button,input')].map(e => (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 40)).filter(Boolean));
    rec.controls = names.filter(n => /did|save|minute|time/i.test(n)).join(' ; ');
    const btn = page.getByRole('button', { name: /We did this|save time/i }).first();
    const st = failNext(page, nonGet); await btn.click(); await page.waitForTimeout(4000);
    rec.hits = st.hits; rec.alerts1 = await alerts(page); await snap(page, rec.id, '01-after-failure');
    await st.off(); await btn.click().catch(async () => { await page.getByRole('button', { name: /We did this|save time/i }).first().click(); }); await page.waitForTimeout(4500);
    rec.alerts2 = await alerts(page); await snap(page, rec.id, '02-after-retry');
    rec.count = await cnt('/rest/v1/family_moments?select=note,minutes', /Paper boat/gi);
  } catch (e) { rec.err = String(e).slice(0, 250); await snap(page, rec.id, '99-error').catch(() => {}); }
  R.push(rec); console.log(JSON.stringify(rec));
}
// P7.1 attendance refresh fails then retry
if (want('X-137')) await run('parent-prd-trace-X-137', page, { pred: r => r.url().includes('get_parent_attendance_sessions'),
  open: async () => { await tab('Home'); await page.getByRole('button', { name: 'Refresh attendance', exact: true }).scrollIntoViewIfNeeded(); },
  submit: async () => { await page.getByRole('button', { name: 'Refresh attendance', exact: true }).click(); } });
// P7.3 reaction fails then retry
if (want('X-156')) await run('parent-prd-trace-X-156', page, { pred: r => r.url().includes('react_to_feedback'),
  open: async () => { await tab('Home'); await page.getByRole('button', { name: 'Helpful', exact: true }).first().scrollIntoViewIfNeeded(); },
  submit: async () => { await page.getByRole('button', { name: 'Helpful', exact: true }).first().click(); },
  count: () => cnt('/rest/v1/feedback_reactions?select=reaction', /"reaction"/g) });
// P10.1 notification centre: Mark as read fails then retry
if (want('X-191')) await run('parent-prd-trace-X-191', page, {
  open: async () => { await tab('Home'); await page.getByRole('button', { name: 'Mark as read', exact: true }).scrollIntoViewIfNeeded(); },
  submit: async () => { await page.getByRole('button', { name: 'Mark as read', exact: true }).click().catch(() => {}); } });
// P11.1 media choices save fails then retry
if (want('X-210')) {
  const rec = { id: 'parent-prd-trace-X-210' };
  try {
    await tab('Explore'); await page.getByRole('button', { name: /^Media permissions for/ }).click(); await page.waitForTimeout(1500);
    const names = await page.evaluate(() => [...document.querySelectorAll('[role=button],button,[role=checkbox],[role=switch],[role=radio]')].map(e => (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 60)).filter(Boolean));
    rec.controls = names.join(' ; ').slice(0, 600);
    await page.getByRole('checkbox', { name: 'Allow class photos of my child', exact: true }).click().catch(() => page.getByRole('switch', { name: 'Allow class photos of my child' }).click());
    await page.getByRole('checkbox', { name: 'I am the guardian and confirm these choices', exact: true }).click();
    const saveB = page.getByRole('button', { name: 'Save my media choices', exact: true });
    const st = failNext(page, nonGet); await saveB.click(); await page.waitForTimeout(4000);
    rec.hits = st.hits; rec.alerts1 = await alerts(page); await snap(page, rec.id, '01-after-failure');
    await st.off(); rec.guardianStillTicked = await page.getByRole('checkbox', { name: 'I am the guardian and confirm these choices', exact: true }).isChecked().catch(() => 'gone'); if (rec.guardianStillTicked === false) await page.getByRole('checkbox', { name: 'I am the guardian and confirm these choices', exact: true }).click(); await saveB.click().catch(e => rec.retryErr = String(e).slice(0, 100)); await page.waitForTimeout(4500);
    rec.alerts2 = await alerts(page); rec.status2 = (await page.getByRole('status').allInnerTexts()).join(' / ').slice(0, 200); await snap(page, rec.id, '02-after-retry');
    await page.getByRole('button', { name: 'Close Parent form', exact: true }).click().catch(() => {});
    rec.perm = (await api('POST', '/rest/v1/rpc/get_parent_media_permissions', {}, tok())).text.slice(0, 400);
  } catch (e) { rec.err = String(e).slice(0, 250); await snap(page, rec.id, '99-error').catch(() => {}); }
  R.push(rec); console.log(JSON.stringify(rec));
}
// P11.3 report conversation fails then retry
if (want('X-229')) await run('parent-prd-trace-X-229', page, { field: 'Reason for report',
  open: async () => { await tab('Home'); await page.getByRole('button', { name: 'Report conversation', exact: true }).first().click(); await page.waitForTimeout(500); },
  fill: async () => { await page.getByLabel('Reason for report', { exact: true }).fill('Q43 fictional QA report; please ignore'); },
  submit: async () => { await page.getByRole('button', { name: 'Send report', exact: true }).click(); } });
// lost response after save: to-do (workspace X-015), reaction (reactions X-011), signal (signals X-011)
if (want('W-015')) await run('core-parent-workspace-X-015', page, { mode: 'lost', field: 'Reminder',
  open: async () => { await tab('Explore'); await page.getByRole('button', { name: 'Add a reminder', exact: true }).click(); },
  fill: async () => { await page.getByLabel('Reminder', { exact: true }).fill('Q43 lost-reply reminder'); },
  submit: async () => { await page.getByRole('button', { name: 'Save family record', exact: true }).click(); },
  count: () => cnt('/rest/v1/family_todos?select=title', /Q43 lost-reply reminder/g) });
if (want('R-011')) await run('parent-reactions-X-011', page, { mode: 'lost', pred: r => r.url().includes('react_to_feedback'),
  open: async () => { await tab('Home'); await page.getByRole('button', { name: 'We will try this', exact: true }).first().scrollIntoViewIfNeeded(); },
  submit: async () => { await page.getByRole('button', { name: 'We will try this', exact: true }).first().click(); },
  count: () => cnt('/rest/v1/feedback_reactions?select=reaction', /"reaction"/g) });
if (want('S-011')) await run('parent-quick-signals-X-011', page, { mode: 'lost', pred: r => r.url().includes('send_parent_signal'),
  open: async () => { await tab('Home'); await page.getByRole('button', { name: 'Dropped off', exact: true }).nth(1).scrollIntoViewIfNeeded(); },
  submit: async () => { await page.getByRole('button', { name: 'Dropped off', exact: true }).nth(1).click(); },
  count: async () => (await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, tok())).text.replace(/"(student_id|session_id|child_id)":"[^"]+",?/g, '').slice(0, 600) });
const bt = await body(page); await snap(page, 'Q43-FAIL', 'end-home', true);
save(`diag-08-failures${only ? '-' + only : ''}.json`, { R, diag: P.diag }); await P.browser.close();
