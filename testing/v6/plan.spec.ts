// V6-SCR-16, route `plan`: compared with the locked prototype in all four subjects, with the real lesson's words; the coach's own plan is shown too.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SUBJECTS, fits, lesson, open, press, same, toClass, v6At } from './classesFixture';

const toPlan = async (page: Page) => { await toClass(page); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-plan')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await page.mouse.move(0, 0); };
for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  await page.setViewportSize({ width: 388, height: 812 }); // the inside of V6's bordered 390 phone: real lesson lines wrap at the last letter
  await open(page, { subject }); await toPlan(page);
  const v6 = await v6At(browser, 'plan', key), { plan, idea, ages } = await lesson(subject);
  await v6.evaluate(({ plan, idea, ages }) => {
    const q = (s: string) => [...document.querySelectorAll<HTMLElement>(`#p1 ${s}`)], rows = q('.scr>.li'), chips = q('.scr .chip');
    q('.hero h1')[0].textContent = plan.title; q('.hero .m')[0].textContent = `${plan.minutes} minutes · ages ${ages}`;
    plan.stages.forEach((s, i) => { rows[i].querySelector('.ic')!.textContent = `${s.minutes}′`; rows[i].querySelector('b')!.textContent = s.title; rows[i].querySelector('.m')!.textContent = s.steps.join(' '); });
    const box = chips[0].parentElement!; box.innerHTML = plan.materials.map(m => `<span class="chip">${m}</span>`).join(''); q('.scr button.c h3')[0].textContent = idea.title;
  }, { plan, idea, ages });
  await same(page, v6, 'plan', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'gymnastics', size }); await toPlan(page); await fits(page, 'plan', width); });
test('Make it your own opens Prepare for this class, and Try this today its activity', async ({ page }) => {
  await open(page); await toPlan(page); await press(page, 'Make it your own', 'prep'); await expect(page.getByText('Mon · 4 – 5 PM', { exact: true })).toBeVisible(); await press(page, 'Back', 'plan');
  await page.getByText('Try this today', { exact: true }).click(); await expect(page.getByTestId('v6-try')).toBeVisible();
});
test('a plan that cannot be read offers Try again; no classes says so', async ({ page }) => {
  await open(page); await page.evaluate(() => { (window as any).__failTables = ['session_plans']; }); await toClass(page); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(() => { (window as any).__failTables = []; }); await press(page, 'Try again'); await expect(page.getByText('Theme', { exact: true })).toBeVisible();
});
