// V6-SCR-05 Tell us when you teach, compared with the locked prototype, and its rules: the four ways and the manual form (V6.4 CHG-01, 02, 13 to 17). The sheet itself is v64-sheet.spec.ts.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, atStepThree, button, byHand, compare, pickTime, protoScreen, sheet, timeBox, write } from './week-support';

/** What a coach would type and pick, done in the prototype. */
const fill = (days: string[], time: string, name: string) => `${days.map(d => `document.querySelector('#p1 [data-a="mday:${d}"]').click();`).join('')}document.querySelector('#p1 #mtime').value='${time}';{const n=document.querySelector('#p1 #mname');n.value='${name}';n.dispatchEvent(new Event('input',{bubbles:true}))}`;
for (const who of SUBJECTS) test.describe(who.id, () => {
  for (const [way, tab] of [['voice', '🎙 Voice'], ['photo', '📷 Photo'], ['text', '⌨ Text'], ['manual', '✋ Manual']] as const) {
    test(`${way} matches V6`, async ({ page, browser }, info) => {
      await atStepThree(page, who); await button(page, tab).click();
      expect(await compare(page, await protoScreen(browser, who, 'b_schedule', `S.sessions=[];S.tab='${way}'`), 'v6-b_schedule', n => info.outputPath(n))).toEqual([]);
    });
  }
  test('the time row, a class ready to add, the same time and the same class match V6 (CHG-01, 02, 13 to 17)', async ({ page, browser }, info) => {
    test.setTimeout(120_000); await atStepThree(page, who); await button(page, '✋ Manual').click();
    const manual = (have: string) => protoScreen(browser, who, 'b_schedule', `S.sessions=${have ? `parseWeek('${have}')` : '[]'};S.tab='manual'`);
    await timeBox(page).click(); const open = await manual(''); await open.evaluate(`act('tpo',1)`); expect.soft(await compare(page, open, 'v6-b_schedule', n => info.outputPath(`time-${n}`)), 'time').toEqual([]);
    await button(page, 'Tue').click(); await button(page, 'Thu').click(); await pickTime(page, '5:30 PM'); await page.getByLabel('Class name', { exact: true }).fill('Beginners');
    const ready = await manual(''); await ready.evaluate(fill(['Tue', 'Thu'], '5:30 PM', 'Beginners')); expect.soft(await compare(page, ready, 'v6-b_schedule', n => info.outputPath(`ready-${n}`)), 'ready').toEqual([]);
    for (const d of ['Tue', 'Thu']) await button(page, d).click(); await byHand(page, ['Mon', 'Wed', 'Fri'], '4 PM', 'Beginners'); await expect(page.getByLabel('Class name', { exact: true })).toHaveValue('');
    for (const [name, title] of [['Advanced', 'clash'], ['Beginners', 'repeat']]) {
      if (title === 'clash') { await button(page, 'Mon').click(); await button(page, 'Wed').click(); await pickTime(page, '4 PM'); } await page.getByLabel('Class name', { exact: true }).fill(name);
      if (title === 'clash') await button(page, 'See my classes on Mon, Wed').click();
      const v6 = await manual('Mon Wed Fri 4pm Beginners'); await v6.evaluate(fill(['Mon', 'Wed'], '4:00 PM', name)); await v6.evaluate(`document.querySelector('#p1 .clash details').open=true;refit()` /* V6.5's own closer cards and fixed button: it does this at its next drawing, the app at once */); await expect(page.getByText('Added. Add another class or preview your week', { exact: true })).toHaveCount(0, { timeout: 10_000 });
      // The little triangle is the browser's own letter in V6, and letters are not in the photographs that are compared: its place is measured here, then it is left out.
      const mark = (await page.getByTestId('v6-marker').boundingBox())!; expect.soft([Math.round(mark.x), Math.round(mark.y), Math.round(mark.width)]).toEqual([43, 447, 8]) /* the same place beside its words as in V6.4, on V6.5's closer card */; await page.addStyleTag({ content: '[data-testid=v6-marker]{visibility:hidden}' });
      expect.soft(await compare(page, v6, 'v6-b_schedule', n => info.outputPath(`${title}-${n}`)), title).toEqual([]);
    }
  });
});

