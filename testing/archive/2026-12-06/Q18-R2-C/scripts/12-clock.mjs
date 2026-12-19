// Time-zone and clock boundaries: device time zone America/New_York, emulated device clock (Playwright clock) at
// 23:59 and 00:01 Asia/Kolkata, month end and year end. The server clock cannot be moved; only client-side "today" is tested.
import { open, save, snap, body, login } from './lib.mjs';
const cases = [['T1-2359-6Dec', '2026-12-06T23:59:00+05:30'], ['T2-0001-7Dec', '2026-12-07T00:01:00+05:30'], ['T3-2359-31Dec', '2026-12-31T23:59:00+05:30'], ['T4-0001-1Jan', '2027-01-01T00:01:00+05:30']];
const out = {};
const grab = async page => { const t = await body(page); return { header: (t.match(/Good (morning|afternoon|evening|night)[^\n]*\n([^\n]+)/) || [])[2], attDate: await page.getByLabel('Attendance class date', { exact: true }).inputValue().catch(() => 'n/a'), week: (t.match(/Mon\n\d+\nTue\n\d+\nWed\n\d+\nThu\n\d+\nFri\n\d+\nSat\n\d+\nSun\n\d+/) || [''])[0].replace(/\n/g, ' '), signals: (t.match(/(Today’s class|No class today)[^\n]*/g) || []).join(' | '), tzLine: (t.match(/[^\n]*Asia\/[^\n]*/) || [''])[0] }; };
for (const [k, iso] of cases) {
  const P = await open({ tz: 'America/New_York' }); const page = P.page;
  try {
    await page.clock.install({ time: new Date(iso) });
    await login(page, 'parentA'); await page.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await page.waitForTimeout(3000);
    out[k] = await grab(page); out[k].deviceNow = await page.evaluate(() => new Date().toString());
    for (const id of ['core-parent-workspace-X-019', 'parent-notification-badge-X-008', 'parent-quick-signals-X-015']) await snap(page, id, `${k}-ny-device`);
  } catch (e) { out[k] = { err: String(e).slice(0, 200) }; }
  await P.browser.close();
}
// Midnight roll-over with the app open: start 23:59:30 IST, run the clock 2 minutes
{
  const P = await open({ tz: 'Asia/Kolkata' }); const page = P.page;
  try {
    await page.clock.install({ time: new Date('2026-12-06T23:59:30+05:30') });
    await login(page, 'parentA'); await page.getByRole('tab', { name: 'Choose child Mira Test', exact: true }).click(); await page.waitForTimeout(2000);
    out.roll_before = await grab(page);
    for (const id of ['core-parent-workspace-X-020', 'parent-attendance-X-011', 'parent-notification-badge-X-009', 'parent-quick-signals-X-016']) await snap(page, id, '01-before-midnight');
    await page.clock.runFor(150000); await page.waitForTimeout(3000);
    out.roll_after_no_action = await grab(page);
    await page.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await page.waitForTimeout(1000); await page.getByRole('tab', { name: 'Parent Home', exact: true }).click(); await page.waitForTimeout(2500);
    out.roll_after_tab_switch = await grab(page);
    for (const id of ['core-parent-workspace-X-020', 'parent-attendance-X-011', 'parent-notification-badge-X-009', 'parent-quick-signals-X-016']) await snap(page, id, '02-after-midnight-app-open');
  } catch (e) { out.roll_err = String(e).slice(0, 200); }
  await P.browser.close();
}
save('clock.json', out); console.log(JSON.stringify(out, null, 1));
