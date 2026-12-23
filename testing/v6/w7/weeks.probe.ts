// The Programme tab of "Your coaching page is ready" in the prototype itself: are the week titles readable there? (Q280C-TYP-29)
import { test } from '@playwright/test';
import { prototype } from '../compare';
test('weeks in V6', async ({ browser }) => {
  const v6 = await prototype(browser, 'profprev', { ms: 3600, state: "S.exp='drawing';S.sessions=parseWeek(E().sample)" });
  await v6.locator('#p1').getByText('Programme', { exact: true }).first().click(); await v6.waitForTimeout(500);
  console.log(await v6.evaluate(() => [...document.querySelectorAll('#p1 *')].filter(e => !e.children.length && /^Week [1-4]$|Shapes and lines/.test((e.textContent ?? '').trim())).map(e => `${e.textContent} ${getComputedStyle(e).color}`).join(' | ')));
  await v6.locator('#p1').screenshot({ path: `${process.env.W7_SHOTS ?? 'test-results/'}v6-weeks.png` });
});
