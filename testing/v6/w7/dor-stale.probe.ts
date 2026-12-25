// Lane DOR (round 2): the owner gives a message back on one device and approves the same one, still open, on another. What is the coach told?
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, PASS, SHOTS, signIn, sql } from './real';
import { door } from './dor';
const st = JSON.parse(readFileSync(SHOTS + 'dor-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
test('given back here, sent there', async ({ browser }) => {
  const [p, q, c, px] = await Promise.all([0, 1, 2, 3].map(async () => (await browser.newContext(o)).newPage())); const open = async (x: Page, who: string) => { await signIn(x, who); await x.getByTestId('v6-today').waitFor({ timeout: 8000 }); await x.waitForTimeout(1200); await b(x, /^Notifications/).first().click(); };
  await open(p, st.owner); await b(p, /to approve/).click(); await b(p, 'Approve and send').waitFor(); await open(q, st.owner); await b(q, /to approve/).click(); await b(q, 'Approve and send').waitFor();
  await b(p, /Give it back/).click(); await p.waitForTimeout(1000); await b(q, 'Approve and send').click(); await door(q, 'stale-owner', 1500);
  await open(c, st.coach); await b(c, /not sent/).click(); await door(c, 'stale-coach', 1200);
  await px.goto('/parent'); await px.getByLabel('Email address').first().fill(st.parent); await px.locator('input[type=password]').first().fill(PASS); await b(px, 'Sign in').click(); await b(px, 'Refresh family records').waitFor(); await b(px, 'Refresh family records').click(); await px.waitForTimeout(1800); console.log('parent sees it:', (await px.locator('body').innerText()).includes('sky was blended'));
  await b(px, /Refresh/).evaluate(() => { const e = [...document.querySelectorAll('*')].filter(x => x.children.length === 0 && /sky was blended/.test(x.textContent ?? ''))[0]; e?.scrollIntoView({ block: 'center' }); }); await px.screenshot({ path: SHOTS + 'door-stale-parent.png' });
  console.log(sql(`select f.state,(select string_agg(h.state,',') from parent_feedback_handoffs h where h.observation_id=f.observation_id) from feedback_for_owner f join academies a on a.id=f.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.owner}'`));
});
