// Q21: forced load failures one at a time (503 from the browser route), 20 s observation each; then all at once.
import { open, snap, BASE, save } from './lib.mjs';
import { login } from './common.mjs';
const notes = [];
const { browser, page, diag } = await open();
await login(page, BASE, 'parentA'); await page.waitForTimeout(4000);
const targets = { feed: '**/rest/v1/parent_feedback_feed?**', messages: '**/rest/v1/family_messages?**', signals: '**/rest/v1/rpc/get_parent_today_signals', attendance: '**/rest/v1/rpc/get_parent_attendance_sessions' };
for (const [name, pat] of [...Object.entries(targets), ['all', null]]) {
  const pats = pat ? [pat] : Object.values(targets);
  for (const p of pats) await page.route(p, r => r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"QA forced 503"}' }));
  const t0 = Date.now(); await page.reload();
  let seenSetup = false, homeAt = null;
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(1000); const b = await page.locator('body').innerText(); if (b.includes('Your family, your space')) seenSetup = true; if (b.includes('Mira Test') && homeAt === null) homeAt = Date.now() - t0; }
  const b = await page.locator('body').innerText();
  const alerts = await page.getByRole('alert').allInnerTexts();
  notes.push(`${name}: familySetupFormShown=${seenSetup} homeAfterMs=${homeAt} alerts=${JSON.stringify(alerts).slice(0, 400)} retryButtons=${(b.match(/Retry[^\n]*|Try again/g) || []).join(',')} noClassToday=${b.includes('No class today')} noMsgs=${b.includes('No messages yet')} noShared=${b.includes('No shared classes')}`);
  await snap(page, 'Q21-forced', `${name}-top`);
  await page.mouse.wheel(0, 1200); await page.waitForTimeout(300); await snap(page, 'Q21-forced', `${name}-mid`);
  await page.mouse.wheel(0, 1200); await page.waitForTimeout(300); await snap(page, 'Q21-forced', `${name}-low`);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
}
save('diag-10-load-failure.json', { notes, diag });
for (const n of notes) console.log('-', n);
await browser.close();
