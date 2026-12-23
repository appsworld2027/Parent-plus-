// The comparison itself (lock 4): it must catch a missing, moved, resized or recoloured control, however the control is built.
import { expect, test, type Page } from '@playwright/test';
import { differences, measure } from './compare';

const at = 'position:absolute;left:10px;width:100px;height:30px;padding:0;margin:0;';
const box = (inner: string) => `<div id="r" style="position:relative;width:390px;height:400px">${inner}</div>`;
// The prototype builds these as buttons; the app builds them as checkboxes and radios.
const WANT = box(`<button style="${at}top:10px;background:#8fe3c4;border:1px solid #3abeff;border-radius:999px" aria-label="Drawing"></button>
  <button style="${at}top:60px;background:#08121c;border:0" aria-label="Female"></button>`);
const app = (first = '', second = '') => box(`<div role="checkbox" aria-label="Drawing" style="box-sizing:border-box;${at}top:10px;background:#8fe3c4;border:1px solid #3abeff;border-radius:15px;${first}"></div>
  <input type="radio" aria-label="Female" style="appearance:none;${at}top:60px;background:#08121c;border:0;${second}">`);
async function diff(page: Page, got: string) {
  await page.setContent(WANT); const want = await measure(page, '#r');
  await page.setContent(got); return differences(want, await measure(page, '#r'));
}

test('checkbox and radio controls are measured as buttons, and a true copy passes', async ({ page }) => {
  expect(await diff(page, app())).toEqual([]);
});
for (const [what, got, says] of [
  ['missing', box(''), 'missing button "Drawing"'],
  ['moved', app('left:14px'), '"Drawing" x'],
  ['resized', app('', 'height:40px'), '"Female" h'],
  ['recoloured', app('', 'background:#112233'), '"Female" background'],
  ['another corner radius', app('border-radius:4px'), '"Drawing" corner'],
  ['another border colour', app('border-color:#ff0000'), '"Drawing" border'],
  ['a border that V6 does not have', app('', 'border:1px solid #ffffff'), '"Female" border'],
  ['extra', app().replace(/<\/div>$/, '<div role="radio" aria-label="Male" style="width:10px;height:10px"></div></div>'), 'not in V6'],
] as const) {
  test(`catches a control that is ${what}`, async ({ page }) => {
    expect((await diff(page, got)).join('\n')).toContain(says);
  });
}
