// Lane RTR (from rtp10): what the screen rows still promise: the tabs move by themselves, Share it, Enquire now from the public page; the class name on "page is ready" beside the public one, a second time.
import { test } from '@playwright/test';
import { b, signIn } from './real';
import { join, menu, phone, say, st, steps, text } from './rtr-pkit';
import { moreWays } from './real';
test('ready moves', async ({ browser }) => { test.setTimeout(120_000); const p = await phone(browser), s = steps(p, 'z', 300); await join(p, `rtr-pz${Date.now().toString(36)}@example.test`, 'Uday Nair', 'Chess', 'Male', 'Tue 5pm Rooks', async x => { if (x !== 'profprev') return; for (let i = 0; i < 5; i++) { const w = await text(p); say('at', i * 1.6, w.match(/FAQ \| ([^|]+)/)?.[1] ?? ''); await p.waitForTimeout(1600); } await b(p, 'Batches').or(p.getByRole('tab', { name: 'Batches' })).first().click(); await s('ready-batches', async () => {}, 500); }); await s('page', () => menu(p, /page/i), 1800); });
test('doors', async ({ browser }) => { test.setTimeout(100_000); const v = st(), g = await phone(browser), s = steps(g, 'z', 500); await s('enquire', async () => { await g.goto(`/c/${v.gymRef}`); await g.waitForTimeout(2200); await b(g, /Enquire now/).last().click(); }, 1000);
  const p = await phone(browser), z = steps(p, 'z', 400); await signIn(p, v.gym); await p.getByTestId('v6-today').waitFor(); await z('share', async () => { await menu(p, /page/i); await p.waitForTimeout(1200); await moreWays(p); }, 1200); });
