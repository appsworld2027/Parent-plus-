// Lane SXA 4 (QA-DEF-13793, 13785). Expected, written first: in Reply to an enquiry no button moves while the names are checked, when the Checking line comes or goes, or when the answer comes; harmless words are copied, once. Local only.
import { test } from '@playwright/test';
import * as k from './sxa-kit';
const { b, say } = k, m = k.main();
test('enquiry', async ({ browser }) => {
  test.setTimeout(400_000); const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); p.setDefaultTimeout(8000); for (const [n, w] of [['Balwinder', 'बलविंदर'], ['Meera', 'मीरा'], ['Kabir', 'कबीर'], ['Zubin', 'ज़ुबिन']] as const) k.spell(m, n, w);
  await k.signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); say('==== ENQUIRY'); const copied = () => p.evaluate(() => navigator.clipboard.readText());
  for (const net of ['slow2', 'slow6', 'drop', 'e500', 'list6'] as const) for (const [w, text, state] of [['draft', '', 'skip'], ['skip', 'जस्टिन को यह क्लास पसंद है', 'skip'], ['harmless', 'आप शनिवार को आइए', 'saved'], ['saved', 'जस्टिन को यह क्लास पसंद है', 'saved']] as const) {
    if (net === 'list6' && w !== 'draft' && w !== 'harmless') continue; const tag = `${net}-${w}`, long = net === 'slow6' || net === 'list6' ? 7500 : net === 'slow2' ? 3500 : 1500;
    await k.step(p, tag, async () => { k.spell(m, 'Justin', state === 'skip' ? null : 'जस्टिन'); k.sql(`update visitor_requests set status='new' where coach_user_id=(select id from auth.users where email='${m.owner}')`); await k.net(p, 'fast'); await p.unroute(/rest\/v1\/(students|enrolments)\b/); await k.home(p); await b(p, 'Notifications').click(); await p.getByText(/enquir/i).first().waitFor(); await p.evaluate(() => navigator.clipboard.writeText('(empty)'));
      await p.reload(); await p.getByText(/enquir/i).first().or(b(p, 'Notifications')).first().waitFor(); if (net === 'list6') await p.route(/rest\/v1\/(students|enrolments)\b/, async r => { await new Promise(z => setTimeout(z, 6000)); await r.continue().catch(() => undefined); }); else await k.net(p, net);
      if (!await p.getByText(/enquir/i).count()) await b(p, 'Notifications').click(); await p.getByText(/enquir/i).first().click(); await p.getByLabel('Reply to Priya').first().click(); const s = k.sheet(p); if (text) await s.locator('textarea').last().fill(text); else await s.waitFor();
      say(tag, 'open:', await k.track(p, '^Approve', '^Not (yet|now)', long)); await k.shot(p, `enq-${tag}`); const go = s.getByRole('button', { name: /^Approve/ }); if (await go.isDisabled()) { say('  off', await k.sheetWords(p, 300)); return; }
      const [tr] = await Promise.all([k.track(p, '^Approve', '^Not (yet|now)', 4000), (async () => { await p.waitForTimeout(100); await go.click(); })()]); await k.shot(p, `enq-${tag}-pressed`); say('  press:', tr, '| copied:', await copied(), '|', await k.sheetWords(p, 260));
      if (await s.count() && await go.isEnabled()) { await go.click(); await p.waitForTimeout(3500); say('  second:', '| copied:', await copied(), '|', await k.sheetWords(p, 200)); } });
  }
});
