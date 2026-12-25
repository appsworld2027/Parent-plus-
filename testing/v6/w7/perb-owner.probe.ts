// W7 lane PERB, part 1: the academy owner sets up, invites and gives roles. State for the next parts is kept in the scratchpad.
import { test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { b, dump, onboard, watch } from './real';
export const DIR = '/tmp/claude-0/s/088294314898/scratchpad/perb/';
test('owner sets up and invites', async ({ page, context }) => {
  mkdirSync(DIR, { recursive: true }); await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const log = watch(page), id = Date.now().toString(36), email = `perb-own${id}@example.test`;
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(new Date())), t = `${h % 12 || 12}${h >= 12 ? 'pm' : 'am'}`;
  await onboard(page, { email, name: 'Meera Rao', gender: 'Female', week: `Mon Tue Wed Thu Fri Sat Sun ${t} Beginners, Tue Thu 8pm Advanced` });
  writeFileSync(DIR + 'state.json', JSON.stringify({ id, owner: email }));
  await dump(page, 'perb-own-today');
  await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Aarav\nMira S\nKabir'); await dump(page, 'perb-own-add'); 
  const beg = page.getByRole('radio', { name: /Beginners/ }).or(b(page, /Beginners/)); if (await beg.count()) await beg.first().click();
  await b(page, 'Add these students').click(); await page.waitForTimeout(1500); await dump(page, 'perb-own-added');
  await b(page, /Today$/).last().click(); await page.waitForTimeout(500);
  await b(page, /menu/i).first().click(); await dump(page, 'perb-own-menu');
  await b(page, /Academy/).click(); await dump(page, 'perb-own-academy', 1200);
  await b(page, 'Invite a coach').click(); await page.getByTestId('v6-invite-link').waitFor(); await dump(page, 'perb-own-invited');
  const link = await page.getByTestId('v6-invite-link').innerText(); 
  writeFileSync(DIR + 'state.json', JSON.stringify({ id, owner: email, link: /https?:\/\/\S+/.exec(link)?.[0] }));
  await b(page, /Meera Rao/).click(); await dump(page, 'perb-own-staff', 1500);
  console.log('E:', log.join(' || '));
});
