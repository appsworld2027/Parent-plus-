// W7 lane PERB, part 7: coming back after 8 and 40 days, and an owner taking a coach's access away while the coach is signed in.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, dump, onboard, signIn, sql, watch } from './real';
const st = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', 'utf8'));
const seen = (mail: string, days: number) => sql(`update coach_persona set prefs=prefs||jsonb_build_object('lastSeenAt',to_char((now()-interval '${days} days') at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) where user_id=(select id from auth.users where email='${mail}') returning prefs->>'lastSeenAt'`);
test('returning', async ({ browser }) => {
  const mail = `perb-rina${Date.now().toString(36)}@example.test`, p = await (await browser.newContext()).newPage(), log = watch(p); await onboard(p, { email: mail, name: 'Rina Shah', subjects: ['Phonetics & Reading'], gender: 'Female', week: 'Mon Wed Sat 9am Beginners' }); await p.waitForTimeout(1500); console.log('kept', sql(`select prefs from coach_persona where user_id=(select id from auth.users where email='${mail}')`)); await p.close();
  const open = async (x: string) => { const q = await (await browser.newContext()).newPage(); await signIn(q, mail); await q.getByTestId('v6-today').waitFor(); await dump(q, `perb-r-${x}`, 2500); return q; };
  console.log(seen(mail, 8)); await (await open('8days')).close(); console.log('after', sql(`select prefs->>'lastSeenAt' from coach_persona where user_id=(select id from auth.users where email='${mail}')`));
  console.log(seen(mail, 40)); const q = await open('40days'); await b(q, /Pick up with/).click(); await dump(q, 'perb-r-pick', 1500); await b(q, 'Back').first().click(); await dump(q, 'perb-r-back');
  console.log(seen(mail, 40)); const r = await open('40again'); await b(r, /My schedule changed/).click(); await dump(r, 'perb-r-schedule', 1000); await b(r, 'Back').first().click(); await r.waitForTimeout(800); await b(r, /Not yet/).click().catch(e => console.log('!! not yet', String(e).slice(0, 100))); await dump(r, 'perb-r-later'); await r.reload(); await dump(r, 'perb-r-next', 2500);
  console.log('E', log.join('||'));
});
test('removed', async ({ browser }) => {
  const c = await (await browser.newContext()).newPage(), o = await (await browser.newContext()).newPage(), log = watch(c);
  const step = async (p: Page, x: string, f: () => Promise<unknown>, w = 1500) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 200)); } await dump(p, `perb-d-${x}`, w); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 700)); };
  await signIn(c, st.nehaMail); await c.getByTestId('v6-today').waitFor(); await signIn(o, st.owner); await o.getByTestId('v6-today').waitFor();
  await b(c, /Feedback$/).last().click(); await b(c, 'Listening').click(); await c.getByLabel('Topic covered').fill('Rhyming words'); await b(c, 'Preview message').click(); await b(c, /Approve/).click(); await c.getByText('Saved for the owner').waitFor(); await c.waitForTimeout(800); await b(o, 'Notifications').click(); await dump(o, 'perb-d-notif2', 1200); await b(o, 'Back').first().click();
  await b(o, 'Menu').click(); await b(o, /Academy/).click(); await b(o, /Neha Iyer/).click(); await b(o, `Remove ${st.nehaMail}`).click(); await b(o, `Yes, remove ${st.nehaMail}`).click(); await o.getByText('Removed.').waitFor(); await o.waitForTimeout(500); await dump(o, 'perb-d-owner');
  await step(c, 'students', () => b(c, /Students$/).last().click()); await step(c, 'classes', () => b(c, /Classes$/).last().click()); await step(c, 'reload', () => c.reload(), 3000);
  const d = await (await browser.newContext()).newPage(); await signIn(d, st.nehaMail); await dump(d, 'perb-d-signin', 4000);
});
