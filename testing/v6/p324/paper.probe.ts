// P324: 13804 the brochure's file for names in several scripts, and 13854 what a visitor reads when the page does not load, on fixtures (18090). The files are read by readers.py.
import { test } from '@playwright/test';
import { SUBJECTS, go, open } from '../w7/ruc-fixture';
import { button } from '../w6-support';
import { guestAnswers, openGuest, setAnswer } from '../parent-support';
import { words, say, see, OUT } from './kit';
const CASES: Record<string, [Record<string, unknown>, object]> = {
  hindi: [{ coach: 'मीरा', area: 'इंदिरानगर, बेंगलुरु' }, { classes: [['चित्रकला', ['Mon', 'Thu'], '16:00'], ['शनिवार की कक्षा', ['Sat'], '10:00']], values: { price_note: '₹1500 प्रति माह' } }],
  tamil: [{ coach: 'கவிதா' }, { classes: [['ஓவியம்', ['Sat'], '10:00']] }], accents: [{ coach: 'Łucja' }, { classes: [['Beginners', ['Tue'], '16:00']] }], plain: [{}, { classes: [['Beginners', ['Tue'], '16:00']] }] };
for (const [k, [who, fake]] of Object.entries(CASES)) test(`13804 ${k}`, async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }); await open(page, { ...SUBJECTS[0], ...who } as never, { live: true, ...fake } as never); await go(page, 'brochure'); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/shots/13804--${k}-screen.png` });
  const file = page.waitForEvent('download', { timeout: 12000 }).catch(() => null); await button(page, 'Share').click(); const f = await file; if (f) await f.saveAs(`${OUT}/${k}.pdf`); say(`13804 ${k}`, f ? f.suggestedFilename() : 'NO FILE'); });
test('13854 page offline and back', async ({ page }) => { await openGuest(page, { ...guestAnswers(SUBJECTS[0] as never) }); await page.waitForTimeout(1200); say('13854 control', (await words(page)).slice(0, 160)); await setAnswer(page, 'submit_page_enquiry', 'offline'); await button(page, /Enquire now/).first().click(); await page.waitForTimeout(600); await page.getByLabel('Your name').fill('Farida'); await page.getByLabel(/age/i).first().fill('7'); await page.getByLabel(/Phone/i).first().fill('9800012345'); await page.getByRole('checkbox').first().click(); await page.context().setOffline(true); await button(page, /Send to the coach/).click(); await see(page, '13854--phone-offline'); });
