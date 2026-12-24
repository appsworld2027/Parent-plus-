// Lane Q267: V6-R-33: every screen for a coach who has nothing yet (real local services): once without a class, once with a class and no child.
import { test } from '@playwright/test';
import { onboard } from './real';
import { WAYS, mail, say, seen, settled, shot, tap } from './st-kit';
test.use({ timezoneId: 'Asia/Kolkata' });
for (const [kind, week] of [['noclass', null], ['nochild', 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners']] as const) test(`empty ${kind}`, async ({ page }) => { test.setTimeout(560_000);
  await onboard(page, { email: mail(kind), name: 'Ananya Rao', gender: 'Female', week }).catch(e => say('onboard', String(e).slice(0, 120))); await page.goto('/'); await page.waitForTimeout(1500); say(kind, 'today', await seen(page)); await shot(page, `empty-${kind}-today`);
  for (const [n, steps] of Object.entries(WAYS)) try { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await settled(page); await page.waitForTimeout(300); for (const x of steps) { await tap(page, x); await settled(page); } await page.waitForTimeout(500); await shot(page, `empty-${kind}-${n}`); say(kind, n, await seen(page)); }
    catch (e) { say(kind, n, 'NOT REACHED', String(e).match(/waiting for .*/)?.[0].slice(0, 100) ?? String(e).slice(0, 100)); } });
