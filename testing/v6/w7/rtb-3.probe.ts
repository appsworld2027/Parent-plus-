// Lane RTB: role request reaches the owner's bell; the owner's staff page; a parent is connected; the invited coach's doors.
import { test } from '@playwright/test';
import { b, PASS, signIn } from './real';
import { buttons, keep, menu, phone, S, st, steps, tab } from './rtb';
test('owner hears', async ({ browser }) => {
  test.setTimeout(200_000); const v = st(), p = await phone(browser, { permissions: ['clipboard-read', 'clipboard-write'] }), s = steps(p, 'hear'), parent = `rtb-par${v.id}@example.test`;
  await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await s('today', undefined, 2000); await s('notif', () => b(p, /^Notifications/).first().click(), 1500);
  await s('opened', () => b(p, /asks|role/).first().click(), 1800); await b(p, /^Done with/).first().scrollIntoViewIfNeeded().catch(() => {}); await s('line', undefined, 300);
  await s('done', () => b(p, /^Done with/).first().click(), 1200); await s('back', () => b(p, 'Back').first().click(), 1200);
  await tab(p, 'Students'); await p.getByText('Mira S').first().click(); await s('student');
  await s('connect', () => b(p, /Connect Mira S/).click()); await p.getByLabel('Parent’s email', { exact: true }).fill(parent); await p.getByRole('checkbox', { name: /I checked this email/ }).click(); await s('made', () => b(p, 'Make the invitation').click(), 1200); await s('copied', () => b(p, 'Copy the invitation').click(), 700);
  keep({ parent, parentInvite: (await p.evaluate(() => navigator.clipboard.readText())).match(/https?:\S+/)![0] });
  const px = await phone(browser), t = steps(px, 'par'); await px.goto(v.parentInvite ?? st().parentInvite); await b(px, 'Create an account').click();
  await px.getByLabel('Email address').first().fill(parent); await px.locator('input[type=password]').nth(0).fill(PASS); await px.locator('input[type=password]').nth(1).fill(PASS); await px.getByRole('button', { name: /Create/ }).last().click();
  await px.getByLabel('Your parent name').fill('Farah Test'); await px.getByLabel('Family name').fill('Test family'); await b(px, 'Create my family space').click(); await b(px, 'Add a different child').click();
  await px.getByLabel(/child.*name|name/i).last().fill('Mira'); await b(px, 'Save child and continue').click(); await b(px, 'Review coach invitation').click({ timeout: 8000 }); await px.getByRole('checkbox', { name: 'This is the right coach and child' }).click(); await t('asked', () => b(px, /Request|Send|Ask|Connect/).last().click(), 1500);
  await p.reload(); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500); await b(p, /^Notifications/).first().click(); await s('connect-asked', undefined, 1500); await b(p, /asks to connect to Mira/).click(); await b(p, /Connect Mira S/).click(); await p.getByRole('checkbox', { name: /I checked that this is/ }).click(); await s('connected', () => b(p, 'Yes, connect them').click(), 1500);
});
test('coach doors', async ({ browser }) => {
  test.setTimeout(200_000); const v = st(), p = await phone(browser), s = steps(p, 'door'); await signIn(p, v.nehaMail); await p.getByTestId('v6-today').waitFor(); await s('today', undefined, 2000); console.log(await buttons(p));
  const home = async () => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1200); };
  await s('growth', () => b(p, /^Growth|Expand your/).first().click()); console.log(await buttons(p)); await home();
  await s('week', () => b(p, /Your week|^Schedule/).first().click()); await home();
  await tab(p, 'Classes'); await p.waitForTimeout(800); await s('actions', () => b(p, /^Beginners|M, Beginners/).first().click()); console.log(await buttons(p)); if (await p.keyboard) await p.keyboard.press('Escape');
  await s('open', async () => { await p.waitForTimeout(400); await b(p, /^Open Beginners/).first().click(); }); console.log(await buttons(p)); await home();
  await tab(p, 'Classes'); await s('emptyday', () => b(p, /^Fri 25/).click()); await home();
  await tab(p, 'Students'); await s('students'); console.log(await buttons(p)); await home();
  await s('profile', () => b(p, 'View Your Profile').click(), 1500);
  await s('academy', async () => { await home(); await menu(p, /Academy/); }, 1500); await b(p, 'Back').first().click(); await s('settings', () => b(p, /Settings/).last().click()); void S;
});
