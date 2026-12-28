// V6-SCR-57, route `actm` (V6.6-CHG-39): Activity memory beside the locked prototype, four subjects, and its states.
import { expect, test } from '@playwright/test';
import { ownActivityKey } from '../../src/contracts/classReview';
import { SIZES, SUBJECTS, fits, keptIn, libKey, lessonOf, openMemory, ready, rewrite, same, v6With } from './memoryFixture';

/** The prototype's activity `i` in both: its name, minutes and words. */
async function both(browser: Parameters<typeof v6With>[0], subject: string, key: string, i: number) {
  const v6 = await v6With(browser, 'actm', key, `act('actm:${i}',1);`), { kept, data } = await keptIn(v6, subject), [name, , minutes, builds] = JSON.parse(await v6.evaluate(`JSON.stringify(acts()[${i}])`) as string) as [string, string, number, string[]];
  data.session_plans = [await lessonOf(v6, subject, builds)]; await rewrite(v6, [['.pt small', 0, `${minutes} minutes`]]); // the course has no word for the part of the class an activity belongs to
  return { v6, kept, data, name, params: { activity: ownActivityKey(name)!, name, session: 'mon1' } };
}
for (const [subject, key] of SUBJECTS) for (const [i, what] of [[3, 'with moments'], [0, 'none yet']] as const) test(`matches V6, ${subject}, ${what}`, async ({ page, browser }, info) => {
  const { v6, kept, data, params } = await both(browser, subject, key, subject === 'gymnastics' && i === 3 ? 2 : subject === 'football' && i === 3 ? 1 : i); await openMemory(page, 'actm', params, { subject, kept, data }); await ready(page); await same(page, v6, 'actm', info);
});
test('Record a moment here opens Record; a moment opens its class review', async ({ page, browser }) => {
  const { kept, data, params } = await both(browser, 'drawing', 'drawing', 3); await openMemory(page, 'actm', params, { kept, data }); await ready(page);
  await page.getByRole('button', { name: /Diya/ }).first().click(); await expect(page.getByTestId('v6-crec')).toBeVisible(); await page.getByRole('button', { name: 'Back' }).click(); await expect(page.getByTestId('v6-actm')).toBeVisible();
  await page.getByRole('button', { name: 'Record a moment here', exact: true }).click(); await expect(page.getByRole('dialog')).toBeVisible();
});
test('an activity that is not in the lesson any more says so; a stage of the library still says what its lesson builds', async ({ page, browser }) => {
  const { kept, data } = await both(browser, 'drawing', 'drawing', 3); data.session_plans = [];
  await openMemory(page, 'actm', { activity: ownActivityKey('Gallery walk')! }, { kept, data }); await expect(page.getByText('An earlier activity')).toBeVisible(); await expect(page.getByText('Gallery walk', { exact: true }).first()).toBeVisible(); await expect(page.getByText('Builds')).toHaveCount(0);
  const { loadPack } = await import('../../src/curriculum'), pack = await loadPack('drawing'), lesson = pack.sessionTemplates[0]; await page.getByRole('button', { name: 'Back' }).click(); const { goTo } = await import('./memoryFixture');
  await goTo(page, 'actm', { activity: libKey('drawing', lesson.id, 9), name: 'Old stage' }); const word = lesson.observe[0]; await expect(page.getByText(word.charAt(0).toUpperCase() + word.slice(1), { exact: true })).toBeVisible();
});
test('a database without the new tables shows no moments, never an error', async ({ page, browser }) => {
  const { data, params } = await both(browser, 'drawing', 'drawing', 3); await openMemory(page, 'actm', params, { kept: { rows: [], teaching: [], missing: true }, data }); await expect(page.getByText('No moments yet')).toBeVisible(); await expect(page.getByRole('button', { name: 'Record a moment here' })).toBeVisible();
});
test('could not be read: the error card, and Try again reads it', async ({ page, browser }) => {
  const { kept, data, params } = await both(browser, 'drawing', 'drawing', 3); await openMemory(page, 'actm', params, { kept: { ...kept, fails: true }, data }); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(() => { (window as any).__memory.fails = false; }); await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.getByText('In 2 classes. Worked well 2 times.')).toBeVisible(); expect(await page.getByTestId('v6-actm').innerText()).not.toMatch(/%|\bscore|\brank|master/i);
});
for (const [size, width] of SIZES) test(`no word is cut or covered, ${width}`, async ({ page, browser }) => { const { kept, data, params } = await both(browser, 'gymnastics', 'gym', 2); await page.setViewportSize({ width, height: 812 }); await openMemory(page, 'actm', params, { subject: 'gymnastics', size, kept, data }); await ready(page); await fits(page, 'actm', width); });
