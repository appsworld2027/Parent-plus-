import { test, type Page } from '@playwright/test';
import { b } from './real';
import { coach, now, say, step, tab } from './rtd-kit';
const controls = (p: Page) => p.evaluate(() => [...document.querySelectorAll('button,[role=button],[role=checkbox],[role=radio],[role=tab],[role=switch],[role=link],a,input,textarea')].map(e => e.getAttribute('aria-label') || (e.textContent || '').trim() || (e as HTMLInputElement).placeholder).filter(x => !/^.{0,3}(Today|Classes|Students|Feedback)$/.test(x!)).join(' · ').slice(0, 800));
test('what is on each screen', async ({ page }) => {
  const c = await coach(page, 'look'); say(c.email); const see = async (n: string) => { await page.waitForTimeout(900); say(n, await now(page, 40), 'C:', await controls(page)); };
  await see('today'); for (const t of ['Classes', 'Students', 'Feedback']) { await tab(page, t); await see(t); }
  await tab(page, 'Classes'); await step('class', () => b(page, /^Open /).first().click()); await see('class'); await tab(page, 'Students'); await step('st', () => b(page, /Aarav/).first().click()); await see('student');
  await tab(page, 'Today'); await b(page, 'Menu').click(); await see('menu');
  for (const m of [/Growth/, /Your page/, /Fees/, /Academy/, /Settings/, /Notif/]) { await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await b(page, 'Menu').click(); await page.waitForTimeout(300); await step(String(m), () => b(page, m).first().click()); await see(String(m)); }
});
