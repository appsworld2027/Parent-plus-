// W7 lane PERB, fixture build: two academies on one account, coming back after 8 and 40 days, what Settings and Academy offer, admin.
import { test } from '@playwright/test';
import { at, button, openMenu, openToday, SUBJECTS } from '../w6-support';
import { dump } from './real';
const spaces = [{ id: 'aaaaaaaa-0000-4000-8000-000000000001', name: 'Ananya’s Own Studio', timezone: 'Asia/Kolkata', currency: 'INR', role: 'owner', is_own: true }, { id: 'bbbbbbbb-0000-4000-8000-000000000002', name: 'Sunrise Arts Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: 'coach', is_own: false }];
test('two academies', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { rpcs: { my_spaces: spaces } }); await dump(page, 'perb-fx-two-today');
  await openMenu(page); await dump(page, 'perb-fx-two-menu'); await button(page, /Academy/).click(); await dump(page, 'perb-fx-two-academy');
  await button(page, 'Back').click(); await button(page, /Settings/).click(); await dump(page, 'perb-fx-settings');
  for (const p of [/Notifications/, /Support/, /Privacy/]) { await button(page, p).first().click(); const o = await dump(page, `perb-fx-settings-${p.source.toLowerCase()}`, 900); console.log('TYPE/SWITCH?', /coach type|kind of coach|your spaces|be found|discover/i.test(o.words)); await button(page, 'Back').click(); }
  await button(page, /Today$/).last().click(); await button(page, /Personalize/).first().click(); await dump(page, 'perb-fx-personalise');
});
for (const [n, day] of [[8, '2026-12-13'], [40, '2026-11-11']] as const) test(`away ${n}`, async ({ page }) => {
  await openToday(page, SUBJECTS[1], { tables: { coach_persona: [{ prefs: { lastSeenAt: at(day, '09:00') } }] } }); await dump(page, `perb-fx-away${n}`);
  if (n === 40) for (const [i, w] of [/Pick up with/, /My schedule changed/, /Not yet. Remind/].entries()) { await button(page, w).click(); await dump(page, `perb-fx-away40-${i}`); await button(page, 'Back').first().click(); await dump(page, `perb-fx-away40-${i}-back`, 500); }
});
