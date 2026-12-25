// Lane TYP, part 2 continued: the setup screens and sheets the first walk did not keep, and the invited steps, for coaches of Hindi in Jaipur.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import jsQR from 'jsqr';
// @ts-ignore -- pngjs ships no types; used only to read a picture in this test
import { PNG } from 'pngjs';
import { PASS, b, onboard, signIn, sql } from './real';
import { DIR, home, kept, read, type Seen } from './typ-kit';
test('course for staff', async ({ browser }) => {
  for (const k of ['p9', 'p2', 'p10']) { const c = await (await browser.newContext({ viewport: { width: 390, height: 812 } })).newPage(); await signIn(c, kept()[k]); await c.getByTestId('v6-today').waitFor({ timeout: 15000 }); await c.waitForTimeout(1500); console.log(k, (await read(c)).words.slice(200, 520)); await c.screenshot({ path: `${DIR}shots/again-${k}-today.png` });
    const card = c.getByText('Pick a course for these classes'); if (await card.count()) { await card.click(); await c.waitForTimeout(1500); console.log(k, 'after the tap:', (await read(c)).words.slice(-260), 'use button:', await b(c, /Use this course/).count()); await c.screenshot({ path: `${DIR}shots/again-${k}-roadmap.png` }); } }
});
test('the rest', async ({ browser }) => {
  test.setTimeout(400_000); const OUT = JSON.parse(readFileSync(`${DIR}hindi.json`, 'utf8')) as Record<string, Seen | string>, id = Date.now().toString(36), page = async () => (await browser.newContext({ viewport: { width: 390, height: 812 } })).newPage();
  const note = async (p: Page, n: string, w = 800) => { await p.waitForTimeout(w); OUT[n] = await read(p); await p.screenshot({ path: `${DIR}shots/h-${n}.png` }); writeFileSync(`${DIR}hindi.json`, JSON.stringify(OUT, null, 1)); console.log(n, (OUT[n] as Seen).words.slice(0, 420), (OUT[n] as Seen).fields.join(' ; ').slice(0, 160)); };
  const step = async (p: Page, n: string, f: () => Promise<unknown>) => { try { await f(); await note(p, n); } catch (e) { console.log('!!', n, String(e).split('\n')[0]); } };
  const a = await page(); await onboard(a, { email: `typ-setup-${id}@example.test`, name: 'Gauri Mathur', gender: 'Female', subjects: [], week: 'Sat 8.15am Kavita' }, async n => {
    if (n === 'profile') { await b(a, '+ Other').click(); await a.getByRole('checkbox', { name: 'Hindi', exact: true }).first().click(); }
    if (n === 'academy') await note(a, 'b_academy'); if (n === 'week') { await b(a, 'Confirm my week').click(); await note(a, 'build', 2500); }
    if (n === 'snapshot') { await b(a, 'Programme').or(a.getByRole('tab', { name: 'Programme' })).first().click(); await note(a, 'snapshot-programme-2', 300); const s = PNG.sync.read(await a.screenshot({ path: `${DIR}shots/h-snapshot-code.png` })); console.log('CODE on the snapshot reads:', jsQR(new Uint8ClampedArray(s.data), s.width, s.height)?.data ?? 'nothing'); const box = a.getByLabel('QR code', { exact: true }).first(); const c = PNG.sync.read(await box.screenshot({ path: `${DIR}shots/h-code.png`, scale: 'css' })); console.log('CODE alone:', jsQR(new Uint8ClampedArray(c.data), c.width, c.height)?.data ?? 'nothing'); }
  }).catch(e => console.log('onboard', String(e).slice(0, 160)));
  const p = await page(); await signIn(p, kept().hindi); await p.getByTestId('v6-today').waitFor({ timeout: 15000 });
  await step(p, 'feedback-voice', async () => { await b(p, /Feedback$/).last().click(); await p.getByRole('tab', { name: /Voice/ }).or(b(p, /Voice/)).first().click(); }); await step(p, 'feedback-type', () => p.getByRole('tab', { name: /Type/ }).or(b(p, /Type/)).first().click());
  await step(p, 'library-Colours', async () => { await home(p); await b(p, /^Personalize/).first().click(); await b(p, /Browse the full library/).click(); await p.getByRole('tab', { name: 'Colours' }).or(b(p, 'Colours')).first().click(); });
  await step(p, 'inbox-reply', async () => { await home(p); await b(p, /^Menu$/).click(); await b(p, /Enquiries/).first().click(); await p.getByText('Reply', { exact: true }).first().click(); }); await step(p, 'inbox-invite', async () => { await home(p); await b(p, /^Menu$/).click(); await b(p, /Enquiries/).first().click(); await p.getByText('Invite to connect', { exact: true }).first().click(); });
  await step(p, 'attendance', async () => { await home(p); await b(p, /Classes$/).last().click(); await b(p, /^Sun/).first().click(); await b(p, /^Open /).first().click(); await p.getByText(/ATTENDANCE/i).first().click(); });
  await home(p); await b(p, /^Menu$/).click(); await b(p, /Academy/).click(); await b(p, 'Invite a coach').click(); await p.getByTestId('v6-invite-link').waitFor(); const link = /https?:\/\/\S+/.exec(await p.getByTestId('v6-invite-link').innerText())![0].replace(/^https?:\/\/[^/]+/, 'http://127.0.0.1:18092');
  const c = await page(), mail = `typ-inv-${id}@example.test`; await c.goto(link); await note(c, 'invited-welcome', 1500); if (await b(c, /Open my invitation|Get started/).count()) await b(c, /Open my invitation|Get started/).first().click(); if (!await c.getByLabel('Confirm password', { exact: true }).count()) await b(c, 'Create account').first().click();
  await c.getByLabel('Email', { exact: true }).fill(mail); await c.getByLabel('Password', { exact: true }).fill(PASS); await c.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(c, 'Create account').click(); await b(c, /Accept/).waitFor(); await note(c, 'a_invite');
  await step(c, 'a_role', () => b(c, /Accept/).click()); await step(c, 'a_profile', () => b(c, 'Looks right').click()); await step(c, 'a_assigned', async () => { await c.getByLabel('Name', { exact: true }).fill('Lata Joshi'); await b(c, '+ Other').click(); await c.getByRole('checkbox', { name: 'Hindi', exact: true }).first().click(); await b(c, 'Continue').click(); }); void sql;
});
