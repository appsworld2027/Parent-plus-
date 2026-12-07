// List buttons/labels per parent tab (exploration only).
import { open, login, body } from './lib.mjs';
const { browser, page } = await open(); await login(page, process.argv[2] || 'parentA');
for (const t of ['Home', 'Week', 'Together', 'Explore']) {
  await page.getByRole('tab', { name: 'Parent ' + t, exact: true }).click(); await page.waitForTimeout(2000);
  const names = await page.evaluate(() => [...document.querySelectorAll('[role=button],button,[role=checkbox],input,textarea,select')].map(e => (e.getAttribute('aria-label') || e.innerText || e.placeholder || '').trim().slice(0, 50)).filter(Boolean));
  console.log('== ' + t + ': ' + [...new Set(names)].join(' ; '));
}
await browser.close();
