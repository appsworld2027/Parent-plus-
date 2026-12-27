// After "Course confirmed": does the next class teach week 1, and does the draft to parents hold only what the coach chose or saw?
import { test } from '@playwright/test'; import { b, onboard, sql } from './real';
test.use({ actionTimeout: 15000, baseURL: 'http://127.0.0.1:18092', timezoneId: 'Asia/Kolkata' });
const O = process.env.W7_PV_OUT!;
for (const first of ['course', 'idea'] as const) test('order ' + first, async ({ page }) => { test.setTimeout(100000);
  const words = async () => (await page.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '), shot = async (n: string) => { await page.waitForTimeout(1300); await page.screenshot({ path: `${O}${first}-${n}.png`, fullPage: true }); console.log(`## ${first} ${n}: ${(await words()).slice(0, 700)}`); };
  const d = new Date(Date.now() + 330 * 60000 + 2 * 60000), hh = d.getUTCHours(), at = `${hh % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}${hh < 12 ? 'am' : 'pm'}`, email = `ord-${first}-${Date.now().toString(36)}@example.test`;
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', week: `Mon Tue Wed Thu Fri Sat Sun ${at} Beginners` } as never, (async () => undefined) as never);
  const home = async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor({ timeout: 30000 }); await page.waitForTimeout(1500); };
  await home(); await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Aarav\nKabir'); await b(page, 'Add these students').click(); await page.waitForTimeout(2000);
  if (first === 'idea') { await home(); await page.getByText(/Try this/i).first().click(); await page.waitForTimeout(1200); await b(page, /Add to my next class/).click(); await page.waitForTimeout(1200); }
  await home(); await b(page, /Pick a course/).click(); await page.waitForTimeout(1200); await b(page, /Use this course/).first().click(); await b(page, /Approve and use it/).click(); await shot('month');
  await b(page, /Classes$/).last().click(); await page.waitForTimeout(1200); await b(page, /^Open /).first().click(); await shot('today-class');
  await b(page, /Feedback$/).last().click(); await shot('form'); for (const x of await page.getByRole('textbox').all()) console.log('BOX', first, JSON.stringify(await x.inputValue()));
  await b(page, 'Strong').click(); await b(page, 'Preview message').click(); await shot('draft');
});
