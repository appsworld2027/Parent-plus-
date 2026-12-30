// Tab c, Review (VL-C, VL-I): play with the words following, correct with undo, give a line to a child.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './support/lab.ts';
import { heard, kept, misfits, player, words } from './support/words.ts';

const MIXED = 'मीरा ने beam पर बहुत अच्छा किया। Kabir was very brave today.';
const word = (page: import('@playwright/test').Page, name: string) => page.getByRole('button', { name, exact: true });

test('VL-C-01 the word now heard is marked, at three places', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)] }); const place = page.getByRole('slider', { name: 'Place in the recording' });
  for (const [second, text] of [[0.7, 'ने'], [3.2, 'किया।'], [5.6, 'today.']] as const) { await place.fill(String(second)); await expect(page.locator('[aria-current=true]')).toHaveText(text); }
  await place.fill('0'); await page.getByRole('button', { name: 'Play', exact: true }).click(); await expect(page.locator('[aria-current=true]')).toHaveText('beam', { timeout: 4000 }); const { at } = await player(page); expect(at).toBeGreaterThan(0.95); expect(at).toBeLessThan(1.8);
  await page.getByRole('button', { name: 'Pause', exact: true }).click(); expect((await player(page)).paused).toBe(true);
});
test('VL-C-02 a tapped word is heard; an estimated place says so', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)] }); await word(page, 'Kabir').click(); const { at } = await player(page); expect(at).toBeGreaterThanOrEqual(3.45); expect(at).toBeLessThan(3.8); await expect(page.getByText('about here')).toHaveCount(0);
  await expect.poll(async () => (await player(page)).paused, { timeout: 5000 }).toBe(true); expect((await player(page)).at).toBeLessThan(6);
});
test('VL-C-02 estimated', async ({ lab, page }) => { await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED, { timed: 'estimated' })] }); await word(page, 'Kabir').click(); await expect(page.getByText(/about here/)).toBeVisible(); });
test('VL-C-03 speeds', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)] }); for (const rate of [0.75, 1.25, 1.5, 1]) { const b = page.getByRole('group', { name: 'Speed' }).getByRole('button', { name: `${rate}×`, exact: true }); await b.click(); expect((await player(page)).rate).toBe(rate); await expect(b).toHaveAttribute('aria-pressed', 'true'); }
});
test('VL-C-04, 05, 08 correct, add, delete, a reload, and undo to the first text', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)] });
  await word(page, 'beam').click(); await page.getByLabel('Write it as').fill('bars'); await page.keyboard.press('Enter'); await expect(page.getByText('You changed 1 word.')).toBeVisible(); await expect(word(page, 'bars')).toBeFocused();
  await word(page, 'very').click(); await page.getByRole('button', { name: 'Delete word' }).click(); await expect(page.getByText('You changed 2 words.')).toBeVisible();
  await word(page, 'Kabir').click(); await page.getByRole('button', { name: 'Add after' }).click(); await page.getByLabel('Words to add').fill('Rao'); await page.getByRole('button', { name: 'Save', exact: true }).click(); await expect(page.getByText('You changed 3 words.')).toBeVisible();
  await expect.poll(async () => (await kept(lab)).corrected).toBe('मीरा ने bars पर बहुत अच्छा किया। Kabir Rao was brave today.'); await page.reload(); await expect(page.getByText('You changed 3 words.')).toBeVisible(); await expect(word(page, 'Rao')).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Undo' }).click(); await expect(page.getByText('You changed nothing yet.')).toBeVisible(); await expect(word(page, 'beam')).toBeVisible(); await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled(); await expect.poll(async () => (await kept(lab)).corrected).toBeNull();
});
test('VL-C-04 every word deleted: words can still be added', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', 'hello')] }); await word(page, 'hello').click(); await page.getByRole('button', { name: 'Delete word' }).click(); await page.getByRole('button', { name: 'Add words' }).click(); await page.getByLabel('Words to add').fill('hi'); await page.keyboard.press('Enter'); await expect(word(page, 'hi')).toBeVisible();
});
test('VL-C-06 a line for a child, or for nobody', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)], names: ['Mira', 'Kabir'] }); const line = page.getByLabel('Line 2 is about'); await expect(line).toHaveValue(''); await expect(page.getByText(/which child it is about. That stays on this device/)).toBeVisible(); await line.selectOption('Kabir'); await expect.poll(async () => (await kept(lab)).work?.lines).toEqual({ 1: 'Kabir' }); await page.reload(); await expect(line).toHaveValue('Kabir'); await line.selectOption({ label: 'Nobody' }); await expect.poll(async () => (await kept(lab)).work.lines).toEqual({});
});
test('VL-C-07 letters there and back; a correction made meanwhile keeps the other words', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)] }); const letters = page.getByRole('group', { name: 'Letters' }), text = () => page.locator('[data-word]').allTextContents(), first = await text();
  await letters.getByRole('button', { name: 'English letters' }).click(); expect((await text()).join(' ')).toBe('meera ne beam par bahut achchha kiya। Kabir was very brave today.'); await expect(page.getByText(/already in English letters stay/)).toBeVisible();
  await word(page, 'achchha').click(); await page.keyboard.press('Escape'); await word(page, 'achchha').click(); await page.getByLabel('Write it as').press('Enter'); await expect(page.getByText('You changed nothing yet.')).toBeVisible();
  await letters.getByRole('button', { name: 'As written' }).click(); expect(await text()).toEqual(first); expect((await kept(lab)).corrected).toBeNull();
});
test('VL-C-09 nothing to review yet', async ({ lab, page }) => { await words(lab, 'review', {}); await expect(page.getByText(/No transcript yet/)).toBeVisible(); await expect(page.getByRole('slider')).toHaveCount(0); });
test('no room on the phone: it is said and can be saved again', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)] }); await page.evaluate(() => { const g = globalThis as any, put = IDBObjectStore.prototype.put; g.room = () => { IDBObjectStore.prototype.put = put; }; IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; }); await word(page, 'beam').click(); await page.getByLabel('Write it as').fill('bars'); await page.keyboard.press('Enter');
  await expect(page.getByText(/not saved/i).first()).toBeVisible(); await expect(word(page, 'bars')).toBeVisible(); await page.evaluate(() => { (globalThis as any).room(); }); await page.getByRole('button', { name: 'Save again' }).click(); await expect.poll(async () => (await kept(lab)).corrected).toContain('bars');
});
test('the sound is gone: the words can still be corrected', async ({ lab, page }) => { await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)], noSound: true }); await expect(page.getByText(/sound of this recording cannot be read/)).toBeVisible(); await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeDisabled(); await word(page, 'beam').click(); await expect(page.getByLabel('Write it as')).toBeVisible(); });
test('VL-H-11 tags in words and names are text', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', '<b>one</b>', 'hello <img/src=x/onerror=alert(1)> there')], names: ['<i>Mira</i>'] }); page.on('dialog', () => { throw new Error('a tag was run'); });
  await expect(word(page, '<img/src=x/onerror=alert(1)>')).toBeVisible(); await word(page, 'hello').click(); await page.getByLabel('Write it as').fill('<script>alert(2)</script>'); await page.keyboard.press('Enter'); await expect(word(page, '<script>alert(2)</script>')).toBeVisible(); expect(await page.locator('#panel-review img, #panel-review script, #panel-review i, #panel-review b').count()).toBe(0);
});
test('VL-I-02 with the keyboard alone', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)] }); await word(page, 'मीरा').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await expect(word(page, 'beam')).toBeFocused(); await page.keyboard.press('End'); await expect(word(page, 'today.')).toBeFocused(); await page.keyboard.press('Home'); await expect(word(page, 'मीरा')).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page.getByLabel('Write it as')).toBeFocused(); await page.keyboard.press('Escape'); await expect(word(page, 'मीरा')).toBeFocused(); await expect(page.getByLabel('Write it as')).toHaveCount(0);
});
for (const width of [320, 360, 390, 430, 1280]) test(`VL-I-01, 03 ${width} wide: nothing cut off, nothing too small, no serious fault for a screen reader`, async ({ lab, page }) => {
  await page.setViewportSize({ width, height: 800 }); await words(lab, 'review', { transcripts: [heard('t1', 'one', `${MIXED} Donaudampfschifffahrtsgesellschaftskapitaenswitwenrente a`)], names: ['Mira'] }); await word(page, 'beam').click(); expect(await misfits(page)).toEqual([]);
  expect((await new AxeBuilder({ page }).analyze()).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
});
/** Read in the same moment as the event: a phone that puts the page away draws no further picture, so nothing may wait for one. */
for (const tab of ['review', 'doubt'] as const) for (const [how, what] of [['another tab', '#tab-record'], ['Sign out', '#out'], ['the page is put away', '']] as const) test(`${tab}: the sound stops at once: ${how}`, async ({ lab, page }) => {
  await words(lab, tab, { transcripts: [heard('t1', 'one', MIXED)] }); const audio = page.locator(`#panel-${tab} audio`); await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.readyState)).toBeGreaterThan(2);
  const [playing, after] = await audio.evaluate(async (a: HTMLAudioElement, press) => { await a.play(); const was = !a.paused; if (press) document.querySelector<HTMLElement>(press)!.click(); else window.dispatchEvent(new Event('pagehide')); return [was, a.paused]; }, what); expect(playing).toBe(true); expect(after).toBe(true);
});
test('VL-C-04 added before the first word of a line, a word goes into that line', async ({ lab, page }) => {
  await words(lab, 'review', { transcripts: [heard('t1', 'one', MIXED)] }); await word(page, 'Kabir').click(); await page.getByRole('button', { name: 'Add before' }).click(); await page.getByLabel('Words to add').fill('Then'); await page.keyboard.press('Enter'); await expect(page.locator('#panel-review section').nth(1).getByRole('button', { name: 'Then', exact: true })).toBeVisible(); await expect(page.locator('#panel-review section').first().getByRole('button', { name: 'Then', exact: true })).toHaveCount(0);
});
