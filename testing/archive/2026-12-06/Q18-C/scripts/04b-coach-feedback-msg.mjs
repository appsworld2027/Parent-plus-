// Q21: coach writes reviewed feedback for Mira and Kabir (separately), shares to Parent, and sends a message to each family.
import { open, snap, BASE, save } from './lib.mjs';
import { dump, BATCH, login } from './common.mjs';
export const NOTE = { 'Mira Test': 'Q21 fictional note: Mira Test shaped a clay bowl on her own today.', 'Kabir Test': 'Q21 fictional note: Kabir Test practised rolling coils at home pace.' };
const { browser, page, diag } = await open();
const notes = [];
try {
  await login(page, BASE, 'coach');
  for (const child of (process.argv[2] ? process.argv[2].split(',') : ['Mira Test', 'Kabir Test'])) {
    await page.getByRole('tab', { name: /Post/ }).click();
    await page.waitForTimeout(1500);
    if (await page.getByRole('button', { name: 'Start a new update', exact: true }).count()) await page.getByRole('button', { name: 'Start a new update', exact: true }).first().click();
    await page.getByLabel('Feedback batch', { exact: true }).selectOption({ label: BATCH });
    await page.getByRole('button', { name: /^One child/ }).first().click().catch(() => notes.push('one-child chip not a button'));
    await page.waitForTimeout(800);
    const chip = page.getByText(child, { exact: true }).first();
    const selected = await page.getByText(child + ' · selected', { exact: true }).count();
    if (!selected) await chip.click();
    const other = child === 'Mira Test' ? 'Kabir Test' : 'Mira Test';
    if (await page.getByText(other + ' · selected', { exact: true }).count()) await page.getByText(other + ' · selected', { exact: true }).click();
    await page.getByLabel('Observation text', { exact: true }).fill(NOTE[child]);
    await snap(page, 'p-reactions-coach', `01-feedback-${child.split(' ')[0]}`);
    await page.getByRole('button', { name: 'Save feedback', exact: true }).click();
    await page.getByRole('button', { name: 'Review and share to Parent', exact: true }).first().waitFor({ timeout: 30000 });
    await page.getByRole('button', { name: 'Review and share to Parent', exact: true }).first().click();
    await page.getByRole('checkbox', { name: 'I reviewed the feedback, recipients and media for parents', exact: true }).click();
    await page.getByRole('button', { name: 'Share approved feedback to Parent', exact: true }).click();
    await page.waitForTimeout(5000);
    notes.push(child + ' share: ' + (await page.getByRole('status').allInnerTexts()).join(' / ').slice(0, 200));
    await snap(page, 'p-reactions-coach', `02-shared-${child.split(' ')[0]}`);
  }
  for (const child of ['Mira Test', 'Kabir Test']) {
    await page.getByRole('tab', { name: /Students/ }).click();
    await page.getByRole('button', { name: 'View profile for ' + child, exact: true }).click();
    const box = page.getByLabel('Message', { exact: true });
    await box.waitFor({ timeout: 30000 });
    await box.fill(`Q21 fictional coach message for ${child}'s family.`);
    await page.getByRole('button', { name: 'Send message', exact: true }).click();
    await page.getByText(`Q21 fictional coach message for ${child}'s family.`).first().waitFor({ timeout: 30000 });
    await box.scrollIntoViewIfNeeded(); await snap(page, 'p-messages-coach', `01-sent-${child.split(' ')[0]}`);
    notes.push('message sent for ' + child);
    await page.getByRole('button', { name: 'Back to students', exact: true }).click().catch(() => {});
  }
} catch (e) { notes.push('ERR ' + String(e).slice(0, 300)); await dump(page, 'fail'); await snap(page, 'Q21-COACH', '97-fail'); }
console.log(notes);
save('diag-04b-coach.json', { notes, diag });
await browser.close();
