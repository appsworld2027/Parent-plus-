// V6-SHT-10: Write it instead, beside the locked prototype for four subjects, and what a coach may do to it.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { differences, measure, type Item } from '../compare';
import { kept, refuse, watch } from '../record-support';
import { KID, SUBJECTS as WHO, people, sent, signIn, v6On, type Who } from '../studentsBackend';
import { twice } from '../bigText';
import { calls } from '../w6-support';
import { OUT, SAVED, SUBJECTS, button, check, errors, openToday, say, settled, sheet, shot } from './kit';

async function drawn(page: Page, browser: Browser, who: Who) {
  const acts = await page.getByRole('group', { name: 'In which activity?' }).getByRole('button').allInnerTexts(), skills = JSON.stringify(who.skills.slice(0, 3)), v6 = await v6On(browser, who, 'recs');
  await v6.evaluate(`setStage(9);AC[S.exp]=${JSON.stringify(acts)}.map(n=>[n,'x',5,${skills}]);E().chips=${skills};render();act('cropen',1);act('crmode:text',1)`); await v6.waitForTimeout(300);
  await v6.evaluate(() => { document.querySelectorAll('#p1 .sim,#p1 .frb').forEach(e => e.remove()); const w = document.createTreeWalker(document.querySelector('#p1')!, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) n.textContent = n.textContent!.replace('Mon, 21 Dec', 'Wed, 23 Dec'); }); return v6;
}
for (const who of WHO) test(`beside V6, ${who.id}`, async ({ page, browser }) => {
  await watch(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await signIn(page, who, { data: people(who, { 'rpc class_media_agreements': [[]], 'rpc class_memory': [[]], 'rpc my_captures': [[]], 'rpc save_capture': [{ id: 'c', state: 'waiting', review: null, revision: null }], families: who.kids.map((name, i) => ({ student_id: KID(i), student_name: name, status: 'connected', link_id: `l${i}`, request_id: null, held_count: 0, oldest_held_expires_at: null })) }) });
  await page.getByTestId('v6-record').click(); await button(page, /Write it instead/).click(); await expect(page.getByText('What is it for?', { exact: true })).toBeVisible(); await expect(page.getByText('In which activity?')).toBeVisible(); await settled(page);
  const v6 = await drawn(page, browser, who); for (const p of [page, v6]) { await p.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await p.mouse.move(0, 0); } await page.waitForTimeout(300);
  await shot(page, `write-app-${who.id}`); await v6.locator('#p1').screenshot({ path: `${OUT}/write-v6-${who.id}.png` });
  const plain = (l: Item[]) => l.map(i => ({ ...i } as Item)), d = differences(plain(await measure(v6, '#p1 .cr')), plain(await measure(page, '[data-testid=v6-check]')), []); say('SHT-10', `beside V6 ${who.id}`, d); expect(d).toEqual([]);
});
const open = async (page: Page, more = {}) => { await watch(page); await openToday(page, SUBJECTS[0], { rpcs: { save_capture: SAVED, ...more } }); await page.getByTestId('v6-record').click(); await expect(sheet(page)).toBeVisible(); }, write = async (page: Page) => { await button(page, /Write it instead/).click(); await expect(check(page)).toBeVisible(); await settled(page); }, box = (page: Page) => page.getByLabel('What happened?');
test('three ways lead to it: the first page, Write beside the microphone, and a refused microphone', async ({ page }) => {
  await open(page); await write(page); await button(page, 'Close').click(); await expect(check(page)).toHaveCount(0); await expect(sheet(page)).toHaveCount(0); expect(await kept(page)).toEqual([]);
  await page.getByTestId('v6-record').click(); await button(page, /^Record audio/).click(); await settled(page); await button(page, 'Write').click(); await expect(check(page)).toBeVisible(); await settled(page); await button(page, 'Close').click();
  await page.getByTestId('v6-record').click(); await refuse(page, 'NotAllowedError'); await button(page, /^Record audio/).click(); await settled(page); await button(page, 'Start recording').click(); await expect(page.getByText('We can’t use the microphone here')).toBeVisible(); await shot(page, 'mic-refused'); await button(page, 'Write instead').click(); await expect(check(page)).toBeVisible(); say('SHT-10', 'three ways lead to it', 'PASS');
});
test('empty cannot be saved; words are saved once, also with a second tap', async ({ page }) => {
  const e = errors(page); await open(page); await write(page); await button(page, 'Others').click(); await button(page, /^Add a few words/).click(); await expect(box(page)).toBeFocused(); expect((await calls(page)).filter(([n]) => n === 'save_capture')).toEqual([]);
  await box(page).fill('Kabir held the balance for ten seconds'); await shot(page, 'write-filled'); await button(page, /^Save/).last().dblclick(); await expect(page.getByText('Saved', { exact: true }).first()).toBeVisible(); await shot(page, 'write-saved'); await page.waitForTimeout(500);
  const all = (await calls(page)).filter(([n]) => n === 'save_capture'); expect(all).toHaveLength(1); expect((all[0][1] as any).p_capture).toMatchObject({ mode: 'text', words: 'Kabir held the balance for ten seconds' }); await button(page, 'Done').click(); expect(await kept(page)).toEqual([]); expect(e).toEqual([]); say('SHT-10', 'saved once with a double tap', 'PASS');
});
test('Back with words asks; the page closed and opened again offers them', async ({ page }) => {
  await open(page); await write(page); await box(page).fill('Diya helped Aarav'); await page.goBack(); await expect(page.getByText('Nothing is saved yet')).toBeVisible(); await shot(page, 'write-back-asks'); await button(page, 'Keep reviewing').click(); await expect(box(page)).toHaveValue('Diya helped Aarav'); await page.waitForTimeout(1200);
  const other = await page.context().newPage(); await page.close(); await openToday(other, SUBJECTS[0]).catch(() => undefined); if (!await other.getByTestId('v6-today').isVisible()) await other.goto('/'); await expect(other.getByTestId('v6-today')).toBeVisible(); await other.getByTestId('v6-record').click(); await expect(other.getByText('You have an unfinished recording')).toBeVisible(); await button(other, 'Continue my draft').click(); await expect(box(other)).toHaveValue('Diya helped Aarav'); say('SHT-10', 'Back asks; page closed: words offered again', 'PASS');
});
test('without a connection the words wait and go once when it is back', async ({ page, context }) => {
  await open(page); await write(page); await button(page, 'Others').click(); await box(page).fill('Goes later'); await context.setOffline(true); await button(page, /^Save/).last().click(); await page.waitForTimeout(1500); await shot(page, 'write-offline'); const words = await page.getByRole('dialog').innerText(); say('SHT-10', 'offline: the page says', words.slice(0, 300)); expect(words).not.toMatch(/could not|error/i);
  expect((await calls(page)).filter(([n]) => n === 'save_capture')).toEqual([]); await context.setOffline(false); await expect.poll(async () => (await calls(page)).filter(([n]) => n === 'save_capture').length, { timeout: 15_000 }).toBe(1); say('SHT-10', 'offline: sent once afterwards', 'PASS');
});
for (const width of [390, 320]) test(`200 percent text, ${width}: written and saved`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page); await twice(page); await write(page); await twice(page); await page.waitForTimeout(400); await shot(page, `write-200-${width}`); await button(page, 'Others').click(); await box(page).fill('Large words'); await button(page, /^Save/).last().click(); await expect(page.getByText('Saved', { exact: true }).first()).toBeVisible();
  const wide = await page.evaluate(() => document.documentElement.scrollWidth); expect(wide).toBeLessThanOrEqual(width + 1); say('SHT-10', `200 percent ${width}`, 'PASS');
});
