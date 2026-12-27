// W7 round 8, lane RTI: with the keyboard on the real services: attendance by child, cancel a class, sheets, Back, errors, offline; then titles, addresses and history up to and after sign-out.
import { writeFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, signIn, sql, watch } from './real';
import { at, flat, go, heard, listen, say, tabTo, type, OUT } from './rti-kit';
const email = process.env.RTI!;
const mk = (page: any, file: string) => { let last = 0, n = 0; return async (name: string, f: () => Promise<any>) => { let bad = ''; try { await f(); } catch (e) { bad = String(e).slice(0, 500); } await page.waitForTimeout(700); const all = await heard(page), fresh = all.slice(last); last = all.length; await page.screenshot({ path: `${OUT}${file}${String(++n).padStart(2, '0')}-${name.replace(/\W+/g, '-')}.png` }); const sheets = await page.getByRole('dialog').evaluateAll((l: Element[]) => l.map(e => e.getAttribute('aria-label')));
  say(file, { step: name, bad: bad || undefined, focus: flat(await at(page)), title: await page.title(), url: page.url().split('18092')[1], said: fresh.filter(x => x[1] !== 'address' && !(x[1] === 'focus' && !/^main|dialog/.test(x[2]))).map(x => `${x[1]} ${x[2]}`), sheets }, 800); }; };
test('attendance, cancel, sheets', async ({ page }) => {
  test.setTimeout(200_000); await listen(page); const log = watch(page); await signIn(page, email); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1500); const step = mk(page, 'more');
  await step('today', async () => {}); await step('classes', () => go(page, /^📅/)); await step('class', () => go(page, /^Open Beginners/)); await step('attendance', () => go(page, /^Attendance/));
  writeFileSync(`${OUT}aria-attendance.txt`, await page.getByTestId('v6-attendance').ariaSnapshot());
  await step('mark all', async () => { for (let i = 0; i < 3; i++) { await tabTo(page, 'Present'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); } });
  await step('done', () => go(page, 'Done', { wait: 2500 })); await step('back to classes', () => go(page, 'Back'));
  await step('other day', () => go(page, /^(Sat|Sun|Tue) .*1 class/)); await step('pick class', () => go(page, /, Beginners,/)); writeFileSync(`${OUT}aria-classes.txt`, await page.getByTestId('v6-classes').ariaSnapshot());
  await step('open cancel', () => go(page, /Cancel the class/)); writeFileSync(`${OUT}aria-sheet.txt`, await page.getByRole('dialog').first().ariaSnapshot().catch(() => 'no dialog'));
  await step('in sheet', async () => { const w: string[] = []; for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); const a = await at(page); w.push(`${a.sheet ? '' : 'OUT '}${flat(a)}`); } say('more', { ring: w }); });
  await step('escape', async () => { await page.keyboard.press('Escape'); }); await step('open again', () => go(page, /Cancel the class/)); await step('browser back', async () => { await page.goBack(); });
  await step('reschedule', () => go(page, /Reschedule/)); await step('reschedule escape', async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(600); });
  await step('open third', () => go(page, /Cancel the class/)); await step('say why', async () => { const boxes = await page.getByRole('dialog').getByRole('textbox').count(); if (boxes) { for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); if (/input|textarea/.test((await at(page)).role)) break; } await page.keyboard.type('Rain'); } });
  await step('confirm cancel', async () => { for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); if (/cancel/i.test((await at(page)).name)) break; } await page.keyboard.press('Enter'); await page.waitForTimeout(2500); });
  await step('after cancel, 3 s on', async () => { await page.waitForTimeout(3000); const f = flat(await at(page)); await page.keyboard.press('Tab'); say('more', { focus3s: f, nextTab: flat(await at(page)) }); });
  say('more', { db: sql(`select count(*) from class_sessions s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}' and s.status='cancelled'`), att: sql(`select count(*) from attendance t join academies a on a.id=t.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}'`), log: log.slice(0, 6) });
});
test('child, menu, offline, sign out, history', async ({ page, context }) => {
  test.setTimeout(200_000); await listen(page); await signIn(page, email); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1500); const step = mk(page, 'hist');
  await step('students', () => go(page, /^👥/)); await step('child', () => go(page, /^A?Aarav/)); writeFileSync(`${OUT}aria-child.txt`, await page.getByTestId('v6-student').first().ariaSnapshot());
  await step('child question', () => go(page, /^Connect .*parent|Invite with consent|^Parent/)); await step('child escape', async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(500); });
  await step('child reload', async () => { await page.reload(); await page.waitForTimeout(2500); });
  await step('students 2', () => go(page, /^👥/)); await step('child 2', () => go(page, /^A?Aarav/)); await step('browser back', async () => { await page.goBack(); });
  await step('menu', () => go(page, 'Menu')); await step('fees', () => go(page, /Fees/)); await step('fees back', () => go(page, 'Back')); await step('academy', () => go(page, /Academy/)); await step('academy back', () => go(page, 'Back')); await step('settings', () => go(page, /Settings/)); await step('settings back', () => go(page, 'Back')); await step('menu escape', async () => { await page.keyboard.press('Escape'); });
  await step('offline', async () => { await context.setOffline(true); await page.waitForTimeout(800); }); await step('online', async () => { await context.setOffline(false); await page.waitForTimeout(800); });
  if (!await page.getByTestId('v6-menu').count()) await step('menu 2', () => go(page, 'Menu'));
  await step('sign out', () => go(page, /Sign out/)); await step('sign out yes', async () => { if (await page.getByRole('dialog').count()) await go(page, /Sign out|Yes/); await page.waitForTimeout(2500); });
  const cdp = await context.newCDPSession(page), nav = await cdp.send('Page.getNavigationHistory'); say('hist', { browserHistory: nav.entries.map((e: any) => [e.title, e.url]) }, 2500);
  const all = await heard(page); say('hist', { titles: [...new Set(all.filter(x => x[1] === 'title').map(x => x[2]))], addresses: [...new Set(all.filter(x => x[1] === 'address').map(x => x[2]))] }, 2500);
  await step('back after sign out', async () => { await page.goBack().catch(() => undefined); await page.waitForTimeout(1200); });
});
