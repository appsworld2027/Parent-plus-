// W7 lane PERB, part 4: the invited coach's words, and what the owner can do with them, both signed in at once.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, dump, signIn, sql, watch } from './real';
const st = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', 'utf8'));
test('feedback by an invited coach', async ({ browser }) => {
  const c = await (await browser.newContext()).newPage(), o = await (await browser.newContext()).newPage(), log = watch(c), olog = watch(o); let n = 0;
  const step = async (p: Page, x: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 220)); } await dump(p, `perb-f${String(++n).padStart(2, '0')}-${x}`, 1000); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 600)); if (olog.length) console.log('   OE:', olog.splice(0).join(' || ').slice(0, 600)); };
  await signIn(c, st.nehaMail); await c.getByTestId('v6-today').waitFor(); await signIn(o, st.owner); await o.getByTestId('v6-today').waitFor();
  await step(c, 'started', async () => { await b(c, /Classes$/).last().click(); await b(c, /^Open Beginners/).first().click(); await b(c, /Start class/).click(); });
  await step(c, 'typed', async () => { await b(c, /Feedback$/).last().click(); await b(c, 'Mira S').click(); await b(c, 'Blending').click(); await c.getByLabel('Topic covered').fill('Sounds s, a, t'); });
  await step(c, 'review', () => b(c, 'Preview message').click());
  await step(c, 'approved', () => b(c, /Approve|Save|Send/).first().click());
  console.log('DB', sql(`select o.status,o.audience,left(o.note,120),(select count(*) from parent_feedback_handoffs h where h.observation_id=o.id) from observations o join academies a on a.id=o.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.owner}'`));
  await step(o, 'own-today', async () => { await b(o, /Classes$/).last().click(); await b(o, /Today$/).last().click(); });
  await step(o, 'own-notif', () => b(o, 'Notifications').click());
  await step(o, 'own-feedback', async () => { await b(o, 'Back').first().click(); await b(o, /Feedback$/).last().click(); });
  await step(o, 'own-student', async () => { await b(o, /Students$/).last().click(); await b(o, /Mira/).first().click(); });
  await step(o, 'own-staff', async () => { await b(o, 'Back').first().click(); await b(o, 'Menu').click(); await b(o, /Academy/).click(); await b(o, /Neha Iyer|Meera Rao/).first().click(); });
  console.log('ROLEREQ', (await o.locator('body').innerText()).match(/.*asked you to change.*/)?.[0]);
});
