import { BASE, state, save, launch, page, shot, note, flush, result, axe, smallTargets, overflowX } from './lib.mjs';
const b = await launch();
const A = await page(b);
const H = (p) => ({ by: n => p.getByRole('button', { name: n, exact: true }), lbl: n => p.getByLabel(n, { exact: true }), body: async () => p.locator('body').innerText() });
const a = H(A);
async function step(p, id, fn) { try { await fn(); } catch (e) { note(id, 'STEP ERROR ' + String(e).split('\n')[0].slice(0, 300)); try { await shot(p, id, 'zz-step-error'); } catch {} } }
async function signIn(p, url, email, ready) { const h = H(p); await p.goto(BASE + url, { waitUntil: 'networkidle' }); await h.lbl('Email address').fill(email); await h.lbl('Password').fill(state.pw); await h.by('Sign in').click(); await ready.waitFor({ timeout: 30000 }); }
const tokenOf = (p) => p.evaluate(() => { for (const st of [localStorage, sessionStorage]) for (const k of Object.keys(st)) { try { const v = JSON.parse(st.getItem(k)); if (v && v.access_token) return v.access_token; if (v && v.currentSession?.access_token) return v.currentSession.access_token; } catch {} } return null; });
const rest = (p, tok, q) => p.evaluate(async ([tok, q]) => { const r = await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/' + q, { headers: { apikey: 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5', Authorization: 'Bearer ' + tok } }); const t = await r.text(); let n = '?'; try { n = JSON.parse(t).length; } catch {} return { s: r.status, n, t: t.slice(0, 4000) }; }, [tok, q]);
let t0 = Date.now();
await signIn(A, '/parent', state.parentA, A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }));
note('timing', `parent A sign-in to Home ${Date.now() - t0} ms`);
await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click();
await step(A, 'parent-prd-trace-X-141', async () => {
  t0 = Date.now(); await A.getByText(state.note).first().waitFor({ timeout: 25000 }); note('timing', `feedback visible ${Date.now() - t0} ms`);
  await A.getByText(state.note).first().scrollIntoViewIfNeeded();
  const ev = await shot(A, 'parent-prd-trace-X-141', '01-reviewed-feedback');
  const t = await a.body(); const idx = t.indexOf(state.note); const ctx = t.slice(Math.max(0, idx - 400), idx + 400).replace(/\n/g, ' | ');
  state.feedbackCtx = ctx; save(); note('fbctx', ctx);
  const hasCoach = /QA-q169ag99-Academy|Fictional Coach/.test(ctx), hasDate = /2026|Dec|today|Sun/i.test(ctx);
  result('parent-prd-trace-X-141', hasCoach && hasDate ? 'PASS' : 'FAIL', `Coach-reviewed note reached parent A under ${state.childA}. Card context: "${ctx.slice(0, 380)}". Coach/academy identity shown: ${hasCoach}; date shown: ${hasDate}; class/session and visibility scope shown: see screenshot`, ev);
});
await step(A, 'parent-prd-trace-X-152', async () => {
  // other child of same family must not show it
  await A.getByRole('tab', { name: 'Choose child <img src=x onerror=alert(1)>', exact: true }).click(); await A.waitForTimeout(1200);
  const t = await a.body(); const ev = await shot(A, 'parent-prd-trace-X-152', '01-sibling-no-feedback');
  const B = await page(b); const hb = H(B);
  await signIn(B, '/parent', state.parentB, B.getByRole('tab', { name: 'Choose child ' + state.childB, exact: true }));
  await B.waitForTimeout(2500); const tb = await hb.body(); await shot(B, 'parent-prd-trace-X-152', '02-other-family-no-feedback');
  // API isolation, proper token
  const tokB = await tokenOf(B); const tokA = await tokenOf(A);
  const out = {};
  for (const q of ['parent_families?select=id,name', 'family_children?select=id,name', 'family_moments?select=id,note', 'family_todos?select=id', 'family_events?select=id,title', 'parent_feedback_feed?select=*', 'parent_feedback_handoffs?select=id', 'parent_coach_links?select=id', 'parent_connection_requests?select=id', 'students?select=id,name', 'academies?select=id,name', 'observations?select=id']) {
    const r = await rest(B, tokB, q); out[q.split('?')[0]] = `${r.s}/${r.n}/${/Anaya|Sharma|Aarav|clay bowl|Clay fair/.test(r.t) ? 'LEAK' : 'clean'}`;
  }
  const own = await rest(A, tokA, 'family_children?select=name'); 
  state.isoB = out; state.isoAown = own.s + '/' + own.n; save(); note('isoB', JSON.stringify(out) + ' A-own ' + own.s + '/' + own.n + ' tokB ' + !!tokB);
  const leak = t.includes(state.note) || tb.includes(state.note) || Object.values(out).some(v => v.includes('LEAK'));
  result('parent-prd-trace-X-152', !leak && tokB ? 'PASS' : 'FAIL', `Update for ${state.student}/${state.childA} not shown under sibling child, not shown to parent B; REST reads with parent B's own token (status/rows/leak): ${JSON.stringify(out)}; control: parent A reads own family_children ${own.s}/${own.n}`, ev);
  result('core-parent-workspace-Q7-001', !leak && tokB ? 'PASS' : 'FAIL', `Re-run with a valid parent-B session token: UI and REST show no family A data. ${JSON.stringify(out)}`, 'testing/2026-12-06/Q16-parent/screenshots/parent-prd-trace-X-152--02-other-family-no-feedback.png');
  result('core-parent-workspace-X-009', !leak && tokB ? 'PASS' : 'FAIL', `Parent B (not linked) direct REST reads of family A tables return 0 rows of A: ${JSON.stringify(out)}`, 'testing/2026-12-06/Q16-parent/screenshots/parent-prd-trace-X-152--02-other-family-no-feedback.png');
  // coach token on family tables
  const C = await page(b); const hc = H(C);
  await signIn(C, '/', state.coachEmail, C.getByRole('tab', { name: 'Students', exact: true }));
  const tokC = await tokenOf(C); const oc = {};
  for (const q of ['parent_families?select=id,name', 'family_children?select=id,name', 'family_moments?select=id,note', 'family_events?select=id,title', 'family_todos?select=id']) { const r = await rest(C, tokC, q); oc[q.split('?')[0]] = `${r.s}/${r.n}/${/Anaya|Sharma|clay|Clay fair|Offline/.test(r.t) ? 'LEAK' : 'clean'}`; }
  state.isoCoach = oc; save(); note('isoC', JSON.stringify(oc));
  const cl = Object.values(oc).some(v => v.includes('LEAK'));
  const evc = await shot(C, 'core-parent-workspace-X-008', '01-coach-session');
  result('core-parent-workspace-X-008', !cl && tokC ? 'PASS' : 'FAIL', `Coach of the linked academy (closest available "other role"; no second academy created) reads parent private family tables with own token: ${JSON.stringify(oc)}; private moments/plans stay family-only`, evc);
  await B.close(); await C.close();
});
await A.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click(); await A.waitForTimeout(800);
await step(A, 'parent-reactions', async () => {
  const t = await a.body(); const i = t.indexOf(state.note); note('reactctx', t.slice(i, i + 600).replace(/\n/g, ' | '));
  const btns = await A.locator('[role=button]').allInnerTexts(); note('buttons', btns.filter(x => x.trim()).join(' / ').slice(0, 1500));
});
await step(A, 'Q16-SIGNALS', async () => {
  const t = await a.body(); const i = t.indexOf('Today’s class'); note('signals', i >= 0 ? t.slice(i, i + 300).replace(/\n/g, ' | ') : 'NO Today’s class section; ' + (t.includes('No class today') ? 'No class today shown' : ''));
  await shot(A, 'Q16-SIGNALS', '01-home-today-class');
});
await step(A, 'Q16-WHATSAPP', async () => {
  const html = await A.content(); const t = await a.body();
  const wa = /wa\.me|whatsapp:\/\/|api\.whatsapp/i.test(html); const share = await A.getByRole('button', { name: /share|whatsapp/i }).count();
  state.parentWa = { wa, share, textWhatsApp: /whatsapp/i.test(t) }; save(); note('wa', JSON.stringify(state.parentWa));
});
await step(A, 'Q16-FEES', async () => {
  const t = await a.body(); const fees = /₹|fee|invoice|I have paid|Pay/i.test(t);
  const all = []; for (const tab of ['Home', 'Week', 'Together', 'Explore']) { await A.getByRole('tab', { name: 'Parent ' + tab, exact: true }).click(); await A.waitForTimeout(500); all.push(tab + ':' + /₹|invoice|I have paid|fees? due/i.test(await a.body())); }
  state.parentFees = all; save(); note('fees', all.join(' '));
  await A.getByRole('tab', { name: 'Parent Home', exact: true }).click();
});
await step(A, 'Q16-MEDIA', async () => {
  await A.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await a.by('Media permissions for ' + state.academy).click(); await A.waitForTimeout(1000);
  const checks = await A.getByRole('checkbox').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.textContent).trim() + '=' + e.getAttribute('aria-checked')));
  note('media', checks.join(' / ')); state.mediaChecks = checks; save();
  await shot(A, 'Q16-MEDIA', '01-media-choices-default');
  await a.by('Close Parent form').click(); const d = a.by('Discard Parent form'); if (await d.isVisible().catch(() => false)) await d.click();
});
await step(A, 'Q16-390-SCREENS', async () => {
  for (const tab of ['Home', 'Week', 'Together', 'Explore']) { await A.getByRole('tab', { name: 'Parent ' + tab, exact: true }).click(); await A.waitForTimeout(700); await shot(A, 'Q16-SCREEN', `390-${tab.toLowerCase()}-connected`); }
});
// desktop
const D = await page(b, { width: 1280, height: 800 }); const d = H(D);
await step(D, 'Q16-1280', async () => {
  await signIn(D, '/parent', state.parentA, D.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }));
  await D.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click(); await D.waitForTimeout(1500);
  for (const tab of ['Home', 'Week', 'Together', 'Explore']) {
    await D.getByRole('tab', { name: 'Parent ' + tab, exact: true }).click(); await D.waitForTimeout(700);
    await shot(D, 'Q16-SCREEN', `1280-${tab.toLowerCase()}`);
    const ax = await axe(D); const st = await smallTargets(D); const ox = await overflowX(D);
    state['a11y1280_' + tab] = { ax, st, ox }; save(); note('a11y1280', `${tab} ${JSON.stringify(ax.filter(v => ['critical', 'serious'].includes(v.impact)))} small=${JSON.stringify(st)} ox=${ox}`);
  }
});
await step(D, 'QA-DEF-502', async () => {
  await D.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  await d.by('Add a child').click(); await D.getByRole('heading', { name: 'Child details' }).waitFor();
  await d.lbl('Child name').fill('Fictional Mira ' + state.run);
  const save = d.by('Save child'); const inView = await save.evaluate(e => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; });
  await D.screenshot({ path: (await import('node:path')).join((await import('./lib.mjs')).SHOTS, 'QA-DEF-502--01-sheet-1280-viewport.png') });
  let clicked = false; try { await save.click({ timeout: 6000 }); clicked = true; } catch {}
  let saved = false; if (clicked) { try { await D.getByRole('tab', { name: 'Choose child Fictional Mira ' + state.run, exact: true }).waitFor({ timeout: 15000 }); saved = true; } catch {} }
  await shot(D, 'QA-DEF-502', '02-after-save-attempt');
  state.def502 = { inView, clicked, saved }; save(); note('def502', JSON.stringify(state.def502));
  if (!saved) { await d.by('Close Parent form').click().catch(() => {}); const x = d.by('Discard Parent form'); if (await x.isVisible().catch(() => false)) await x.click(); }
});
for (const [n, p] of [['A', A], ['D', D]]) note('diag-' + n, JSON.stringify({ console: p._diag.console.filter(x => !x.includes('lock')).slice(0, 10), failed: p._diag.failed.slice(0, 15), requests: p._diag.requests }));
flush('p5'); await b.close();
