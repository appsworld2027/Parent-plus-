// P429, own browser probe for #970: a like spelling holds the real check step until the coach answered. PW: npx playwright test -c testing/v6/p429/playwright.config.ts --trace off
import { expect, test, type Browser, type Page } from '@playwright/test';
import { differences, measure, type Item } from '../compare';
import { PHONE, kept, urls, watch } from '../record-support';
import { KID, SUBJECTS, at, button, cutOff, people, same as sameScreen, sent, signIn, tab, v6On, type Data, type Who } from '../studentsBackend';

test.use(PHONE);
const WORDS = 'Balanced for ten seconds without help', DAY: [string, string] = ['Mon, 21 Dec', 'Wed, 23 Dec'], check = (page: Page) => page.getByTestId('v6-check'), saved = (page: Page) => page.getByTestId('v6-check-saved');
const agree = (no: number[] = []) => Array.from({ length: 6 }, (_, i) => ({ student_id: KID(i), photos: !no.includes(i), videos: !no.includes(i), sharing: !no.includes(i), ai_notes: true }));
async function start(page: Page, who: Who, { no = [], data = {} }: { no?: number[]; data?: Data } = {}) {
  await watch(page); await page.emulateMedia({ reducedMotion: 'reduce' });
  await signIn(page, who, { data: people(who, { 'rpc class_media_agreements': [agree(no)], families: who.kids.map((name, i) => ({ student_id: KID(i), student_name: name, status: 'connected', link_id: `link-${i}`, request_id: null, held_count: 0, oldest_held_expires_at: null })), 'rpc class_memory': [[]], 'rpc my_captures': [[]], 'rpc save_capture': [{ id: 'c', state: 'waiting', review: null, revision: null }], ...data }) }); await page.getByTestId('v6-record').click(); await expect(page.getByTestId('v6-record-sheet')).toBeVisible();
}
const camera = (page: Page) => expect.poll(() => page.getByTestId('v6-camera').locator('video').evaluate(v => (v as HTMLVideoElement).videoWidth)).toBeGreaterThan(0);
async function take(page: Page, way: 'photo' | 'video' | 'audio' | 'text') {
  if (way === 'text') await button(page, /Write it instead/).click();
  else if (way === 'photo') { await button(page, /^Take a photo/).click(); await camera(page); await button(page, 'Take photo').click(); }
  else { await button(page, way === 'video' ? /^Record video/ : /^Record audio/).click(); if (way === 'video') await camera(page); await button(page, 'Start recording').click(); await expect(page.getByText('● Recording on this device')).toBeVisible(); await page.waitForTimeout(700); await page.clock.setFixedTime(new Date(new Date(at('2026-12-23', '17:20')).getTime() + 12_000)); await button(page, 'Stop and review').click(); }
  await expect(check(page)).toBeVisible(); await expect(page.getByText('What is it for?', { exact: true })).toBeVisible(); if (way === 'video') await expect(page.getByRole('switch', { name: /^Keep the sound/ })).toBeVisible();
}
for (const width of [390, 320]) test(`like spelling at ${width}: asked, held, then sent once`, async ({ page }) => {
  const base = SUBJECTS[0], who = { ...base, kids: base.kids.map((k, i) => (i === 0 ? 'Rehan I' : k)) } as unknown as Who; test.setTimeout(90_000); await page.setViewportSize({ width, height: 812 });
  await start(page, who, { data: { 'rpc v6_ordinary_words': [null], 'rpc share_moment_picture': [{ id: 's', observation: 'o', parents: 1, shared_at: '2026-12-23T11:51:00Z' }] } });
  await take(page, 'photo'); await button(page, 'A student').click(); await page.getByRole('group', { name: 'In which activity?' }).getByRole('button').nth(2).click(); await button(page, who.kids[1]).click(); await page.getByLabel('What happened?').fill('Smiled at the end'); await button(page, new RegExp(`^${who.skills[0]}: not noted`)).click();
  await page.getByRole('switch', { name: /^Share a picture/ }).click(); await page.getByLabel('Caption', { exact: true }).fill('Reehan helped too');
  await expect(page.getByText(/Reehan.*name\?/)).toBeVisible(); await page.getByText(/Reehan.*name\?/).scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.SHOTS}/ask-${width}.png` });
  const foot = await check(page).getByRole('button').allInnerTexts(); console.log('buttons while asked:', foot.slice(-4).join(' | '));
  for (const b of await page.getByRole('button', { name: /^Save|share the picture|Answer/ }).all()) await b.click({ force: true, timeout: 1500 }).catch(() => {});
  expect((await sent(page)).map(c => c[0]).filter(n => /save_capture|prepare|upload|share_moment/.test(n))).toEqual([]);
  await page.context().setOffline(true); await page.context().setOffline(false);
  expect((await sent(page, 'share_moment_picture'))).toEqual([]);
  await button(page, 'No, not another child').click(); await button(page, 'Save and share the picture').dblclick(); await expect(saved(page)).toBeVisible(); await expect(page.getByText(/Picture shared with/)).toBeVisible();
  expect((await sent(page)).map(c => c[0]).filter(n => /save_capture|prepare|upload|ordinary|share_moment/.test(n))).toEqual(['save_capture', 'prepare_moment_picture', 'upload', 'v6_ordinary_words', 'share_moment_picture']);
});
