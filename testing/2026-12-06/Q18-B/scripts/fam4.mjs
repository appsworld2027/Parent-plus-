import { BASE, launch, shot, text, log, signin, save, btn, stepper } from './lib.mjs';
const { browser, page } = await launch();
await signin(page, 'qa-q20-r1-coach@example.test');
const R = {}; const step = stepper(page, R);
const menu = async n => { await page.getByRole('tab', { name: /Today/ }).click(); await page.waitForTimeout(700); await page.getByRole('button', { name: 'Open support and diagnostics' }).click(); await page.waitForTimeout(900); await page.getByText(n, { exact: true }).first().click(); await page.waitForTimeout(4500); };
await menu('Families');
await page.getByText('Ria Test').first().click(); await page.waitForTimeout(3000);
await step('approve unticked', () => btn(page, 'Approve').click({ timeout: 4000 }), 'coach-w1-families-SC-002--approve-unticked');
await step('approve', async () => { await page.getByText('I verified this guardian and child match').click(); await btn(page, 'Approve').dblclick(); await page.waitForTimeout(4000); }, 'coach-w1-families-SC-002--after');
await step('back list', async () => { await btn(page, '‹ All families').click(); await page.waitForTimeout(3000); }, 'coach-w1-families-SC-002--list-after');
// Kiara invite then list
await step('kiara open', async () => { await page.getByText('Kiara Test').first().click(); await page.waitForTimeout(2500); });
await step('kiara invite', async () => { await page.getByLabel('Invitation guardian email').fill('qa-q20-r1-parent2@example.test'); await page.getByText('I checked this guardian email', { exact: false }).click(); await btn(page, 'Create Parent invitation').click(); await page.waitForTimeout(4000); }, 'coach-w1-families-Q20--kiara-invited-detail');
await step('back list 2', async () => { await btn(page, '‹ All families').click(); await page.waitForTimeout(3500); }, 'coach-w1-families-Q20--list-after-invite');
save('fam4.json', { R, log });
for (const [k, v] of Object.entries(R)) console.log('>> ' + k + ': ' + (v.err || '') + (v.text || '').replace(/^.*?☰ \| /, '').slice(0, 1100));
await browser.close();
