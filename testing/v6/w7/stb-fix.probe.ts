// W7 round 2, lane STB: the toasts, sheets and failure words that need arranged answers (fixtures).
import { test, type Page } from '@playwright/test';
import * as ST from '../studentsBackend';
import * as W6 from '../w6-support';
import * as IDN from '../identityFixture';
import * as PAR from '../parent-support';
import { SCREENS, net, prepare } from './a11y-kit';
import { OUT, keep, sheet, toast } from './stb-pop';
import { publishPage, moreWays } from './real';
const at = (n: number) => SCREENS.find(s => s[0] === n)![2], b = (p: Page, n: string | RegExp) => p.getByRole('button', { name: n, ...(typeof n === 'string' ? { exact: true } : {}) });
const say = async (p: Page, name: string) => { await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}${name}.png` }); keep({ name, words: (await p.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(0, 700) }); };
test.beforeEach(async ({ context }) => { await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined); });
test('inbox sheets', async ({ page }) => {
  await prepare(page); await at(45)(page, {}); await b(page, /^Reply/).first().waitFor();
  await sheet(page, 'f-reply', () => b(page, /^Reply/).first().click()); await sheet(page, 'f-invite', () => b(page, /^Invite/).first().click());
  await b(page, /^Reply/).first().click(); await toast(page, 'f-reply-copied', () => b(page, /^Approve/).click());
});
test('fees', async ({ page }) => { await prepare(page); await at(47)(page, {}); await b(page, /^Confirm .* paid/).first().waitFor(); await page.screenshot({ path: `${OUT}f-fees-before.png` }); await toast(page, 'f-fees-paid', () => b(page, /^Confirm .* paid/).first().click()); });
test('fees refused', async ({ page }) => { await prepare(page); await at(47)(page, {}); await b(page, /^Confirm .* paid/).first().waitFor(); await net(page, '500', 'rpc'); await b(page, /^Confirm .* paid/).first().click(); await page.waitForTimeout(2500); await say(page, 'f-fees-500'); });
test('opps and academy refused', async ({ page }) => { await prepare(page); await at(44)(page, {}); await net(page, '500'); await toast(page, 'f-opps-500', () => b(page, /weekend batch/).click()); });
test('academy refused', async ({ page }) => { await prepare(page); await at(48)(page, {}); await b(page, 'Invite a coach').waitFor(); await net(page, '500'); await b(page, 'Invite a coach').click(); await page.waitForTimeout(1200); await say(page, 'f-academy-500'); });
test('page publish and share', async ({ page }) => {
  await prepare(page); await IDN.open(page, IDN.SUBJECTS[0], { live: true }); await IDN.go(page, 'page'); await toast(page, 'f-unpublish', () => b(page, 'Unpublish').click()); await toast(page, 'f-publish', () => publishPage(page));
  await net(page, '500'); await toast(page, 'f-unpublish-500', () => b(page, 'Unpublish').click()); await net(page, 'ok');
  await moreWays(page); await toast(page, 'f-copied', () => b(page, /Web page link/).click()); });
for (const k of ['card', 'qr', 'wa', 'brochure', 'creative'] as const) test(`file ${k}`, async ({ page }) => { await prepare(page); await IDN.open(page, IDN.SUBJECTS[0], { live: true }); await IDN.go(page, k); const d = page.waitForEvent('download', { timeout: 9000 }).then(x => x.suggestedFilename(), () => null); await toast(page, `f-file-${k}`, () => b(page, 'Share').click()); keep({ name: `f-file-${k}`, download: await d, at: await page.evaluate(() => [...document.querySelectorAll('[data-testid^=v6-]')][0]?.getAttribute('data-testid')) }); });
test('feedback toasts', async ({ page }) => {
  await prepare(page); await ST.signIn(page); await ST.tab(page, 'Feedback'); await b(page, /Type/).click(); await toast(page, 'f-type-empty', () => b(page, 'Preview message').click());
  await b(page, /Voice/).click(); await toast(page, 'f-voice-empty', () => b(page, 'Preview message').click()); await toast(page, 'f-voice-mic', () => b(page, 'Record feedback').click()); });
test('review refused', async ({ page }) => { await prepare(page); await at(29)(page, {}); await net(page, '500'); await b(page, 'Approve and send').click(); await page.waitForTimeout(2500); await say(page, 'f-review-500'); });
test('add students refused', async ({ page }) => { await prepare(page); await at(26)(page, {}); await page.getByLabel('Student names').fill('Uma\nVed'); await net(page, '500'); await b(page, 'Add these students').click(); await page.waitForTimeout(3000); await say(page, 'f-add-500'); });
test('photo not set up', async ({ page }) => { await prepare(page); await at(26)(page, {}); const c = page.waitForEvent('filechooser'); await b(page, /Import from a photo/).click(); await toast(page, 'f-photo', async () => (await c).setFiles('testing/v6/evidence/' + require('node:fs').readdirSync('testing/v6/evidence').find((x: string) => /\.(png|webp|jpg)$/.test(x)))); });
test('join refused', async ({ page }) => { await prepare(page); await ST.signIn(page, ST.SUBJECTS[0], { data: ST.people(ST.SUBJECTS[0], { enrolments: [] }) }); await ST.tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await b(page, 'Add to a class').click(); await page.waitForTimeout(400); await net(page, '500'); await toast(page, 'f-join-500', () => page.getByTestId('v6-sheet').getByText('Beginners', { exact: true }).click()); keep({ name: 'f-join-500', sheetOpen: await page.getByTestId('v6-sheet').count() }); });
test('parent invite refused', async ({ page }) => { await prepare(page); await at(27)(page, {}); await b(page, /^Connect /).click(); const s = page.getByTestId('v6-sheet'); await s.getByRole('textbox').fill('parent@example.test'); await s.getByRole('checkbox').click(); await net(page, '500'); await s.getByRole('button').last().click(); await say(page, 'f-parent-500'); await page.mouse.click(195, 40); });
test('sign out question', async ({ page }) => { await prepare(page); await at(49)(page, {}); await page.evaluate(() => { for (const k of ['a']) void k; const g = Storage.prototype.getItem; Storage.prototype.getItem = function (key: string) { if (/attendance|observation/i.test(key)) throw new Error('unreadable'); return g.call(this, key); }; }); await sheet(page, 'f-signout-ask', () => b(page, 'Sign out').click()); });
test('parent screens', async ({ page }) => {
  await prepare(page); await PAR.openGuest(page, PAR.guestAnswers(W6.SUBJECTS[0])); await b(page, 'Ask a question').click(); await page.getByTestId('v6-par_faq').waitFor();
  for (const q of ['What are the timings?', 'What are the fees?', 'Is it safe?']) await b(page, q).click(); await say(page, 'f-ask'); const n = await page.getByText('Is it safe?').count(); await b(page, 'Ask').click(); keep({ name: 'f-ask-empty', before: n, after: await page.getByText('Is it safe?').count() });
  await page.goBack(); await page.waitForTimeout(500); keep({ name: 'f-parent-back', id: await page.getByTestId('v6-par_open').count(), url: page.url().replace(/[0-9a-f]{20,}/, '<ref>') });
  await b(page, 'Enquire now').first().click(); await page.getByTestId('v6-par_enq').waitFor(); await b(page, 'Send to the coach').click(); await say(page, 'f-enq-errors');
  await page.getByLabel('Your name').fill('Priya'); await page.getByLabel(/Child.?s? age/).fill('6'); await page.getByLabel('Message').fill('Is there a trial class on Saturday?'); await page.getByLabel(/phone/i).fill('9876543210'); await page.getByRole('checkbox').click();
  await PAR.setAnswer(page, 'submit_page_enquiry', { fail: 500 }); await b(page, 'Send to the coach').click(); await page.waitForTimeout(1200); await say(page, 'f-enq-500'); await page.getByText(/could not|try again/i).last().scrollIntoViewIfNeeded().catch(() => undefined); await page.screenshot({ path: `${OUT}f-enq-500b.png` });
  await PAR.setAnswer(page, 'submit_page_enquiry', 'offline'); await page.context().setOffline(true); await b(page, 'Send to the coach').click(); await page.waitForTimeout(1200); await say(page, 'f-enq-offline'); await page.context().setOffline(false);
  await PAR.setAnswer(page, 'submit_page_enquiry', true); await b(page, 'Send to the coach').click(); await say(page, 'f-enq-thanks'); });
test('parent page unavailable', async ({ page }) => { await prepare(page); await PAR.openGuest(page, { ...PAR.guestAnswers(W6.SUBJECTS[0]), public_coach_page_v2: null }); await say(page, 'f-page-gone'); });
