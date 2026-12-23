// W7 round 2, lane STA: the prototype's own state simulator, for each screen of the first half.
import { mkdirSync } from 'node:fs';
import { test } from '@playwright/test';
import { prototype } from '../compare';
const OUT = `${process.env.W7_SHOTS ?? 'test-results/sta/'}`; mkdirSync(OUT, { recursive: true });
const ROUTES = ['welcome', 'auth', 'b_profile', 'b_academy', 'b_schedule', 'b_review', 'build', 'profprev', 'personalise', 'a_invite', 'a_verify', 'a_role', 'a_profile', 'a_assigned', 'today', 'plan', 'prep', 'try', 'ideas', 'roadmap', 'classes', 'class', 'cancel', 'attendance'];
for (const sim of ['loading', 'error', 'offline', 'empty']) test(`prototype ${sim}`, async ({ browser }) => {
  const p = await prototype(browser, 'today', { state: `S.exp='drawing';setStage(7);S.sim='${sim}'` });
  for (const [i, r] of ROUTES.entries()) { await p.evaluate(`S.sim='${sim}';L[1]={route:'${r}',stack:[]};render()`); await p.waitForTimeout(80); await p.locator('#p1').screenshot({ path: `${OUT}p${i + 1}-${sim}.png` }); }
  await p.close();
});