test('the time row: opens at 4 PM, closes at a tap elsewhere and at Escape, keeps what was picked, and works by keyboard (CHG-14, 15)', async ({ page }) => {
  await atStepThree(page); await button(page, '✋ Manual').click(); const row = page.getByRole('group', { name: 'Pick a time', exact: true });
  await timeBox(page).click(); await expect(timeBox(page)).toHaveValue('4:00 PM'); await row.getByLabel('Hour', { exact: true }).selectOption('7'); await row.getByLabel('Minutes', { exact: true }).selectOption('35'); await button(page, 'AM').click(); await expect(timeBox(page)).toHaveValue('7:35 AM');
  await page.getByLabel('Class name', { exact: true }).click(); await expect(row).toHaveCount(0); await expect(timeBox(page)).toHaveValue('7:35 AM');
  await timeBox(page).focus(); await page.keyboard.press('Enter'); await expect(row).toBeVisible(); await page.keyboard.press('Escape'); await expect(row).toHaveCount(0); await expect(timeBox(page)).toBeFocused(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
});
/** A press as a person makes it: held for `ms`, with the mouse or a finger, on the place where the button is when the press begins. */
async function press(page: Page, name: string, ms: number, touch: boolean) {
  const at = button(page, name); await at.scrollIntoViewIfNeeded(); const b = (await at.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
  if (!touch) { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); return; }
  const cdp = await page.context().newCDPSession(page); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach();
}
test.describe('a press while the time row is open', () => {
  test.use({ hasTouch: true });
  for (const [ms, touch] of [[60, false], [350, false], [60, true], [350, true]] as const) test(`${touch ? 'a finger' : 'the mouse'} held ${ms} ms counts the first time: a day, Add this class, and Done in the check step (QA-DEF-14983)`, async ({ page }) => {
    test.setTimeout(60_000); await atStepThree(page); await button(page, '✋ Manual').click(); const row = page.getByRole('group', { name: 'Pick a time', exact: true });
    await button(page, 'Mon').click(); await page.getByLabel('Class name', { exact: true }).fill('Clay'); await timeBox(page).click(); await expect(row).toBeVisible(); await press(page, 'Wed', ms, touch); await expect(button(page, 'Wed')).toHaveAttribute('aria-pressed', 'true'); await expect(row).toHaveCount(0);
    await timeBox(page).click(); await expect(row).toBeVisible(); await press(page, '+ Add this class', ms, touch); await expect(page.getByLabel('Class name', { exact: true })).toHaveValue(''); await expect(row).toHaveCount(0); await expect(button(page, 'Preview my week')).toBeVisible();
    await page.waitForTimeout(500); await write(page, 'Beginners Monday at 5 pm'); await button(page, 'Edit Beginners').click(); await timeBox(page).click(); await row.getByLabel('Hour', { exact: true }).selectOption('7'); await press(page, 'Done', ms, touch); await expect(button(page, 'Edit Beginners')).toBeVisible(); await expect(sheet(page).getByText(/7:00 PM|7 PM/)).toBeVisible();
  });
  test('a finger that scrolls from outside the row closes it and presses nothing; Tab out of it closes it too (QA-DEF-14983)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 560 }); await atStepThree(page); await button(page, '✋ Manual').click(); const row = page.getByRole('group', { name: 'Pick a time', exact: true }); await timeBox(page).click(); await expect(row).toBeVisible();
    const b = (await button(page, 'Wed').boundingBox())!, cdp = await page.context().newCDPSession(page), x = b.x + b.width / 2, y = b.y + b.height / 2; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i < 9; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 14 }] }); await page.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(row).toHaveCount(0); await expect(button(page, 'Wed')).toHaveAttribute('aria-pressed', 'false');
    await timeBox(page).click(); await expect(row).toBeVisible(); await row.getByLabel('Hour', { exact: true }).focus(); for (let i = 0; i < 4; i++) await page.keyboard.press('Tab'); await expect(row).toHaveCount(0); await expect(timeBox(page)).toHaveValue('4:00 PM');
  });
});
test('Use another time instead takes the offer; the class is then added without a question (CHG-01)', async ({ page }) => {
  await atStepThree(page); await button(page, '✋ Manual').click(); await byHand(page, ['Mon', 'Wed'], '4 PM', 'Beginners'); await expect(page.getByLabel('Class name', { exact: true })).toHaveValue(''); await page.waitForTimeout(500); // the form takes no second tap so soon (QA-DEF-13332), and the test is quicker than a person
  await button(page, 'Mon').click(); await pickTime(page, '4:30 PM'); await page.getByLabel('Class name', { exact: true }).fill('Clay'); await expect(page.getByText('You already teach at this time', { exact: true })).toBeVisible(); await expect(button(page, 'Add anyway')).toBeVisible();
  await page.getByRole('button', { name: /^Use .* instead$/ }).click(); await expect(page.getByTestId('v6-clash')).toBeEmpty(); await expect(timeBox(page)).toBeFocused(); await button(page, '+ Add this class').click();
  await button(page, 'Preview my week').click(); await expect(page.getByText('Clay', { exact: true })).toBeVisible(); await expect(page.getByText(/^Same time as/)).toHaveCount(0);
});
test('a place said with a class is shown back before anything is saved, each class with its own (QA-DEF-13347)', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0]); await write(page, 'Mon 4 PM Beginners at Kothrud, Wed 5pm Advanced at Baner, Fri 6pm Clay');
  for (const line of ['Mon · 4 PM · Kothrud', 'Wed · 5 PM · Baner', 'Fri · 6 PM']) await expect(page.getByText(line, { exact: true })).toBeVisible();
});
test('classes written without a time stand in the list and ask for it; nothing is saved until they have one (QA-DEF-13487)', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0]); await write(page, 'Sat 10am Clay, Sunday Dance, Tuesday Pottery, Friday off');
  await expect(page.getByText('Sat · 10 AM', { exact: true })).toBeVisible(); for (const line of ['Sun · No time yet', 'Tue · No time yet']) await expect(page.getByText(line, { exact: true })).toBeVisible(); await expect(page.getByText('Friday', { exact: false }).nth(1)).toHaveCount(0);
  await button(page, 'Complete 2 classes to continue').click(); await pickTime(page, '11 AM'); await button(page, 'Done').click(); await expect(page.getByText('Sun · 11 AM', { exact: true })).toBeVisible();
  await button(page, 'Complete 1 class to continue').click(); await sheet(page).getByRole('button', { name: /^Remove/ }).click(); await expect(button(page, 'Save my classes')).toBeEnabled(); expect(await page.evaluate(() => (window as any).__v6.saves.length)).toBe(0);
});
test('by hand: a day is needed, a time is needed, then the class is listed', async ({ page }) => {
  await atStepThree(page); await button(page, '✋ Manual').click();
  await button(page, '+ Add this class').click(); await expect(page.getByText('Pick at least one day', { exact: true })).toBeVisible();
  await button(page, 'Tue').click(); await button(page, '+ Add this class').click(); await expect(page.getByText('Use a time like 4:00 PM', { exact: true })).toBeVisible();
  await pickTime(page, '5:30 PM'); await page.getByLabel('Class name', { exact: true }).fill('Beginners'); await button(page, '+ Add this class').click();
  await expect(page.getByText('Tue · 5:30 PM', { exact: true })).toBeVisible();
  await button(page, 'Preview my week').click(); await expect(page.getByTestId('v6-b_review')).toBeVisible();
});
test('I’ll add this later goes to Today and saves no class', async ({ page }) => {
  await atStepThree(page); await button(page, 'I’ll add this later').click();
  await expect(page.getByTestId('v6-b_schedule')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__v6.saves.length)).toBe(0);
});
test('many classes: the list scrolls inside itself, the class just added is in view, Preview and Confirm stay in sight, and each can be removed (V6.5 CHG-29, V6-R-73)', async ({ page }) => {
  test.setTimeout(120_000); await atStepThree(page); await button(page, '✋ Manual').click(); const inside = page.getByTestId('v6-inside'), names = ['Ants', 'Bees', 'Cats', 'Dogs', 'Emus', 'Foxes'];
  for (const [i, name] of names.entries()) { await page.waitForTimeout(450); /* the second of two quick taps is not another class (QA-DEF-13332) */ await byHand(page, [['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]], '4 PM', name); await expect(button(page, `Remove ${name}`)).toBeInViewport({ ratio: 0.9 }); await expect(button(page, 'Preview my week')).toBeInViewport({ ratio: 1 }); }
  expect(await inside.evaluate(e => { const s = [...e.querySelectorAll('*'), e].find(x => x.scrollHeight > x.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(x).overflowY)); return !!s && s.scrollTop > 0; })).toBe(true);
  await button(page, 'Remove Ants').click(); await expect(inside.getByText('Ants', { exact: true })).toHaveCount(0);
  await button(page, 'Preview my week').click(); await page.setViewportSize({ width: 320, height: 568 }); await expect(button(page, 'Confirm my week')).toBeInViewport({ ratio: 1 }); await button(page, 'Remove Foxes').scrollIntoViewIfNeeded(); await button(page, 'Remove Foxes').click(); await expect(page.getByTestId('v6-inside').getByText('Foxes', { exact: true })).toHaveCount(0);
});
for (const [width, height] of [[320, 640], [360, 640], [320, 568]] as const) test(`${width} by ${height}: each class just added is in sight above the button bar, with its Remove (QA-DEF-15011)`, async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width, height }); await atStepThree(page); await button(page, '✋ Manual').click();
  for (const [i, name] of ['Ants', 'Bees', 'Cats', 'Dogs'].entries()) { await page.waitForTimeout(450); await byHand(page, [['Mon', 'Tue', 'Wed', 'Thu'][i]], '4 PM', name); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 10_000 }); /* the short message stands over the screen for 2.3 s, as in V6 */
    const all = await page.evaluate(n => { const r = (e: Element | null) => e?.getBoundingClientRect(), b = r(document.querySelector(`[aria-label="Remove ${n}"]`))!, at = document.elementFromPoint(b.x + b.width / 2, b.bottom - 2); return { free: !!at?.closest(`[aria-label="Remove ${n}"]`), low: b.bottom, bar: r(document.querySelector('[data-testid=v6-dock]'))?.top ?? innerHeight }; }, name);
    expect(all.free, `${name} ${JSON.stringify(all)}`).toBe(true); expect(all.low).toBeLessThanOrEqual(all.bar); await expect(button(page, 'Preview my week')).toBeInViewport({ ratio: 1 }); }
});
