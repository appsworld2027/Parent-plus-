// Tab d, Doubtful words (VL-D, VL-I).
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './support/lab.ts';
import { heard, kept, misfits, player, words } from './support/words.ts';

const ONE = 'Meera was brave on the beam today and she jumped well', TWO = 'Mira was brave on the team today and she sang well';
const pair = () => [heard('t1', 'one', ONE), heard('t2', 'two', TWO)], items = (page: Page) => page.getByRole('list', { name: 'Doubtful words' }).getByRole('listitem');

test('VL-D-01, 02 each doubtful word with its reason and both wordings, not by colour alone', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: pair(), names: ['Mira'] }); await expect(items(page)).toHaveCount(3);
  await expect(items(page).nth(0)).toContainText('close to a name on your list: Mira'); await expect(items(page).nth(1)).toContainText('beam'); await expect(items(page).nth(1)).toContainText('team'); await expect(items(page).nth(1)).toContainText('Another engine heard it differently');
  await expect(page.locator('[data-word]').nth(5)).toHaveText(/beam.*doubtful/); await expect(page.locator('[data-word]').nth(1)).toHaveText('was');
});
test('VL-D-07 hear, keep, take the other wording, type; the list gets shorter and stays so', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: pair(), names: ['Mira'] });
  await items(page).nth(1).getByRole('button', { name: /^Hear/ }).click(); const { at } = await player(page); expect(at).toBeGreaterThanOrEqual(2.45); expect(at).toBeLessThan(2.8);
  await items(page).nth(1).getByRole('button', { name: 'Take “team”' }).click(); await expect(items(page)).toHaveCount(2); await expect(items(page).nth(1).getByRole('button').first()).toBeFocused();
  await items(page).nth(0).getByRole('button', { name: 'Keep “Meera”' }).click(); await expect(items(page)).toHaveCount(1);
  await items(page).nth(0).getByLabel('Or type it').fill('leapt'); await items(page).nth(0).getByLabel('Or type it').press('Enter'); await expect(page.getByText('Every marked word is settled.')).toBeVisible(); await expect.poll(async () => (await kept(lab)).corrected).toBe('Meera was brave on the team today and she leapt well');
  await page.reload(); await expect(page.getByText('Every marked word is settled.')).toBeVisible(); await page.getByRole('button', { name: 'Undo' }).click(); await expect(items(page)).toHaveCount(1);
});
test('VL-D-05 the listed name can be taken', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: [heard('t1', 'one', 'Meera ran'), heard('t2', 'two', 'Meera ran')], names: ['Mira'] }); await items(page).nth(0).getByRole('button', { name: 'Take “Mira”' }).click(); await expect.poll(async () => (await kept(lab)).corrected).toBe('Mira ran'); });
test('VL-D-04 one engine alone: one banner, no page of underlines, no word called sure', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: [heard('t1', 'one', ONE)] }); await expect(page.getByText(/Only one engine listened, so nothing checks it/)).toHaveCount(1); await expect(page.getByText(/no word here is called sure/i)).toBeVisible(); await expect(items(page)).toHaveCount(0); await expect(page.locator('[data-word]', { hasText: 'doubtful' })).toHaveCount(0); await expect(page.getByText('Nothing is marked')).toHaveCount(0);
});
test('VL-D-03 the page says why Whisper’s score is not used', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: pair() }); await expect(page.getByText(/Whisper.*own score is not trustworthy/)).toBeVisible(); });
test('VL-D-06 loud noise is a reason, and the word is too noisy', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: pair(), quality: { loudAt: [2] } }); await expect(items(page).filter({ hasText: 'beam' })).toContainText('It was loud at that second'); await expect(items(page).filter({ hasText: 'beam' })).toContainText('Too noisy'); });
test('VL-D-08 the strictness slider, with the keyboard', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: [heard('t1', 'one', 'the sheep ran'), heard('t2', 'two', 'the ship ran')] }); const slider = page.getByRole('slider', { name: 'How strict' }); await expect(items(page)).toHaveCount(0); await slider.focus(); await page.keyboard.press('ArrowRight'); await expect(slider).toHaveAttribute('aria-valuetext', /4 of 5/); await expect(items(page)).toHaveCount(1); await expect(slider).toBeFocused();
  await expect.poll(async () => (await kept(lab)).work?.strictness).toBe(4); await page.reload(); await expect(items(page)).toHaveCount(1);
});
test('VL-D-09 the three numbers, after corrections only', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: pair() }); await expect(page.getByText(/numbers stand here once you have corrected/)).toBeVisible(); await items(page).filter({ hasText: 'beam' }).getByRole('button', { name: 'Take “team”' }).click(); await items(page).filter({ hasText: 'jumped' }).getByRole('button', { name: /^Keep/ }).click();
  // beam was wrong and marked; jumped was right and marked for nothing.
  await expect(page.getByTestId('wrong-marked')).toHaveText('1'); await expect(page.getByTestId('wrong-missed')).toHaveText('0'); await expect(page.getByTestId('right-marked')).toHaveText('1');
});
test('VL-D-09 what was really said counts more, when it was typed', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: [heard('t1', 'one', 'the beam was high', { truth: 'the bean was dry' }), heard('t2', 'two', 'the team was high')] }); await expect(page.getByTestId('wrong-marked')).toHaveText('1'); await expect(page.getByTestId('wrong-missed')).toHaveText('1'); await expect(page.getByTestId('right-marked')).toHaveText('0'); });
test('VL-D-10 nothing marked, and what that does not prove', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: [heard('t1', 'one', 'Kabir ran'), heard('t2', 'two', 'Kabir ran')] }); await expect(page.getByText('Nothing is marked.')).toBeVisible(); await expect(page.getByText(/two engines can make the same mistake/)).toBeVisible(); });
test('no transcript yet', async ({ lab, page }) => { await words(lab, 'doubt', {}); await expect(page.getByText(/No transcript yet/)).toBeVisible(); });
test('a second engine can be chosen; the first asked twice is not offered', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: [...pair(), heard('t3x', 'three', ONE), heard('t4xx', 'one', ONE)] }); const second = page.getByLabel('Checked by'); await expect(second.locator('option')).toHaveText(['three', 'two']); await expect(items(page)).toHaveCount(0); await second.selectOption('two'); await expect(items(page)).toHaveCount(2); });
test('VL-H-11 tags from an engine or the list are text', async ({ lab, page }) => { page.on('dialog', () => { throw new Error('a tag was run'); }); await words(lab, 'doubt', { transcripts: [heard('t1', 'one', 'she ran <img/src=x/onerror=alert(1)> far'), heard('t2', '<b>two</b>', 'she ran <svg/onload=alert(1)> far')], names: ['<i>x</i>'] }); await expect(items(page)).toHaveCount(1); expect(await page.locator('#panel-doubt img, #panel-doubt svg, #panel-doubt b, #panel-doubt i').count()).toBe(0); });
test('VL-B-12 nothing leaves the phone here', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: pair() }); await expect.poll(() => lab.server.calls.length).toBe(2); lab.requests.length = 0; await items(page).nth(0).getByRole('button', { name: /^Hear/ }).click(); await items(page).nth(0).getByRole('button', { name: /^Take/ }).click(); await expect.poll(async () => (await kept(lab)).corrected).not.toBeNull(); expect(lab.requests.filter(q => !q.includes(' blob:'))).toEqual([]); expect(lab.server.calls.map(c => c.door)).toEqual(['options', 'options']); });
test('VL-D-01 an engine whose score counts was not sure; Whisper’s low score says nothing', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: [heard('t1', 'shruti', 'Kabir ran', { score: 0.1 }), heard('t2', 'groq-whisper', 'Kabir ran', { score: 0.1 })] }); await expect(items(page)).toHaveCount(2); await expect(items(page).first()).toContainText('The engine was not sure'); await expect(page.getByText('Written by Shruti.')).toBeVisible(); await expect(page.getByLabel('Checked by').locator('option')).toHaveText(['Whisper on Groq']);
  await page.locator('#pick').selectOption('t2'); await expect(page.getByText('Written by Whisper on Groq.')).toBeVisible(); await expect(items(page)).toHaveCount(0); await expect(page.getByText('Nothing is marked.')).toBeVisible();
});
test('live words check nothing', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: [heard('t1', 'one', ONE), heard('t2', 'two', TWO, { live: true })] }); await expect(page.getByText(/Only one engine listened, so nothing checks it/)).toBeVisible(); });
for (const width of [320, 360, 390, 430, 1280]) test(`VL-I-01, 03 ${width} wide: nothing cut off, nothing too small, no serious fault for a screen reader`, async ({ lab, page }) => {
  await page.setViewportSize({ width, height: 800 }); await words(lab, 'doubt', { transcripts: [heard('t1', 'one', `${ONE} Donaudampfschifffahrtsgesellschaftskapitaenswitwenrente a b`), heard('t2', 'two', `${TWO} a Donaudampfschifffahrtsgesellschaftskapitaenswitwenrente b`)], names: ['Mira'], quality: { loudAt: [2] } }); await expect(items(page).first()).toBeVisible(); expect(await misfits(page)).toEqual([]);
  expect((await new AxeBuilder({ page }).analyze()).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
});
test('one engine alone: a button leads to the tab where a second one can listen', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: [heard('t1', 'one', ONE)] }); await page.locator('#panel-doubt').getByRole('button', { name: 'Open the tab Live transcript' }).click(); await expect(page.locator('#panel-live')).toBeVisible(); await expect(page.locator('#panel-doubt')).toBeHidden(); await expect(page.locator('#tab-live')).toBeFocused(); await expect(page.locator('#tab-live')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel-live').getByLabel('Recording', { exact: true })).toHaveValue('r1');
});
test('two engines: no such button', async ({ lab, page }) => { await words(lab, 'doubt', { transcripts: pair() }); await expect(items(page)).toHaveCount(2); await expect(page.locator('#panel-doubt').getByRole('button', { name: 'Open the tab Live transcript' })).toHaveCount(0); });
const LINES = 'mira danced really very well. cover fell down', OTHER = 'mira danced kabir fell down';
test('VL-D-11 a wording that runs over the end of a line: the page asks, and guesses nothing', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: [heard('t1', 'one', LINES, { work: { steps: [], lines: { 0: 'Mira' }, second: null, strictness: 3 } } as object), heard('t2', 'two', OTHER)], names: ['Mira'] }); const ask = page.getByRole('group', { name: 'To which line do the words belong?' }), end = ask.getByLabel('Line 1 (Mira) ends'), ready = ask.getByRole('button', { name: 'Put it so' });
  await items(page).first().getByRole('button', { name: 'Take “kabir”' }).click(); await expect(ask).toContainText('The page cannot know which word belongs to which line'); await expect(end).toBeFocused(); await expect(ready).toBeDisabled(); await expect(end.locator('option')).toHaveText(['Please choose', 'before “kabir”', 'behind “kabir”']); expect((await kept(lab)).corrected).toBeNull();
  await ask.getByRole('button', { name: 'Back' }).click(); await expect(ask).toHaveCount(0); expect((await kept(lab)).corrected).toBeNull();
  await items(page).first().getByRole('button', { name: 'Take “kabir”' }).click(); await end.selectOption({ label: 'before “kabir”' }); await expect(page.getByTestId('lines-then')).toContainText('Line 1 (Mira): “mira danced”'); await expect(page.getByTestId('lines-then')).toContainText('Line 2: “kabir fell down”');
  await ready.focus(); await page.keyboard.press('Enter'); await expect(page.getByText('Every marked word is settled.')).toBeVisible(); await expect.poll(async () => (await kept(lab)).corrected).toBe(OTHER);
  const lines = page.locator('#panel-review section .rv-words'); await page.reload(); await page.locator('#tab-review').click(); await expect(lines).toHaveText(['miradanced', 'kabirfelldown']); await expect(page.getByLabel('Line 1 is about')).toHaveValue('Mira'); await expect(page.getByLabel('Line 2 is about')).toHaveValue('');
  await page.getByRole('button', { name: 'Undo' }).click(); await expect(lines).toHaveText(['miradancedreallyverywell.', 'coverfelldown']); await expect.poll(async () => (await kept(lab)).corrected).toBeNull();
});
test('VL-D-11 the same for words typed there', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: [heard('t1', 'one', LINES), heard('t2', 'two', OTHER)] }); await items(page).first().getByLabel('Or type it').fill('well kabir'); await page.keyboard.press('Enter'); await page.getByLabel('Line 1 ends').selectOption({ label: 'behind “well”' }); await page.getByRole('button', { name: 'Put it so' }).click(); await expect.poll(async () => (await kept(lab)).corrected).toBe('mira danced well kabir fell down');
});
for (const width of [320, 1280]) test(`VL-D-11 the question at ${width} wide: nothing cut off, nothing too small, no serious fault for a screen reader`, async ({ lab, page }) => {
  await page.setViewportSize({ width, height: 800 }); await words(lab, 'doubt', { transcripts: [heard('t1', 'one', LINES), heard('t2', 'two', 'mira danced kabir Donaudampfschifffahrtsgesellschaftskapitaenswitwenrente kabir fell down')] }); await items(page).first().getByRole('button', { name: /^Take/ }).click(); const end = page.getByLabel('Line 1 ends'); await expect(end.locator('option')).toContainText(['Please choose', 'before “kabir”, word 1', 'behind “kabir”, word 1', 'behind “Donau', 'behind “kabir”, word 3']); await end.selectOption({ index: 1 }); expect(await misfits(page)).toEqual([]);
  expect((await new AxeBuilder({ page }).analyze()).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
});
test('VL-D-12 three engines: always the same one checks, the page names it and those that are left out', async ({ lab, page }) => {
  await words(lab, 'doubt', { transcripts: [heard('t1', 'one', ONE), heard('t2', 'zeta', TWO), heard('t33', 'beta', ONE)] }); await expect(page.getByLabel('Checked by').locator('option:checked')).toHaveText('beta'); await expect(page.getByText('Compared with beta alone. Without a choice of yours it is always the same one. Also listened, not compared: zeta.')).toBeVisible();
  await page.getByLabel('Checked by').selectOption('zeta'); await expect(page.getByText('Compared with zeta alone, as you chose here. Also listened, not compared: beta.')).toBeVisible();
});
