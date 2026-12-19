import { open, BASE, shot, texts, controls, log } from './lib.mjs';
const { browser, page, diag } = await open({ width: 1280, height: 800 });
const w = []; page.on('request', r => { if (/rest\/v1\/rpc/.test(r.url()) && r.method() === 'POST') w.push(r.url().replace(/^.*rpc\//, '')); });
await page.goto(BASE);
await page.getByRole('textbox', { name: 'Email address' }).fill('qa-coach-q14b-b@example.test');
await page.getByLabel('Password', { exact: true }).fill('quiet river lamp table');
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.getByLabel('Your name').waitFor({ timeout: 20000 });
await shot(page, 'core-academy-onboarding-X-001', '01-setup-1280');
await page.getByLabel('Your name').fill('Meera Q14'); await page.getByLabel('Academy name').fill('B'.repeat(101));
await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.waitForTimeout(2500);
console.log('101 ->', w, (await texts(page)).split('\n').filter(l => /100|characters|Enter|could not|created|saved/i.test(l)).slice(0, 4), 'len kept', (await page.getByLabel('Academy name').inputValue().catch(() => '')).length);
await shot(page, 'core-academy-onboarding-X-007', '01-academy-name-101');
if (await page.getByLabel('Academy name').count()) {
  await page.getByLabel('Academy name').fill('  QA-q14b-Studio नृत्य  ');
  w.length = 0; await page.getByRole('button', { name: 'Create my workspace' }).click(); await page.waitForTimeout(7000);
  console.log('valid ->', w);
}
await shot(page, 'core-academy-onboarding-X-008', '01-unicode-trimmed-today-1280');
const t = await texts(page); console.log(t.slice(0, 300));
console.log(JSON.stringify(diag.console.filter(c => !c.includes('lock'))));
await browser.close();
