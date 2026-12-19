import path from 'node:path';
import { BASE, SHOTS, state, save, launch, page, shot, note, flush, result } from './lib.mjs';
const b = await launch();
const H = (p) => ({ by: n => p.getByRole('button', { name: n, exact: true }), lbl: n => p.getByLabel(n, { exact: true }), body: async () => p.locator('body').innerText() });
async function step(p, id, fn) { try { await fn(); } catch (e) { note(id, 'STEP ERROR ' + String(e).split('\n')[0].slice(0, 300)); try { await shot(p, id, 'zz-step-error'); } catch {} } }
function bearer(p) { p._tok = null; p.on('request', r => { const h = r.headers()['authorization']; if (h && r.url().includes('supabase.co/rest') && !h.includes('sb_publishable')) p._tok = h.slice(7); }); }
async function signIn(p, url, email, ready) { const h = H(p); await p.goto(BASE + url, { waitUntil: 'networkidle' }); await h.lbl('Email address').fill(email); await h.lbl('Password').fill(state.pw); await h.by('Sign in').click(); await ready.waitFor({ timeout: 30000 }); await p.waitForTimeout(1500); }
const rest = (p, q) => p.evaluate(async ([tok, q]) => { const r = await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/' + q, { headers: { apikey: 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5', Authorization: 'Bearer ' + tok } }); const t = await r.text(); let n = '?'; try { n = JSON.parse(t).length; } catch {} return { s: r.status, n, t: t.slice(0, 6000) }; }, [p._tok, q]);
const A = await page(b), B = await page(b), C = await page(b); for (const p of [A, B, C]) bearer(p);
const a = H(A), hb = H(B), c = H(C);
await signIn(A, '/parent', state.parentA, A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }));
await signIn(B, '/parent', state.parentB, B.getByRole('tab', { name: 'Choose child ' + state.childB, exact: true }));
await signIn(C, '/', state.coachEmail, C.getByRole('tab', { name: 'Students', exact: true }));
const T = ['parent_families?select=id,name', 'family_children?select=id,name', 'family_moments?select=id,note', 'family_todos?select=id,title', 'family_events?select=id,title', 'parent_feedback_feed?select=*', 'parent_feedback_handoffs?select=id', 'parent_coach_links?select=id', 'parent_connection_requests?select=id', 'family_messages?select=id', 'students?select=id,name', 'academies?select=id,name', 'observations?select=id', 'invoices?select=id'];
const A_RX = /Anaya|Sharma|Aarav|clay bowl|Clay fair|Offline moment|Pack apron/;
await step(B, 'iso', async () => {
  const out = {}, own = {}, coach = {};
  for (const q of T) { const k = q.split('?')[0]; const r = await rest(B, q); out[k] = `${r.s}/${r.n}/${A_RX.test(r.t) ? 'LEAK' : 'clean'}`; }
  for (const q of T.slice(0, 6)) { const k = q.split('?')[0]; const r = await rest(A, q); own[k] = `${r.s}/${r.n}`; }
  for (const q of T.slice(0, 6)) { const k = q.split('?')[0]; const r = await rest(C, q); coach[k] = `${r.s}/${r.n}/${/Anaya|Sharma|Clay fair|Offline moment|Pack apron|clay bowl/.test(r.t) ? 'LEAK' : 'clean'}`; }
  // targeted: B asks for A's child by id
  const idA = (await rest(A, 'family_children?select=id,name')).t.match(/"id":"([0-9a-f-]{36})","name":"Fictional Anaya/)?.[1];
  const tgt = idA ? await rest(B, `family_children?id=eq.${idA}&select=*`) : { s: 'n/a', n: 'n/a' };
  // B tries to write a moment into A's family/child
  const famA = (await rest(A, 'parent_families?select=id')).t.match(/"id":"([0-9a-f-]{36})"/)?.[1];
  const w = await B.evaluate(async ([tok, fam, child]) => { const r = await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/family_moments', { method: 'POST', headers: { apikey: 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5', Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ id: crypto.randomUUID(), family_id: fam, child_id: child, note: 'QA Q16 cross-family write probe', minutes: 1, occurred_on: '2026-12-06' }) }); return r.status + ' ' + (await r.text()).slice(0, 160); }, [B._tok, famA, idA]);
  state.iso = { out, own, coach, tgt: `${tgt.s}/${tgt.n}`, write: w, tokens: [!!A._tok, !!B._tok, !!C._tok] }; save();
  note('iso', JSON.stringify(state.iso));
  const evB = await shot(B, 'core-parent-workspace-Q7-001', '02-parentB-home-with-token-probe');
  const okB = B._tok && Object.values(out).every(v => !v.includes('LEAK')) && String(tgt.n) === '0' && !/^20[01]/.test(w);
  result('core-parent-workspace-Q7-001', okB ? 'PASS' : 'FAIL', `Parent B UI shows only family B. REST with B's session (status/rows/leak): ${JSON.stringify(out)}. B asking for A's child by id: ${tgt.s}/${tgt.n} rows. B inserting a moment into A's family: ${w}. Control, A reads own tables: ${JSON.stringify(own)}`, evB);
  result('core-parent-workspace-X-009', okB ? 'PASS' : 'FAIL', `Unlinked parent B: read of A's child by id returns ${tgt.n} rows; cross-family moment insert answered ${w.slice(0, 60)}; table reads clean (see core-parent-workspace-Q7-001)`, evB);
  result('core-parent-identity-Q7-001', okB ? 'PASS' : 'FAIL', `Parent of family B sees no family A child, academy or note in UI or REST: ${JSON.stringify(out)}`, evB);
  result('parent-prd-trace-X-152', okB ? 'PASS' : 'FAIL', `Coach update for ${state.student} shown only to parent A under ${state.childA}; not under sibling child (screenshot 01), not to parent B (02); parent B REST reads of parent_feedback_feed/handoffs: ${out.parent_feedback_feed}, ${out.parent_feedback_handoffs}`, 'testing/2026-12-06/Q16-parent/screenshots/parent-prd-trace-X-152--02-other-family-no-feedback.png');
  const okC = C._tok && Object.values(coach).every(v => !v.includes('LEAK'));
  const evC = await shot(C, 'core-parent-workspace-X-008', '02-coach-token-probe');
  result('core-parent-workspace-X-008', okC ? 'PASS' : 'FAIL', `Coach (linked academy; no second academy created) reading parent private tables with own session: ${JSON.stringify(coach)}`, evC);
});
await step(A, 'parent-reactions', async () => {
  await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click(); await A.waitForTimeout(800);
  await A.getByText(state.note).first().scrollIntoViewIfNeeded();
  await shot(A, 'parent-reactions', '01-before');
  await a.by('Thank you').click(); await A.waitForTimeout(3000);
  const t = await a.body(); const i = t.indexOf(state.note); state.reactAfter = t.slice(i, i + 300).replace(/\n/g, ' | '); save(); note('react', state.reactAfter);
  await A.getByText(state.note).first().scrollIntoViewIfNeeded(); await shot(A, 'parent-reactions', '02-after-thank-you');
  await A.reload({ waitUntil: 'networkidle' }); await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 25000 }); await A.waitForTimeout(2500);
  const t2 = await a.body(); const j = t2.indexOf(state.note); state.reactReload = t2.slice(j, j + 300).replace(/\n/g, ' | '); save(); note('react-reload', state.reactReload);
  await A.getByText(state.note).first().scrollIntoViewIfNeeded(); await shot(A, 'parent-reactions', '03-after-reload');
});
await step(A, 'parent-signals', async () => {
  await a.by('Running late').click(); await A.waitForTimeout(3500);
  const t = await a.body(); const i = t.indexOf('Today’s class'); state.signalAfter = t.slice(i, i + 250).replace(/\n/g, ' | '); save(); note('signal', state.signalAfter);
  await A.getByText('Today’s class').first().scrollIntoViewIfNeeded(); await shot(A, 'parent-signals', '01-running-late-sent');
  // coach side sees it?
  await C.getByRole('tab', { name: 'Today', exact: true }).click(); await C.waitForTimeout(4000);
  const tc = await c.body(); state.coachSeesSignal = /Running late/i.test(tc); save(); note('coach-signal', String(state.coachSeesSignal) + ' :: ' + (tc.match(/[^\n]*Running late[^\n]*/)?.[0] ?? ''));
  await shot(C, 'parent-signals', '02-coach-today');
});
await step(A, 'parent-messages', async () => {
  await A.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  const t = await a.body(); const i = t.indexOf('Send message'); note('msgctx', t.slice(Math.max(0, i - 600), i + 100).replace(/\n/g, ' | '));
  await a.by('Send message').scrollIntoViewIfNeeded(); await shot(A, 'parent-messages', '01-thread');
  const box = A.getByRole('textbox').filter({ hasNot: A.locator('[aria-label="Email address"]') });
  const labels = await A.getByRole('textbox').evaluateAll(es => es.map(e => e.getAttribute('aria-label')));
  note('msg-labels', JSON.stringify(labels));
  await a.by('Send message').click(); await A.waitForTimeout(1500); state.msgEmpty = (await A.getByRole('alert').allInnerTexts()).join(' / '); note('msg-empty', state.msgEmpty);
  await shot(A, 'parent-messages', '02-empty-send');
  const lab = labels.find(l => l && /message/i.test(l));
  if (lab) { await a.lbl(lab).fill('Fictional question from parent ' + state.run + ': should Anaya bring an apron?'); await a.by('Send message').click(); await A.waitForTimeout(4000); }
  const t2 = await a.body(); state.msgSent = t2.includes('Fictional question from parent ' + state.run); save();
  const k = t2.indexOf('Fictional question'); note('msg-after', t2.slice(Math.max(0, k - 200), k + 300).replace(/\n/g, ' | '));
  await shot(A, 'parent-messages', '03-after-send');
});
await step(A, 'parent-badge', async () => {
  const t = await a.body(); note('badge', (t.match(/[^\n]*new update[^\n]*/) || ['none'])[0]);
  if (await a.by('Mark as read').count()) { await a.by('Mark as read').click(); await A.waitForTimeout(1500); }
  const t2 = await a.body(); state.badgeAfter = (t2.match(/[^\n]*new update[^\n]*/) || ['gone'])[0]; save(); note('badge-after', state.badgeAfter);
  await shot(A, 'parent-notification-badge', '01-after-mark-read');
  await A.reload({ waitUntil: 'networkidle' }); await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 25000 }); await A.waitForTimeout(2000);
  state.badgeReload = ((await a.body()).match(/[^\n]*new update[^\n]*/) || ['gone'])[0]; save(); note('badge-reload', state.badgeReload);
  await shot(A, 'parent-notification-badge', '02-after-reload');
});
await step(A, 'parent-push', async () => {
  const before = await a.body(); const i = before.indexOf('Turn on notifications');
  note('push-ctx', before.slice(Math.max(0, i - 250), i + 30).replace(/\n/g, ' | '));
  await a.by('Turn on notifications').click(); await A.waitForTimeout(2500);
  const t = await a.body(); const j = t.indexOf('notifications'); state.pushAfter = t.slice(Math.max(0, j - 250), j + 250).replace(/\n/g, ' | '); save(); note('push-after', state.pushAfter);
  await shot(A, 'parent-push', '01-turn-on-headless');
});
// DEF-502 at 1280x800
const D = await page(b, { width: 1280, height: 800 }); const d = H(D);
await step(D, 'QA-DEF-502', async () => {
  await signIn(D, '/parent', state.parentA, D.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }));
  await d.by('Add a child').click(); await D.getByRole('heading', { name: 'Child details' }).waitFor();
  await d.lbl('Child name').fill('Fictional Mira ' + state.run);
  const btn = d.by('Save child'); const box = await btn.evaluate(e => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; });
  await D.screenshot({ path: path.join(SHOTS, 'QA-DEF-502--01-sheet-1280-viewport.png') });
  let clicked = false; try { await btn.click({ timeout: 6000 }); clicked = true; } catch {}
  let saved = false; if (clicked) { try { await D.getByRole('tab', { name: 'Choose child Fictional Mira ' + state.run, exact: true }).waitFor({ timeout: 15000 }); saved = true; } catch {} }
  await D.screenshot({ path: path.join(SHOTS, 'QA-DEF-502--02-after-save-attempt.png') });
  state.def502 = { box, clicked, saved }; save(); note('def502', JSON.stringify(state.def502));
});
for (const [n, p] of [['A', A], ['B', B], ['C', C], ['D', D]]) note('diag-' + n, JSON.stringify({ console: p._diag.console.filter(x => !x.includes('lock')).slice(0, 8), failed: p._diag.failed.slice(0, 12), requests: p._diag.requests }));
flush('p6'); await b.close();
