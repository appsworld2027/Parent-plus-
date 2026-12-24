// V6-SCR-05 Tell us when you teach, compared with the locked prototype, and its rules. V6-ACT-28, 29, 32, 33.
import { expect, test } from '@playwright/test';
import { SAMPLE, SUBJECTS, atStepThree, button, compare, protoScreen } from './week-support';

const NOTES = [/^Groq turns/, /^Google reads/];
// A fake microphone, so Voice records for real in the browser. The words come from the fictional week-voice reply.
test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } });
for (const who of SUBJECTS) test.describe(who.id, () => {
  for (const [way, tab] of [['voice', '🎙 Voice'], ['photo', '📷 Photo'], ['text', '⌨ Text'], ['manual', '✋ Manual']] as const) {
    test(`${way} matches V6`, async ({ page, browser }, info) => {
      await atStepThree(page, who); await button(page, tab).click();
      if (way === 'text') await page.getByLabel('Your schedule', { exact: true }).fill(SAMPLE);
      const v6 = await protoScreen(browser, who, 'b_schedule', `S.sessions=[];S.tab='${way}'`);
      // Review-only parts of the prototype: the SIMULATED tags, the demo sentence, and the sample-timetable button (ours chooses a real photo).
      await v6.evaluate(() => {
        document.querySelectorAll('#p1 .sim').forEach(e => e.remove());
        document.querySelectorAll('#p1 p').forEach(p => { if (p.textContent!.startsWith('The real app records')) p.remove(); });
        // V6's sample time and class name are the examples in our empty boxes, never a value nobody chose (05-DECISIONS section 1, 23 Dec 2026; QA-DEF-13447).
        document.querySelectorAll<HTMLInputElement>('#p1 input').forEach(i => { if (i.value === '4:00 PM' || i.value === 'Beginners') { i.placeholder = i.value; i.value = ''; } });
        const sample = [...document.querySelectorAll('#p1 button')].find(b => b.textContent === 'Use a sample timetable'); if (sample) sample.textContent = 'Choose a photo';
      });
      expect(await compare(page, v6, 'v6-b_schedule', n => info.outputPath(n), NOTES)).toEqual([]);
    });
  }
});

test('a place said with a class is shown back before anything is saved, each class with its own (QA-DEF-13347)', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0]); await button(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('Mon 4 PM Beginners at Kothrud, Wed 5pm Advanced at Baner, Fri 6pm Clay'); await button(page, 'Read my schedule').click();
  await expect(page.getByTestId('v6-b_review')).toBeVisible(); for (const line of ['Mon · 4 PM · Kothrud', 'Wed · 5 PM · Baner', 'Fri · 6 PM']) await expect(page.getByText(line, { exact: true })).toBeVisible();
});
test('a class typed without a time is named on Your week, until it is there (QA-DEF-13487)', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0]); await button(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('Sat 10am Clay, Sunday Dance'); await button(page, 'Read my schedule').click();
  const said = page.getByText('No time was given for Dance. Add it with its time.', { exact: true }); await expect(page.getByTestId('v6-b_review')).toBeVisible(); await expect(said).toBeVisible();
  await button(page, '+ Add a class').click(); await button(page, '✋ Manual').click(); await button(page, 'Sun').click(); await page.getByLabel('Time', { exact: true }).fill('11 AM'); await page.getByLabel('Class name', { exact: true }).fill('Dance'); await button(page, '+ Add this class').click();
  await button(page, 'Preview my week').click(); await expect(page.getByText('Sun · 11 AM', { exact: true })).toBeVisible(); await expect(said).toHaveCount(0);
});
test('two classes without a time on one line are named apart, and a day off is not named (review of #834)', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0]); await button(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('Sat 10am Clay, Sunday Dance, Tuesday Pottery, Friday off'); await button(page, 'Read my schedule').click();
  await expect(page.getByText('No time was given for Dance, Pottery. Add it with its time.', { exact: true })).toBeVisible(); await expect(page.getByText('Sat · 10 AM', { exact: true })).toBeVisible();
});
test('text that is not a timetable makes no class and says so', async ({ page }) => {
  await atStepThree(page); await button(page, '⌨ Text').click();
  await page.getByLabel('Your schedule', { exact: true }).fill('see you soon'); await button(page, 'Read my schedule').click();
  await expect(page.getByText('We couldn’t read that. Try: Mon Wed 4pm Class name', { exact: true })).toBeVisible();
  await expect(page.getByTestId('v6-b_review')).toHaveCount(0);
});
test('by hand: a day is needed, a time is needed, then the class is listed', async ({ page }) => {
  await atStepThree(page); await button(page, '✋ Manual').click();
  await button(page, '+ Add this class').click(); await expect(page.getByText('Pick at least one day', { exact: true })).toBeVisible();
  await button(page, 'Tue').click(); await page.getByLabel('Time', { exact: true }).fill('4'); await button(page, '+ Add this class').click();
  await expect(page.getByText('Use a time like 4:00 PM', { exact: true })).toBeVisible();
  await page.getByLabel('Time', { exact: true }).fill('5:30 PM'); await page.getByLabel('Class name', { exact: true }).fill('Beginners'); await button(page, '+ Add this class').click();
  await expect(page.getByText('Tue · 5:30 PM', { exact: true })).toBeVisible();
  await button(page, 'Preview my week').click(); await expect(page.getByTestId('v6-b_review')).toBeVisible();
});
test('a timetable photo is read into the same review; an unreadable one says so', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0], { photoLines: ['My timetable', 'Monday Wednesday 4:00 PM Beginners'] }); await button(page, '📷 Photo').click();
  const pick = page.waitForEvent('filechooser'); await button(page, 'Choose a photo').click();
  await (await pick).setFiles({ name: 't.png', mimeType: 'image/png', buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]) });
  await expect(page.getByTestId('v6-b_review')).toBeVisible(); await expect(page.getByText('Mon · Wed · 4 PM', { exact: true })).toBeVisible();
});
test('a photo with no timetable makes no class', async ({ page }) => {
  await atStepThree(page); await button(page, '📷 Photo').click();
  const pick = page.waitForEvent('filechooser'); await button(page, 'Choose a photo').click();
  await (await pick).setFiles({ name: 't.png', mimeType: 'image/png', buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]) });
  await expect(page.getByText('We couldn’t read a timetable in that photo. Type it in instead.', { exact: true })).toBeVisible();
});
test.describe('voice', () => {
  test('what is said ends in the same review', async ({ page }) => {
    await atStepThree(page, SUBJECTS[0], { transcript: 'Tuesday and Thursday at 5 p.m. Sketching' });
    await button(page, 'Start recording').click(); await page.waitForTimeout(1200); await button(page, 'Stop recording').click();
    await expect(page.getByTestId('v6-b_review')).toBeVisible(); await expect(page.getByText('Tue · Thu · 5 PM', { exact: true })).toBeVisible();
  });
  test('without a transcription service it says so plainly and Text still works', async ({ page }) => {
    await atStepThree(page);
    await button(page, 'Start recording').click(); await page.waitForTimeout(1200); await button(page, 'Stop recording').click();
    await expect(page.getByText('Voice isn’t available right now. Type your week instead.', { exact: true })).toBeVisible();
    await button(page, '⌨ Text').click(); await expect(page.getByLabel('Your schedule', { exact: true })).toBeVisible();
  });
});
test('I’ll add this later goes to Today and saves no class', async ({ page }) => {
  await atStepThree(page); await button(page, 'I’ll add this later').click();
  await expect(page.getByTestId('v6-b_schedule')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__v6.saves.length)).toBe(0);
});
