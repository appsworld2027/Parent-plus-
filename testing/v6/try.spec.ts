// V6-SCR-18, route `try`: compared with the locked prototype in all four subjects, with the day's real activity; it joins the next class's plan once.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SUBJECTS, draftNotice, fits, lesson, open, press, same, sent, v6At, week } from './classesFixture';

const toTry = async (page: Page) => { await press(page, 'Try this today', 'try'); };
for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  await open(page, { subject }); await toTry(page); const v6 = await v6At(browser, 'try', key), { idea } = await lesson(subject);
  await v6.evaluate(idea => {
    const q = (s: string) => [...document.querySelectorAll<HTMLElement>(`#p1 ${s}`)], card = q('.scr>.c')[1], row = q('.li')[0].outerHTML, sub = idea.preparation.filter(x => x.length > 6).join(' ');
    q('.pt small')[0].textContent = `${idea.minutes} minutes`; q('.art h3')[0].textContent = idea.title; if (sub) q('.art .m')[0].textContent = sub; else q('.art .m')[0].remove();
    q('.li').forEach(e => e.remove()); card.insertAdjacentHTML('beforeend', idea.steps.map(() => row).join('')); q('.li').forEach((e, i) => { e.querySelector('.ic')!.textContent = String(i + 1); e.querySelector('.g')!.textContent = idea.steps[i]; });
    q('.scr>.c')[2].querySelector('p')!.textContent = idea.objective;
  }, idea);
  await draftNotice(v6, subject, '.scr>.c'); await same(page, v6, 'try', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'gymnastics', size }); await toTry(page); await fits(page, 'try', width); });
test('Add to my next class puts it into that plan once and names the day', async ({ page }) => {
  await open(page); await toTry(page); const { idea } = await lesson('drawing'); await press(page, 'Add to my next class'); await expect(page.getByText('Added to Monday’s plan')).toBeVisible(); await press(page, 'Add to my next class'); await expect(page.getByText('Added to Monday’s plan')).toBeVisible();
  const saves = await sent(page, 'save_session_plan'); expect(saves.length).toBe(1); expect(saves[0].session).toBe('mon1'); expect(JSON.stringify(saves[0].plan.stages)).toContain(`Try this: ${idea.title}`);
  expect(saves[0].plan.stages.reduce((n: number, s: any) => n + s.minutes, 0)).toBe(60);
});
test('a subject V6 does not draw gets its own idea, and no other subject’s lesson or picture (V6-R-07, course library section 9)', async ({ page, browser }) => {
  await open(page, { subject: 'chess', data: week() }); await toTry(page); await expect(page.getByText((await lesson('chess', week())).idea.title, { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-try').locator('img')).toHaveCount(0); await fits(page, 'try', 390);
  const other = await browser.newPage(); await open(other, { subject: 'cricket', data: week() }); await toTry(other); await expect(other.getByText((await lesson('cricket', week())).idea.title, { exact: true })).toBeVisible(); await fits(other, 'try', 390); await expect(other.getByTestId('v6-try').locator('img')).toHaveCount(0); await other.close();
});
test('with no class to come it says what to do; a failed save says so', async ({ page }) => {
  await open(page, { data: { ...week(), class_sessions: [] } }); await toTry(page); await press(page, 'Add to my next class'); await expect(page.getByText('Add a class first, then add this to it')).toBeVisible(); expect(await sent(page, 'save_session_plan')).toEqual([]);
});
