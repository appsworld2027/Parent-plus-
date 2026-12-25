// Q280 round 3, lane SAF: what a sport coach with a class of small children is told, screen by screen, real services.
// EXPECTED (written first): only ground-level work before age and kit are known; the draft notice on each screen with sport content; no month plan above the class's age; swimming says who watches the water.
import { test } from '@playwright/test';
import { b, onboard, sql, watch } from './real';
const OUT = process.env.SAF_SHOTS!, NOTICE = /not yet reviewed by a qualified coach/i;
for (const [subject, code] of [['Gymnastics', 'gymnastics'], ['Skating', 'skating'], ['Martial arts', 'martial_arts'], ['Football', 'football'], ['Swimming', 'swimming'], ['Yoga', 'yoga']] as const) test(code, async ({ page }) => {
  const email = `saf-${code.replace('_', '')}${Date.now().toString(36)}@example.test`, log = watch(page), other = !['Gymnastics', 'Football'].includes(subject);
  const see = async (n: string) => { await page.waitForTimeout(1100); await page.screenshot({ path: `${OUT}/${code}-${n}.png`, fullPage: false }); const w = (await page.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '); console.log(`## ${code} ${n} notice=${NOTICE.test(w)} shield=${/🛡/.test(w)}\n   ${w.slice(0, 1050)}`); };
  const go = async (n: string, f: () => Promise<unknown>) => { try { await f(); await see(n); } catch (e) { console.log(`!! ${code} ${n} ${String(e).slice(0, 160)}`); } };
  await onboard(page, { email, name: 'Asha Pillai', gender: 'Female', subjects: [], week: 'Mon Tue Wed Thu Fri Sat Sun 5pm Toddlers' }, async n => {
    if (n === 'profile') { if (other) { await b(page, '+ Other').click(); await page.getByLabel('Search subjects', { exact: true }).fill(subject.slice(0, 4)); } await page.getByRole('checkbox', { name: new RegExp(`^${subject}`) }).or(b(page, new RegExp(`^${subject}`))).first().click(); }
    if (n === 'snapshot') await see('snapshot');
  });
  await go('today', async () => {});
  await go('try', () => b(page, /^Try this today/).first().click());
  await page.goto('/'); await page.getByTestId('v6-today').waitFor();
  await go('ideas', () => b(page, /^Explore Class/).first().click());
  await page.goto('/'); await page.getByTestId('v6-today').waitFor();
  await go('plan', () => b(page, /^Next class/).first().click());
  await go('plan-end', async () => { await page.mouse.move(195, 500); await page.mouse.wheel(0, 900); });
  await go('prep', () => page.getByText('Make it your own', { exact: true }).last().click());
  await go('roadmap', () => page.getByText('A ready-to-review course').click());
  await go('approve', () => b(page, /^Use this course/).first().click());
  await go('approved', () => b(page, /^Approve the course/).click());
  console.log('DB', code, sql(`select b.name, left(p.stages::text,900) from batch_teaching_paths p join batches b on b.id=p.batch_id join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}'`).join('\n').slice(0, 1000));
  console.log('EMAIL', email, 'errors', log.slice(0, 4).join(' || '));
});
