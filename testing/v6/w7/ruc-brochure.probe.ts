// Lane RUC: the brochure's file on the fixtures (13800 to 13804). EXPECTED (written first): the file has the screen's title and "with Coach <name>", the page's fee or "ask the coach", every class time,
// Hindi letters where the coach wrote Hindi, no heading over nothing; a file is made each time or the coach reads why not. Fixtures only: BASE=http://127.0.0.1:18090
import { writeFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { SUBJECTS, button, go, open, type Fake } from './ruc-fixture';
const D = '/tmp/claude-0/s/088294314898/scratchpad/ruc/files/', T = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], hi = ['चित्रकला', 'रंग और रेखा', 'शनिवार की कक्षा'];
const many = Array.from({ length: 15 }, (_, i) => [`Group ${String.fromCharCode(65 + i)}`, [T[i % 7], T[(i + 2) % 7]].sort((a, b) => T.indexOf(a) - T.indexOf(b)), `${String(7 + (i % 13)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`] as [string, string[], string]);
const long = 'Community hall behind the old water tank, 14th Main Road, HSR Layout Sector 3, Bengaluru South, near the park gate and the big banyan tree';
const CASES: Record<string, [Record<string, unknown>, Fake]> = {
  none: [{}, { noClasses: true }], one: [{}, { classes: [['Beginners', ['Tue'], '16:00']] }], many: [{}, { classes: many, values: { price_note: 'Rs 1500 a month' } }],
  hindi: [{ coach: 'मीरा', area: 'इंदिरानगर, बेंगलुरु' }, { classes: hi.map((n, i) => [n, [T[i], T[i + 3]], `${16 + i}:00`]), values: { price_note: '₹1500 प्रति माह' } }],
  hindione: [{ coach: 'राजलक्ष्मी' }, { classes: [['Beginners चित्रकला', ['Sat'], '10:00']] }], long: [{ area: long }, { classes: [['Beginners', ['Mon', 'Fri'], '16:00']], values: { price_note: 'Rs 1200 a month, or Rs 3300 for three months; brothers and sisters pay half' } }],
  longok: [{ area: 'Community hall by the lake and the banyan tree, Jayanagar South, Bengaluru Urban' }, { classes: [['Beginners', ['Mon', 'Fri'], '16:00']], values: { price_note: 'Rs 1200 a month, or Rs 3300 for three months paid together; brothers and sisters who join pay half of the monthly fee' } }],
  hindilong: [{ area: 'सामुदायिक भवन, झील और बरगद के पेड़ के पास, जयनगर दक्षिण, बेंगलुरु नगर' }, { classes: [['Beginners', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], '16:00']], values: { price_note: '₹1200 प्रति माह, या तीन महीने के लिए एक साथ ₹3300; भाई और बहन के लिए आधी फीस' } }],
  bare: [{}, { noDetails: true, noClasses: true }], old: [{}, { values: { activity: 'Superstar art with prizes', about: 'My own old words' } }] };
for (const [k, [who, fake]] of Object.entries(CASES)) test(`brochure ${k}`, async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }); await open(page, { ...SUBJECTS[0], ...who } as never, { live: true, ...fake }); await go(page, 'brochure'); await page.waitForTimeout(600);
  await page.screenshot({ path: `${D}${k}-screen.png` }); const screen = (await page.getByTestId('v6-brochure').innerText()).replace(/\s*\n\s*/g, ' | ');
  const file = page.waitForEvent('download', { timeout: 9000 }).catch(() => null), t = Date.now(); await button(page, 'Share').click(); await page.waitForTimeout(1200); const early = (await page.getByTestId('v6-toast').allInnerTexts()).join('/'); const f = await file; if (f) await f.saveAs(`${D}${k}.pdf`); await page.waitForTimeout(500);
  writeFileSync(`${D}${k}.txt`, screen); console.log('>>', k, f ? `${f.suggestedFilename()} ${Date.now() - t} ms` : 'NO FILE', '|', screen.slice(0, 700), '| toast', early, '/', (await page.getByTestId('v6-toast').allInnerTexts()).join('/')); if (!f) await page.screenshot({ path: `${D}${k}-nofile.png` }); });
