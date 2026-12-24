// Lane RVC: what the family's own page shows, newest first, for a day. EXPECTED (written first): the last word families read is true, or the class says that they have not been told.
import { test } from '@playwright/test';
import { b, dayName, family, my, pic, say } from './rvc-kit';
test('family', async ({ browser }) => { test.setTimeout(90_000); const v = my(process.env.RVC_V ?? 'd'), f = await family(browser, process.env.RVC_WHO === 'pr' ? v.pr : v.pt), d = dayName(Number(process.env.RVC_D ?? 1)); for (const x of [/See all|updates from/i]) if (await b(f, x).count()) { await b(f, x).first().click(); await f.waitForTimeout(1500); }
  const hit = f.getByText(new RegExp(`${d} \\d+ Dec`)).first(); await hit.scrollIntoViewIfNeeded().catch(() => say('not on this page')); await pic(f, `fam-${process.env.RVC_V}-${process.env.RVC_D}`); say('family', (await f.locator('body').innerText()).split('\n').filter(x => new RegExp(`${d} \\d+|Holiday`).test(x))); });
