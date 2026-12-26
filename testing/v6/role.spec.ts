// V6-SCR-12 Your role, and V6-SCR-13 the invited coach's profile (the same body as V6-SCR-03).
import { expect, test } from '@playwright/test';
import { differences, measure } from './compare';
import { PHONE_OWN, SUBJECTS, button, invited, shown, v6Screen } from './invitedBackend';

for (const [proto, subject] of SUBJECTS) test(`Your role matches V6 (${subject})`, async ({ page, browser }, info) => {
  await invited(page, { saved: [], subject, step: 'role' }); await shown(page, 'v6-role');
  const v6 = await v6Screen(browser, 'a_role', proto);
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-role]'), PHONE_OWN)).toEqual([]);
});
test('asking the owner to change the role sends one request and stays; Looks right saves the place', async ({ page }) => {
  const fake = await invited(page, { saved: [], step: 'role' }); await shown(page, 'v6-role');
  await button(page, 'Ask the owner to change it').click();
  await expect(page.getByTestId('v6-role').getByText('Request sent to the owner', { exact: true })).toBeVisible(); expect(fake.asked).toBe(1);
  await button(page, 'Looks right').click(); await shown(page, 'v6-profile'); expect(fake.saved).toEqual(['profile']);
});
for (const [proto, subject] of SUBJECTS) test(`Your profile (invited) matches V6 (${subject})`, async ({ page, browser }, info) => {
  await invited(page, { saved: [], subject, step: 'profile', suggested: 'Ananya' }); await shown(page, 'v6-profile');
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ananya');
  await expect(page.getByRole('checkbox', { name: { drawing: 'Drawing & Art', phonetics: 'Phonetics & Reading', gymnastics: 'Gymnastics', football: 'Football' }[subject], exact: true })).toBeChecked(); /* the academy's own subject is chosen, as in V6 (QA-DEF-14001) */ await page.mouse.move(0, 0);
  const v6 = await v6Screen(browser, 'a_profile', proto);
  await v6.evaluate(() => { const name = document.querySelector<HTMLInputElement>('#p1 input')!; name.value = 'Ananya'; name.setAttribute('aria-label', 'Name'); document.querySelectorAll<HTMLInputElement>('#p1 input')[1].placeholder = 'e.g. Coach Ananya, Ananya Ma’am'; });
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-profile]'), PHONE_OWN)).toEqual([]);
});
test('the phone’s text twice as big, 320 wide: "Ask the owner to change it" stays on the page (QA-DEF-15005)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 }); await invited(page, { saved: [], step: 'role' }); await shown(page, 'v6-role');
  await page.evaluate(() => { for (const e of document.querySelectorAll<HTMLElement>('body *')) if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())) { const s = getComputedStyle(e), f = parseFloat(s.fontSize), l = parseFloat(s.lineHeight); e.dataset.twice = `${f * 2}px|${l * 2}px`; } for (const e of document.querySelectorAll<HTMLElement>('[data-twice]')) { const [f, l] = e.dataset.twice!.split('|'); e.style.setProperty('font-size', f, 'important'); e.style.setProperty('line-height', l, 'important'); } });
  const ask = button(page, 'Ask the owner to change it'), edges = await ask.evaluate(e => { const text = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), right: number[] = []; for (let n = text.nextNode(); n; n = text.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); right.push(...[...r.getClientRects()].map(q => q.right)); } /* the words alone: the touch area is wider on purpose */ return { words: Math.max(...right), chip: e.getBoundingClientRect().right }; });
  expect(edges.chip).toBeLessThanOrEqual(306); expect(edges.words).toBeLessThanOrEqual(edges.chip);
});
