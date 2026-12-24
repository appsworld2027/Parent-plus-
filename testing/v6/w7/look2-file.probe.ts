// S36-06 to 13, R44-05 to 08 on fixtures (testing/v6/identityFixture.ts): only there is the time fixed and the address https. Results: LOOK2_OUT.
import { appendFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { HOST, SUBJECTS, button, go, open, type Fake } from '../identityFixture';
import { looks, touch } from '../extra-rules';
import { flat, missing, noShareSheet, pdfPictures, pdfText, share, sheet } from './look2';

const OUT = process.env.LOOK2_OUT!, say = (...x: unknown[]) => appendFileSync(`${OUT}/log.txt`, x.map(y => (typeof y === 'string' ? y : JSON.stringify(y))).join(' ') + '\n');
for (const who of SUBJECTS) test(`file ${who.id}`, async ({ page }) => {
  await noShareSheet(page); await open(page, who, { live: true }); await go(page, 'brochure'); const said = await sheet(page, 'brochure'); await page.screenshot({ path: `${OUT}/screen-${who.id}.png` });
  const file = await share(page, `${OUT}/${who.id}.pdf`); expect(file).not.toBeNull(); const text = pdfText(file!); pdfPictures(file!, `${OUT}/${who.id}`);
  const lines = said.slice(said.findIndex(l => / Programme$/.test(l)), said.indexOf('Share')); say('FILE', who.id, 'screen:', lines); say('  not in file:', missing(lines, text)); say('  file:', flat(text));
  // Control pair: the same comparison must notice a gain and a time that are taken out.
  const gain = lines.find(l => l.startsWith('✓'))!.slice(2); say('  control:', missing(lines, text.replace(new RegExp(gain, 'i'), '')));
});
const week = (n: number) => ({ n });
for (const { n } of [9, 30, 60].map(week)) test(`week of ${n}`, async ({ page }) => {
  await noShareSheet(page); await page.addInitScript(n => { const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], f = window.fetch; Object.defineProperty(window, 'fetch', { configurable: true, get: () => (window as any).__f ?? f, set: v => { (window as any).__f = async (i: any, o: any) => { const r = await v(i, o); if (!String(i?.url ?? i).endsWith('/rpc/public_coach_page_v2')) return r; const b = await r.json(); if (b) b.timings = Array.from({ length: n }, (_, k) => ({ label: `Group ${String(1 + Math.floor(k / 3)).padStart(2, '0')}`, day: D[(k % 3) * 2 + Math.floor(k / 3) % 2], time: `${String(7 + Math.floor(k / 3) % 13).padStart(2, '0')}:${k % 2 ? '30' : '00'}`, minutes: 60, seats: null })); return new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; } }); }, n);
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'brochure'); const file = await share(page, `${OUT}/week-${n}.pdf`); if (!file) { say('WEEK', n, 'no file:', flat(await page.locator('body').innerText())); return; }
  const text = pdfText(file); pdfPictures(file, `${OUT}/week-${n}`); say('WEEK', n, flat(text));
});
const CASES: [string, Fake][] = [['nothing known', { live: true, noDetails: true, noClasses: true }], ['earlier words', { live: true, values: { about: 'OLDWORDS I am the best coach in town and my children win medals.', activity: 'OLDWORDS Superstar art', price_note: '' } }], ['fee note', { live: true, values: { price_note: 'Rs 1500 a month' } }], ['long area', { live: true, values: { area: 'Fictional Garden Community Hall behind the big banyan tree near the old lake, Bengaluru' } }], ['very long area', { live: true, values: { area: 'Fictional Garden Hall, 2nd lane, Indiranagar, Bengaluru, Karnataka, India, near the lake' } }], ['long fact', { live: true, values: { age_group: 'From five years up to twelve years, beginners welcome too' } }], ['Hindi area', { live: true, values: { area: 'इंदिरानगर, बेंगलुरु' } }]];
for (const [name, fake] of CASES) test(name, async ({ page }) => {
  await noShareSheet(page); await open(page, SUBJECTS[0], fake); await button(page, 'Menu').click(); await page.getByRole('button', { name: /Marketing kit/ }).click(); await page.getByRole('button', { name: /^Brochure/ }).click(); await expect(page.getByTestId('v6-brochure')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); const said = await sheet(page, 'brochure'), id = name.replace(/ /g, '-'); await page.screenshot({ path: `${OUT}/${id}.png` });
  say('CASE', name, 'screen:', said); await page.evaluate(() => { const w = window as any; w.__told = []; new MutationObserver(() => document.querySelectorAll('[role=alert],[role=status]').forEach(e => { const t = e.textContent?.trim(); if (t && !w.__told.includes(t)) w.__told.push(t); })).observe(document, { subtree: true, childList: true, characterData: true }); }); const file = await share(page, `${OUT}/${id}.pdf`); await page.waitForTimeout(300); if (!file) { await page.screenshot({ path: `${OUT}/${id}-refused.png` }); say('  no file; told:', await page.evaluate(() => (window as any).__told)); return; } say('  file:', flat(pdfText(file))); pdfPictures(file, `${OUT}/${id}`);
});
test('boxes and words on every screen', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true, values: { about: 'OLDWORDS best coach in town.', activity: 'OLDWORDS art' } });
  for (const s of ['page', 'kit', 'brochure', 'creative', 'share'] as const) { await go(page, s); const box = page.getByTestId(`v6-${s}`); if (s === 'page') await box.getByText('Correct what parents read', { exact: true }).click(); await page.waitForTimeout(300); say('BOX', s, await box.locator('input,textarea,[contenteditable=true]').evaluateAll(a => a.map(e => e.getAttribute('aria-label'))), 'old words:', (await box.innerText()).includes('OLDWORDS')); await page.goto(`https://${HOST}/`); await expect(page.getByTestId('v6-today')).toBeVisible(); }
});
for (const size of ['S', 'M', 'L'] as const) test(`look rules ${size}`, async ({ page }) => { for (const who of [SUBJECTS[0], SUBJECTS[3]]) { const p = await page.context().newPage(); await open(p, who, { live: true, size }); await go(p, 'brochure'); await looks(p, '[data-testid=v6-brochure]', { subject: who.id, shot: n => `${OUT}/size-${who.id}-${size}-${n}.png` }); await touch(p, '[data-testid=v6-brochure]'); await p.close(); } });
