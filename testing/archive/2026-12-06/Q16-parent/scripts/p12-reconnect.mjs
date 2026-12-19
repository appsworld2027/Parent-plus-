import { BASE, state, save, launch, page, shot, note, flush, result } from './lib.mjs';
const b = await launch();
const H = (p) => ({ by: n => p.getByRole('button', { name: n, exact: true }), lbl: n => p.getByLabel(n, { exact: true }), body: async () => p.locator('body').innerText() });
async function step(p, id, fn) { try { await fn(); } catch (e) { note(id, 'STEP ERROR ' + String(e).split('\n')[0].slice(0, 300)); try { await shot(p, id, 'zz-step-error'); } catch {} } }
async function signIn(p, url, email, ready) { const h = H(p); await p.goto(BASE + url, { waitUntil: 'networkidle' }); await h.lbl('Email address').fill(email); await h.lbl('Password').fill(state.pw); await h.by('Sign in').click(); await ready.waitFor({ timeout: 30000 }); await p.waitForTimeout(2500); }
const C = await page(b), A = await page(b); const c = H(C), a = H(A);
await signIn(C, '/', state.coachEmail, C.getByRole('tab', { name: 'Students', exact: true }));
await signIn(A, '/parent', state.parentA, A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }));
await step(C, 'reinvite', async () => {
  await C.getByRole('tab', { name: 'Students', exact: true }).click(); await c.by('View profile for ' + state.student).click(); await C.waitForTimeout(2500);
  await c.lbl('Invitation guardian email').fill(state.parentA);
  await C.getByRole('checkbox', { name: 'I checked the intended guardian email', exact: true }).click();
  await c.by('Create Parent invitation').click(); const code = c.lbl('Parent invitation code'); await code.waitFor({ timeout: 20000 });
  state.code2 = (await code.innerText()).trim(); save();
  await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click();
  await A.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await a.by('Connect a coach').click();
  await a.lbl('Child receiving this feedback').selectOption({ label: state.childA });
  await a.lbl('Coach invitation code').fill(state.code2); await a.by('Review coach invitation').click();
  await A.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).click({ timeout: 20000 });
  await a.by('Request coach approval').click(); await A.getByText(/Connection request sent\./).first().waitFor({ timeout: 25000 });
  await C.reload({ waitUntil: 'networkidle' }); await C.getByRole('tab', { name: 'Students', exact: true }).click({ timeout: 30000 }); await c.by('View profile for ' + state.student).click();
  await C.getByRole('checkbox', { name: 'I verified the guardian and child match for ' + state.student, exact: true }).click({ timeout: 25000 });
  await c.by('Approve Parent connection for ' + state.student).click(); await C.waitForTimeout(4000);
  note('reconnect', 'approved');
});
await step(A, 'pre-feedback', async () => {
  await A.reload({ waitUntil: 'networkidle' }); await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 25000 }); await A.waitForTimeout(3000);
  const t = await a.body(); state.afterReconnectOldNote = t.includes(state.note); save(); note('old-note-after-reconnect', String(state.afterReconnectOldNote));
});
await step(C, 'feedback2', async () => {
  state.note2 = `Fictional note two ${state.run}: Aarav helped a friend clean the brushes.`; save();
  await C.getByRole('tab', { name: 'Post', exact: true }).click(); await C.waitForTimeout(1500);
  await c.by('Start a new update').click().catch(() => {}); await C.waitForTimeout(800);
  await c.lbl('Feedback batch').selectOption({ label: state.batch }); await C.getByRole('button', { name: /^One child/ }).click();
  await C.getByRole('button', { name: state.student }).first().click(); await c.lbl('Observation text').fill(state.note2);
  await c.by('Save feedback').click(); await C.waitForTimeout(4000);
  await c.by('Review and share to Parent').click(); await C.waitForTimeout(3000);
  await C.getByRole('checkbox', { name: 'I reviewed the feedback, recipients and media for parents', exact: true }).click();
  await c.by('Share approved feedback to Parent').click(); await C.waitForTimeout(5000);
  await shot(C, 'Q16-SETUP', '10-coach-feedback2-shared');
});
await step(A, 'child-progress-timeline-X-002', async () => {
  await A.reload({ waitUntil: 'networkidle' }); await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 25000 }); await A.waitForTimeout(3500);
  const t = await a.body(); const i1 = t.indexOf(state.note2), i0 = t.indexOf(state.note);
  const badge = (t.match(/[^\n]*new update[s]? from your coach[^\n]*/) || ['none'])[0];
  state.timeline = { i0, i1, badge, oldVisible: i0 >= 0 }; save(); note('timeline', JSON.stringify(state.timeline));
  await A.getByText('From coaches').first().scrollIntoViewIfNeeded(); await shot(A, 'child-progress-timeline-X-002', '01-timeline');
  await A.getByText(/new update/).first().scrollIntoViewIfNeeded().catch(() => {}); await shot(A, 'parent-notification-badge-X-002', '01-badge-before');
  if (await a.by('Mark as read').count()) { await a.by('Mark as read').click(); await A.waitForTimeout(2000); }
  const t2 = await a.body(); state.badgeAfterRead = (t2.match(/[^\n]*new update[s]? from your coach[^\n]*/) || ['none'])[0]; save();
  await shot(A, 'parent-notification-badge-X-002', '02-after-mark-read');
  await A.reload({ waitUntil: 'networkidle' }); await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 25000 }); await A.waitForTimeout(3000);
  state.badgeAfterReload = ((await a.body()).match(/[^\n]*new update[s]? from your coach[^\n]*/) || ['none'])[0]; save();
  await shot(A, 'parent-notification-badge-X-002', '03-after-reload'); note('badge', `${badge} -> ${state.badgeAfterRead} -> reload ${state.badgeAfterReload}`);
});
await step(A, 'parent-quick-signals-X-002', async () => {
  const t0 = await a.body(); note('sig-before', (t0.match(/[^\n]*sent to coach at[^\n]*/) || ['none'])[0]);
  await a.by('Missing today').click(); await A.waitForTimeout(3000);
  const t1 = await a.body(); const s1 = (t1.match(/[^\n]*sent to coach at[^\n]*/) || ['none'])[0];
  await A.getByText('Today’s class').first().scrollIntoViewIfNeeded(); await shot(A, 'parent-quick-signals-X-002', '01-changed-to-missing');
  await C.reload({ waitUntil: 'networkidle' }); await C.getByRole('tab', { name: 'Today', exact: true }).click({ timeout: 30000 }); await C.waitForTimeout(3500);
  const tc = await c.body(); const cs = (tc.match(/[^\n]*(Running late|Missing today|Dropped off) · [0-9:]+[^\n]*/g) || []);
  await C.getByText(/Missing today/).first().scrollIntoViewIfNeeded().catch(() => {}); await shot(C, 'parent-quick-signals-X-002', '02-coach-sees-latest');
  // double tap undo
  let rpc = 0; A.on('request', r => { if (r.url().includes('parent_signal') || r.url().includes('signal')) if (r.method() !== 'GET') rpc++; });
  await a.by('Undo').dblclick().catch(() => {}); await A.waitForTimeout(3500);
  const t2 = await a.body(); const s2 = (t2.match(/[^\n]*(sent to coach at|Tell your coach in one tap)[^\n]*/) || ['none'])[0];
  await A.getByText('Today’s class').first().scrollIntoViewIfNeeded(); await shot(A, 'parent-quick-signals-X-008', '01-double-undo');
  state.sig = { s1, coach: cs, s2, undoWrites: rpc }; save(); note('sig', JSON.stringify(state.sig));
  // reload persists
  await A.reload({ waitUntil: 'networkidle' }); await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 25000 }); await A.waitForTimeout(3000);
  state.sigReload = ((await a.body()).match(/[^\n]*(sent to coach at|Tell your coach in one tap)[^\n]*/) || ['none'])[0]; save(); note('sig-reload', state.sigReload);
  await A.getByText('Today’s class').first().scrollIntoViewIfNeeded(); await shot(A, 'parent-quick-signals-X-006', '01-after-reload');
});
await step(A, 'parent-reactions-X-008', async () => {
  await A.getByText(state.note2).first().scrollIntoViewIfNeeded();
  const card = A.locator('div').filter({ hasText: state.note2 }).filter({ has: A.getByRole('button', { name: 'Helpful', exact: true }) }).last();
  let w = 0; A.on('request', r => { if (/reaction/i.test(r.url()) && r.method() !== 'GET') w++; });
  await card.getByRole('button', { name: 'Helpful', exact: true }).dblclick(); await A.waitForTimeout(3500);
  await A.getByText(state.note2).first().scrollIntoViewIfNeeded(); await shot(A, 'parent-reactions-X-008', '01-double-tap-helpful');
  await C.reload({ waitUntil: 'networkidle' }); await C.getByRole('tab', { name: 'Today', exact: true }).click({ timeout: 30000 }); await C.waitForTimeout(3500);
  const tc = await c.body(); state.react2 = { writes: w, coach: (tc.match(/[^\n]*(Thank you|Helpful|We will try this) ×[0-9]+[^\n]*/g) || []), coachHasChildText: tc.includes(state.note2) }; save(); note('react2', JSON.stringify(state.react2));
  await C.getByText(/Helpful ×/).first().scrollIntoViewIfNeeded().catch(() => {}); await shot(C, 'parent-reactions-X-002', '01-coach-counts');
});
for (const [n, p] of [['C', C], ['A', A]]) note('diag-' + n, JSON.stringify({ console: p._diag.console.filter(x => !x.includes('lock')).slice(0, 8), failed: p._diag.failed.slice(0, 12), requests: p._diag.requests }));
flush('p12'); await b.close();
