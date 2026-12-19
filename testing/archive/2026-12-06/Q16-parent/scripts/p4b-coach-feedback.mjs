import { BASE, state, save, launch, page, shot, note, flush } from './lib.mjs';
const b = await launch(); const C = await page(b);
const by = n => C.getByRole('button', { name: n, exact: true }), lbl = n => C.getByLabel(n, { exact: true });
const dump = async (k) => note(k, (await C.locator('body').innerText()).slice(0, 1800).replace(/\n/g, ' | '));
await C.goto(BASE + '/', { waitUntil: 'networkidle' }); await lbl('Email address').fill(state.coachEmail); await lbl('Password').fill(state.pw); await by('Sign in').click();
await C.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
state.note = `Fictional note ${state.run}: Aarav shaped a clay bowl on his own and mixed two colours.`; save();
try {
  await C.getByRole('tab', { name: 'Post', exact: true }).click(); await C.waitForTimeout(1500);
  await lbl('Feedback batch').selectOption({ label: state.batch }); await C.waitForTimeout(800);
  await C.getByRole('button', { name: /^One child/ }).click(); await C.waitForTimeout(800);
  await C.getByRole('button', { name: state.student }).first().click().catch(e => note('fb', 'student chip ' + String(e).split('\n')[0]));
  await lbl('Observation text').fill(state.note);
  await shot(C, 'Q16-SETUP', '06-coach-feedback-form');
  await by('Save feedback').click(); await C.waitForTimeout(5000); await dump('after-save');
  await shot(C, 'Q16-SETUP', '07-coach-feedback-saved');
  await by('Review and share to Parent').click(); await C.waitForTimeout(4000); await dump('review');
  const hand = C.getByRole('checkbox', { name: 'Parent handoff for ' + state.student, exact: true });
  if (await hand.count() && (await hand.getAttribute('aria-checked')) !== 'true') await hand.click();
  await C.getByRole('checkbox', { name: 'I reviewed the feedback, recipients and media for parents', exact: true }).click();
  await shot(C, 'Q16-SETUP', '08-coach-review');
  await by('Share approved feedback to Parent').click(); await C.waitForTimeout(6000); await dump('shared');
  await shot(C, 'Q16-SETUP', '09-coach-shared');
  state.feedbackShared = true; save();
} catch (e) { note('fb', 'ERR ' + String(e).split('\n')[0]); await shot(C, 'Q16-SETUP', '09-coach-feedback-error'); await dump('err'); }
note('diag', JSON.stringify({ failed: C._diag.failed.slice(0, 10) }));
flush('p4b'); await b.close();
