// V6-SCR-21, route `classes`: compared with the locked prototype in all four subjects, and V6-R-20 to 24, V6-R-26, OD-6, OD-7, V6-FIX-12.
import { expect, test, type Page } from '@playwright/test';
import { reach } from './reach';
import { pickTime, timeBox } from './week-support';
import { DAY, SIZES, SUBJECTS, at, fits, open, press, same, sent, toClass, toClasses, v6At, week } from './classesFixture';

/** The day as this browser's own calendar words write it: with or without a comma. */
let comma = ',';
test.beforeEach(async ({ page }) => { comma = await page.evaluate(() => (new Date('2026-12-21T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).includes(',') ? ',' : '')); });
const stamp = (date: string) => `${new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}${comma} ${Number(date.slice(8))} Dec`;
const ARROW = /^Open /; // OD-6: V6 opens a class by the same tap; on one phone the arrow does
for (const [subject, key] of SUBJECTS) {
  test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
    await open(page, { subject }); await toClasses(page);
    await same(page, await v6At(browser, 'classes', key), 'classes', info, ARROW);
  });
  test(`matches V6 with a class chosen, ${subject}`, async ({ page, browser }, info) => {
    await open(page, { subject }); await toClasses(page); await press(page, /, Beginners,/);
    await same(page, await v6At(browser, 'classes', key, `selCls='Mon|4 PM|Beginners'`), 'classes', info, ARROW);
  });
}
test('matches V6 on a day with no class (V6-R-20)', async ({ page, browser }, info) => {
  await open(page); await toClasses(page); await press(page, /^Tue 22/);
  await same(page, await v6At(browser, 'classes', 'drawing', `selDay='Tue'`), 'classes', info);
  for (const never of ['Cancel the class', 'Reschedule', 'Send broadcast', 'make-up']) await expect(page.getByText(never)).toHaveCount(0);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'football', size }); await toClasses(page); await fits(page, 'classes', width);
  await press(page, /, Beginners,/); await fits(page, 'classes', width); await press(page, /^Tue 22/); await fits(page, 'classes', width);
});
test('V6-R-21: actions come with the tap, go with a second tap and with another day', async ({ page }) => {
  await open(page); await toClasses(page);
  const cancel = page.getByRole('button', { name: /^Cancel the class/ }), card = page.getByRole('button', { name: /, Beginners,/ });
  await expect(cancel).toHaveCount(0); await card.click(); await expect(cancel).toBeVisible(); await expect(card).toHaveAttribute('aria-pressed', 'true');
  await card.click(); await expect(cancel).toHaveCount(0);
  await card.click(); await press(page, /^Wed 23/); await expect(cancel).toHaveCount(0); await press(page, /^Mon 21/); await expect(cancel).toHaveCount(0);
});
test('V6-R-23: a class added on an empty day is listed on that day, with its actions', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /^Tue 22/); await press(page, '+ Add a class');
  await pickTime(page, '4 PM'); await page.getByLabel('Class name', { exact: true }).fill('Sketching'); await press(page, '+ Add this class');
  await expect(page.getByTestId('v6-classes')).toBeVisible(); await expect(page.getByRole('button', { name: /^Tue 22, 1 class/ })).toHaveAttribute('aria-pressed', 'true');
  await press(page, /, Sketching,/); for (const a of ['Provide feedback', 'Send broadcast message', 'Cancel the class', 'Reschedule to another day or time']) await expect(page.getByText(a, { exact: true })).toBeVisible();
  const dates = (await sent(page, 'save_class_session')).map(a => a.begins_at.slice(0, 10)); expect(dates.length).toBeGreaterThan(1); expect(dates.slice(0, 2)).toEqual(['2026-12-22', '2026-12-29']); // weekly
});
test('leaving the add form returns to that day with nothing saved', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /^Thu 24/); await press(page, '+ Add a class'); await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Thu 24, 0 classes/ })).toHaveAttribute('aria-pressed', 'true'); expect(await sent(page, 'save_class_session')).toEqual([]);
});
test('adding a class for an hour already gone today says from which date it starts', async ({ page }) => {
  await open(page, { now: at('2026-12-22', '18:00') }); await toClasses(page); await press(page, /^Tue 22/); await press(page, '+ Add a class'); await pickTime(page, '4 PM'); await press(page, '+ Add this class');
  await expect(page.getByText('Class added. Tue classes start on Tue, 29 Dec', { exact: true })).toBeVisible(); expect((await sent(page, 'save_class_session')).map(a => a.begins_at).sort()[0]).toBe(at('2026-12-29', '16:00'));
});
test('adding a class while its hour runs makes the one of today too (P377)', async ({ page }) => {
  await open(page, { now: at('2026-12-22', '16:20') }); await toClasses(page); await press(page, /^Tue 22/); await press(page, '+ Add a class'); await pickTime(page, '4 PM'); await press(page, '+ Add this class');
  await expect(page.getByTestId('v6-classes')).toBeVisible(); await expect(page.getByText(/Tue classes start on/)).toHaveCount(0); expect((await sent(page, 'save_class_session')).map(a => a.begins_at).sort()[0]).toBe(at('2026-12-22', '16:00'));
});
test('a class that is on the schedule already is not called added (QA-DEF-14602)', async ({ page }) => {
  const fill = async () => { await pickTime(page, '4 PM'); await page.getByLabel('Class name', { exact: true }).fill('Sketching'); };
  await open(page); await toClasses(page); await press(page, /^Tue 22/); await press(page, '+ Add a class'); await fill(); await press(page, '+ Add this class'); await expect(page.getByTestId('v6-classes')).toBeVisible();
  const before = (await sent(page, 'save_class_session')).length;
  // From an empty Thursday, for Tuesday at 4 again.
  await press(page, /^Thu 24/); await press(page, '+ Add a class'); for (const day of ['Thu', 'Tue']) await page.getByRole('button', { name: day, exact: true }).click(); await fill();
  // V6.4 says it before the coach presses, and the button does nothing (V6-R-50).
  await expect(page.getByText('This class is already in your week', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Already in your week', exact: true })).toBeDisabled(); expect(await sent(page, 'save_class_session')).toHaveLength(before);
});
test('cancel: that date only, and parents get the exact words only after the coach approves', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/);
  const yes = page.getByRole('button', { name: /^Cancel (and tell parents|the class)$/ }).last(); await expect(yes).toBeDisabled();
  await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Hall is closed');
  const words = `Class update: Beginners on ${stamp(DAY)} at 4 PM India time is cancelled. Reason: Hall is closed`;
  await expect(page.getByText(words, { exact: true })).toBeVisible(); expect(await sent(page, 'send_batch_announcement')).toEqual([]); expect(await sent(page, 'cancel_class')).toEqual([]);
  await press(page, 'Cancel and tell parents');
  await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible();
  expect(await sent(page, 'cancel_class')).toEqual([{ target_session: 'mon1', reason: 'Hall is closed' }]);
  expect((await sent(page, 'send_batch_announcement')).map(a => [a.target_batch, a.message])).toEqual([['b1', words]]); expect(await sent(page, 'mark_class_notice_sent')).toEqual([{ target_session: 'mon1' }]);
  await expect(page.getByText('4 – 5 PM · Cancelled', { exact: true })).toBeVisible(); await expect(page.getByText('This week · 8 sessions', { exact: true })).toBeVisible();
});
test('cancel, put back, cancel again with the same words: parents are told every time', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/);
  const cancel = async () => { await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); await press(page, 'Cancel and tell parents'); await expect(page.getByText('4 – 5 PM · Cancelled', { exact: true })).toBeVisible(); };
  await cancel(); await page.clock.setFixedTime(new Date(at(DAY, '13:51'))); await press(page, /^Put the class back on/); await press(page, 'Put it back and tell parents'); await expect(page.getByText('4 – 5 PM', { exact: true })).toBeVisible();
  await page.clock.setFixedTime(new Date(at(DAY, '13:52'))); await cancel();
  const all = await sent(page, 'send_batch_announcement'); expect(all.length).toBe(3); expect(all[2].message).toBe(all[0].message); expect(new Set(all.map(a => a.key_in)).size).toBe(3);
});
test('a cancel reason that names a child is stopped; one saved earlier is left out of the message (V6-R-26)', async ({ page }) => {
  const data = week(); Object.assign(data.class_sessions.find(s => s.id === 'mon2'), { status: 'cancelled', cancel_reason: 'Kabir broke the easel', notice_state: 'not_sent' });
  await open(page, { data }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Kabir is ill');
  await expect(page.getByText('This goes to every family, so it cannot name a child. Take the name out.')).toBeVisible(); await expect(page.getByRole('button', { name: /^Cancel (and tell parents|the class)$/ }).last()).toBeDisabled(); await press(page, 'Not now');
  await press(page, /, Intermediate,/); await press(page, /^Tell parents/); await expect(page.getByText(`Class update: Intermediate on ${stamp(DAY)} at 5 PM India time is cancelled.`, { exact: true })).toBeVisible(); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible();
  expect((await sent(page, 'send_batch_announcement')).map(a => a.message).join()).not.toContain('Kabir');
});
test('when only the "told" mark cannot be saved, the sent message is not offered again', async ({ page }) => {
  await open(page, { refuse: { mark_class_notice_sent: 'P0001' } }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/);
  await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); await press(page, 'Cancel and tell parents'); await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible(); await expect(page.getByText('4 – 5 PM · Cancelled', { exact: true })).toBeVisible();
  await expect(page.getByText('Parents have not been told about this change yet.')).toHaveCount(0); await expect(page.getByText('Tell parents', { exact: true })).toHaveCount(0); expect((await sent(page, 'send_batch_announcement')).length).toBe(1);
  await page.evaluate(() => { (window as any).__refuse = {}; }); await toClass(page); await press(page, 'Back', 'classes'); await expect.poll(() => page.evaluate(() => (window as any).__data.class_sessions.find((s: any) => s.id === 'mon1').notice_state)).toBe('sent'); // saved as soon as it can be
});
test('the same after a move: told once, not offered again', async ({ page }) => {
  await open(page, { refuse: { mark_class_notice_sent: 'P0001' } }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Reschedule/); await page.getByRole('radio', { name: 'Tue 22', exact: true }).click(); await press(page, 'Move and tell parents');
  await expect(page.getByText('Class moved. Parents have been told')).toBeVisible(); await press(page, /^Tue 22, 1 class/); await press(page, /, Beginners,/); await expect(page.getByText('Cancel the class', { exact: true })).toBeVisible(); await expect(page.getByText('Tell parents', { exact: true })).toHaveCount(0);
});
test('a child of another class is not named to this group either', async ({ page }) => {
  const data = week(); data.students.push({ id: 'k9', name: 'Zubin', age_years: 7, archived_at: null });
  await open(page, { data }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Zubin joins us today');
  await expect(page.getByText('This goes to every family, so it cannot name a child. Take the name out.')).toBeVisible(); await expect(page.getByRole('button', { name: 'Approve and send', exact: true })).toBeDisabled(); await press(page, 'Not now');
  await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Zubin is ill'); await expect(page.getByText('This goes to every family, so it cannot name a child. Take the name out.')).toBeVisible();
});
test('Not now changes and sends nothing', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/);
  await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Hall is closed'); await press(page, 'Not now');
  await expect(page.getByTestId('v6-sheet')).toHaveCount(0); expect(await sent(page, 'cancel_class')).toEqual([]); expect(await sent(page, 'send_batch_announcement')).toEqual([]);
});
test('a message that fails leaves the class cancelled, says so, and can be sent again', async ({ page }) => {
  await open(page, { refuse: { send_batch_announcement: 'P0001' } }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/);
  await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Hall is closed'); await press(page, 'Cancel and tell parents');
  await expect(page.getByText(/did not reach parents/)).toBeVisible(); await expect(page.getByText('Parents have not been told about this change yet.')).toBeVisible();
  await page.evaluate(() => { (window as any).__refuse = {}; }); await press(page, /^Tell parents/); await press(page, 'Approve and send');
  await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible(); expect(await sent(page, 'mark_class_notice_sent')).toEqual([{ target_session: 'mon1' }]); expect((await sent(page, 'cancel_class')).length).toBe(1);
});
for (const size of ['M'] as const) test(`Reschedule, ${size} text: every day answers in 44 by 44, also between two rows; V6 draws no such list (P284)`, async ({ page }) => {
  await open(page, { size }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Reschedule/); const days = page.getByRole('dialog').getByRole('radio'); await expect(days).toHaveCount(14); await page.waitForTimeout(600); // a sheet that has just come up takes no tap
  const small: string[] = []; for (const d of await days.all()) { const r = await reach(d); if (r.w < 44 || r.h < 44) small.push(`${await d.textContent()}: ${r.w} by ${r.h}`); } expect(small).toEqual([]);
});
test('reschedule: another day and time, a clash is shown, and the exact words are approved first', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Reschedule/);
  const yes = page.getByRole('button', { name: 'Move and tell parents', exact: true }); await expect(yes).toBeDisabled();
  await page.getByRole('radio', { name: 'Wed 23', exact: true }).click(); await pickTime(page, '5:30 PM');
  await expect(page.getByText('You already teach Intermediate then, 5 – 6 PM.')).toBeVisible();
  await page.getByRole('radio', { name: 'Tue 22', exact: true }).click(); await expect(page.getByText(/You already teach/)).toHaveCount(0);
  const words = `Class update: Beginners is now on ${stamp('2026-12-22')} at 5:30 PM India time, not ${stamp(DAY)} at 4 PM.`; await expect(page.getByText(words, { exact: true })).toBeVisible();
  expect(await sent(page, 'move_class')).toEqual([]); await yes.click(); await expect(page.getByText('Class moved. Parents have been told')).toBeVisible();
  expect(await sent(page, 'move_class')).toEqual([{ target_session: 'mon1', begins_at: at('2026-12-22', '17:30'), finishes_at: at('2026-12-22', '18:30') }]); expect((await sent(page, 'send_batch_announcement')).map(a => a.message)).toEqual([words]);
  await press(page, /^Tue 22, 1 class/); await expect(page.getByText('5:30 – 6:30 PM', { exact: true })).toBeVisible();
});
for (const [size, width] of SIZES) test(`Reschedule: the time is picked in the shared time row, never typed (V6-R-61, 62), ${size} text at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, { size }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Reschedule/); const box = timeBox(page), row = page.getByRole('group', { name: 'Pick a time', exact: true });
  await expect(page.getByText('New time', { exact: true })).toBeVisible(); await expect(box).toHaveValue('4:00 PM'); await expect(box).toHaveAttribute('readonly', ''); await expect(row).toHaveCount(0);
  await box.click(); await expect(row).toBeVisible(); await expect(row.getByLabel('Hour', { exact: true })).toHaveValue('4'); const at = (await row.boundingBox())!; expect(at.x).toBeGreaterThanOrEqual(0); expect(at.x + at.width).toBeLessThanOrEqual(width);
  await row.getByLabel('Hour', { exact: true }).selectOption('7'); await row.getByLabel('Minutes', { exact: true }).selectOption('45'); await expect(box).toHaveValue('7:45 PM'); await page.keyboard.press('Escape'); await expect(row).toHaveCount(0); await expect(page.getByRole('dialog')).toBeVisible(); await expect(box).toHaveValue('7:45 PM');
  await box.click(); await page.getByRole('radio', { name: 'Wed 23', exact: true }).click(); await expect(row).toHaveCount(0); await expect(page.getByRole('radio', { name: 'Wed 23', exact: true })).toBeChecked(); await expect(page.getByText('Wed 23 · 7:45 – 8:45 PM', { exact: true })).toBeVisible();
});
test('broadcast: nothing goes before approval, and a child’s name is stopped (V6-R-24, V6-R-26)', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/);
  const box = page.getByLabel('Your message', { exact: true }), yes = page.getByRole('button', { name: 'Approve and send', exact: true });
  await expect(yes).toBeDisabled(); await box.fill('Kabir did well today'); await expect(page.getByText('This goes to every family, so it cannot name a child. Take the name out.')).toBeVisible(); await expect(yes).toBeDisabled();
  await box.fill('Please bring crayons'); expect(await sent(page, 'send_batch_announcement')).toEqual([]); await yes.click();
  await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible(); expect((await sent(page, 'send_batch_announcement')).map(a => [a.target_batch, a.message])).toEqual([['b1', 'Please bring crayons']]);
});
test('OD-7: a class that is over cannot be cancelled or moved', async ({ page }) => {
  await open(page, { now: at('2026-12-22', '10:00') }); await toClasses(page); await press(page, /^Mon 21/); await press(page, /, Beginners,/);
  await expect(page.getByText('Provide feedback', { exact: true })).toBeVisible(); await expect(page.getByText('Cancel the class', { exact: true })).toHaveCount(0); await expect(page.getByText('Reschedule to another day or time', { exact: true })).toHaveCount(0);
});
test('a coach at several places sees each class with its own (QA-DEF-13347)', async ({ page }) => {
  const data = week(); data.class_sessions[0].room = 'Andheri Hall, Mumbai'; data.class_sessions[1].room = ''; data.batches[1].room = 'Bandra Studio'; await open(page, { data }); await toClasses(page);
  await expect(page.getByText('Andheri Hall · 6 students', { exact: true })).toBeVisible(); await expect(page.getByText('Bandra Studio · 6 students', { exact: true })).toBeVisible();
});
for (const role of ['coach', 'admin']) test(`${role}: no add, cancel or move, because only the owner may`, async ({ page }) => {
  await open(page, { role }); await toClasses(page); await press(page, /, Beginners,/); await expect(page.getByText('Provide feedback', { exact: true })).toBeVisible(); await expect(page.getByText('Send broadcast message', { exact: true })).toHaveCount(role === 'coach' ? 1 : 0); await expect(page.getByText('Cancel the class', { exact: true })).toHaveCount(0);
  await press(page, /^Tue 22/); await expect(page.getByRole('button', { name: '+ Add a class' })).toHaveCount(0);
});
test('no classes yet, a failed read and no connection (V6-R-33)', async ({ page }) => {
  await open(page, { data: { ...week(), batches: [], class_sessions: [], enrolments: [] } }); await toClasses(page);
  await expect(page.getByText('No classes yet', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Add my schedule' })).toBeVisible();
  await page.context().setOffline(true); await expect(page.getByTestId('v6-offline')).toBeVisible(); await page.context().setOffline(false);
});
test('a failed read offers Try again', async ({ page }) => {
  await open(page); await page.evaluate(() => { (window as any).__failTables = ['class_sessions']; }); await page.getByRole('button', { name: /^Classes/ }).or(page.getByRole('tab', { name: /^Classes/ })).last().click();
  await expect(page.getByTestId('v6-error')).toBeVisible(); await page.evaluate(() => { (window as any).__failTables = []; }); await press(page, 'Try again'); await expect(page.getByText('Beginners', { exact: true })).toBeVisible();
});
test('only the question about lessons fails: Classes, Students and Today stay open, before and after a first good answer', async ({ page }) => {
  const fail = (on: boolean) => page.evaluate(v => { (window as any).__failTeaching = v; }, on), tab = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) }).or(page.getByRole('tab', { name: new RegExp(`^${name}`) })).last().click();
  await page.addInitScript(() => { (window as any).__failTeaching = true; }); await open(page);
  await tab('Classes'); await expect(page.getByText('Beginners', { exact: true })).toBeVisible();
  await tab('Students'); await expect(page.getByTestId('v6-students').first()).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
  await tab('Home'); await expect(page.getByTestId('v6-today').first()).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
  // No lesson, month or course is offered, saved or confirmed from facts that were not read; Try again reads them.
  await toClass(page); await page.getByText('Plan', { exact: true }).click(); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText(/no longer fits/)).toHaveCount(0);
  await fail(false); await press(page, 'Try again'); await expect(page.getByText('Theme', { exact: true })).toBeVisible();
});
test('V6-R-26: a class named after its children is "your class" in every message families get', async ({ page }) => {
  const data = week(); for (const b of data.batches) if (b.name === 'Beginners') b.name = 'Zubin and friends'; data.students.push({ id: 'k9', name: 'Zubin', age_years: 7, archived_at: null });
  await open(page, { data }); await toClasses(page); await press(page, /, Zubin and friends,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Hall is closed');
  await expect(page.getByText(/Class update: your class on .* is cancelled\./)).toBeVisible(); await press(page, 'Cancel and tell parents');
  await expect.poll(async () => JSON.stringify(await sent(page, 'send_batch_announcement'))).toContain('your class'); expect(JSON.stringify(await sent(page, 'send_batch_announcement'))).not.toContain('Zubin');
});
test('V6-R-26: a message that would name a child is not sent, and the class can still be cancelled', async ({ page }) => {
  const data = week(); data.students.push({ id: 'k9', name: 'Cancelled', age_years: 7, archived_at: null }); // the notice itself says "is cancelled"
  await open(page, { data }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Hall is closed');
  await expect(page.getByText(/^About “cancelled”: The message to parents reads as if it names a child/)).toBeVisible(); await page.getByTestId('v6-sheet').getByRole('button', { name: 'Cancel the class', exact: true }).click();
  await expect.poll(async () => (await sent(page, 'cancel_class')).length).toBe(1); expect(await sent(page, 'send_batch_announcement')).toEqual([]);
});

// QA-DEF-13521: the phone was left with the app open and picked up the next day.
const nextDay = (page: Page) => page.clock.setFixedTime(new Date(at('2026-12-22', '09:00'))), pressed = (page: Page, name: RegExp) => expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
test('the next day, Classes opens on today and not on the day picked yesterday', async ({ page }) => {
  await open(page); await toClass(page); await nextDay(page); await toClasses(page); await pressed(page, /^Tue 22/);
  await press(page, /^Wed 23/); await press(page, /^Open Beginners/); await toClasses(page); await pressed(page, /^Wed 23/); // on the same day the picked day is kept, as before
});
test('Classes itself left open: the next day it shows today, also with a class chosen', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await nextDay(page); await pressed(page, /^Tue 22/); await expect(page.getByRole('button', { name: /^Cancel the class/ })).toHaveCount(0);
});
test('words being typed at midnight are not lost', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); const reason = page.getByLabel('Reason (parents will read it)', { exact: true }); await reason.fill('Hall is closed');
  await nextDay(page); await page.waitForTimeout(2500); await expect(reason).toHaveValue('Hall is closed');
});
test('nor when the week ends that night: a sheet open from Sunday to Monday keeps its words, and the new week comes when it is closed', async ({ page }) => {
  const data = week(); data.class_sessions.push({ ...data.class_sessions[0], id: 'sun1', starts_at: at('2026-12-27', '16:00'), ends_at: at('2026-12-27', '17:00') });
  await open(page, { data, now: at('2026-12-27', '09:00') }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); const words = page.getByRole('textbox').last(); await words.fill('Bring your sketchbook');
  await page.clock.setFixedTime(new Date(at('2026-12-28', '00:10'))); await page.waitForTimeout(2500); await expect(words).toHaveValue('Bring your sketchbook');
  await page.keyboard.press('Escape'); await page.getByRole('button', { name: 'Leave', exact: true }).click(); await expect(words).toHaveCount(0); await pressed(page, /^Mon 28/); // it asks before typed words go
});
const asks = (page: Page, word: string) => page.getByText(`Is “${word}” a child’s name? Other families must not read it.`, { exact: true });
test('a word that may be a child’s name is asked, and nothing goes before the answer (V6-R-27)', async ({ page }, info) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); const box = page.getByLabel('Your message', { exact: true }), yes = page.getByRole('button', { name: 'Approve and send', exact: true });
  await box.fill('Kabirbhai brings the paint'); await page.waitForTimeout(700); await expect(asks(page, 'Kabirbhai')).toHaveCount(0); await yes.click(); // nothing is asked while the coach writes
  await expect(asks(page, 'Kabirbhai')).toBeVisible(); await expect(yes).toBeDisabled(); await page.waitForTimeout(400); await page.screenshot({ path: info.outputPath('ask.png') }); expect(await sent(page, 'send_batch_announcement')).toEqual([]);
  await press(page, 'Yes'); await expect(page.getByText('About “Kabirbhai”: This goes to every family, so it cannot name a child. Take the name out.', { exact: true })).toBeVisible(); await expect(yes).toBeDisabled();
  await box.fill('Kabirbhai brings the paint.'); await yes.click(); await press(page, 'No, not a child'); await box.fill('Kabirbhai brings paint.'); await yes.click(); await expect(asks(page, 'Kabirbhai')).toBeVisible(); expect(await sent(page, 'send_batch_announcement')).toEqual([]); // other words are asked afresh
  await press(page, 'No, not a child'); await yes.click(); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible();
  expect(await sent(page, 'v6_ordinary_words')).toMatchObject([{ said: 'Kabirbhai brings paint.', words: ['Kabirbhai'] }]); expect((await sent(page, 'send_batch_announcement')).map(a => a.message)).toEqual(['Kabirbhai brings paint.']);
});
test('a cancel reason: one question for the reason and the message, and the message goes with the answer', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Kabirbhai has the key');
  const yes = page.getByRole('button', { name: 'Cancel and tell parents', exact: true }); await yes.click(); await expect(asks(page, 'Kabirbhai')).toHaveCount(1); await expect(yes).toBeDisabled(); expect(await sent(page, 'cancel_class')).toEqual([]); await press(page, 'No, not a child'); await yes.click(); await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible();
  const said = (await sent(page, 'v6_ordinary_words'))[0]; expect(said.words).toEqual(['Kabirbhai']); expect((await sent(page, 'send_batch_announcement')).map(a => a.message)).toEqual([said.said]);
});
test('a word only the server knows: its question comes up and the message waits', async ({ page }) => {
  await open(page, { refuse: { send_batch_announcement: "P0409 A word may be a child's name. Say whether it is, or use another word." } }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Thank you for a devoted week');
  const yes = page.getByRole('button', { name: 'Approve and send', exact: true }); await yes.click(); await expect(asks(page, 'devoted')).toBeVisible(); await expect(yes).toBeDisabled(); await press(page, 'No, not a child'); await yes.click(); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible();
  expect(await sent(page, 'v6_words_to_ask')).toEqual([{ target_batch: 'b1', target_student: null, said: 'Thank you for a devoted week' }]);
});
test('a saved reason the coach calls a name is left out, and parents are told (P267)', async ({ page }) => {
  const data = week(); Object.assign(data.class_sessions.find(s => s.id === 'mon2'), { status: 'cancelled', cancel_reason: 'Kabirbhai broke the easel', notice_state: 'not_sent' });
  await open(page, { data }); await toClasses(page); await press(page, /, Intermediate,/); await press(page, /^Tell parents/); await press(page, 'Approve and send'); await expect(asks(page, 'Kabirbhai')).toBeVisible(); await press(page, 'Yes');
  await expect(page.getByText(`Class update: Intermediate on ${stamp(DAY)} at 5 PM India time is cancelled.`, { exact: true })).toBeVisible(); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible(); expect((await sent(page, 'send_batch_announcement')).map(a => a.message).join()).not.toContain('Kabir');
});
test('a “Yes” by mistake is put right on the spot; a word of forty letters stays inside the row', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 }); await open(page, { size: 'M' }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); const long = 'Kabirbhaikesaathiyonkadhanyavaadprogramme', yes = page.getByRole('button', { name: 'Approve and send', exact: true });
  await page.getByLabel('Your message', { exact: true }).fill(long); await yes.click(); const box = await asks(page, long).boundingBox(); expect(box!.x).toBeGreaterThanOrEqual(12); expect(box!.x + box!.width).toBeLessThanOrEqual(308);
  await press(page, 'Yes'); await expect(yes).toBeDisabled(); await press(page, 'No, not a child'); await expect(yes).toBeEnabled();
});
test('a “Yes” by mistake is put right in the cancel sheet too (P280)', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Kabirbhai has the key'); await press(page, 'Cancel and tell parents'); await press(page, 'Yes');
  await expect(page.getByText(/^About “Kabirbhai”: This goes to every family/)).toBeVisible(); await press(page, 'No, not a child'); await expect(page.getByRole('button', { name: 'Cancel and tell parents', exact: true })).toBeEnabled();
});
for (const sheet of ['message', 'cancel'] as const) test(`an answer is for its sentence only: “दिया” is “gave”, then a child (QA-DEF-13733), ${sheet}`, async ({ page }) => {
  const data = week(); data.students.push({ id: 'k9', name: 'Diya', age_years: 7, archived_at: null }); await open(page, { data }); await toClasses(page); await press(page, /, Beginners,/); await press(page, sheet === 'message' ? /^Send broadcast message/ : /^Cancel the class/);
  const box = page.getByLabel(sheet === 'message' ? 'Your message' : 'Reason (parents will read it)', { exact: true }), yes = page.getByRole('button', { name: sheet === 'message' ? 'Approve and send' : 'Cancel and tell parents', exact: true });
  await box.fill('मैंने सबको रंग दिया'); await yes.click(); await press(page, 'No, not a child'); await box.fill('दिया बीमार है'); await yes.click(); await expect(asks(page, 'दिया')).toBeVisible(); await expect(yes).toBeDisabled();
  expect([...await sent(page, 'send_batch_announcement'), ...await sent(page, 'cancel_class'), ...await sent(page, 'v6_ordinary_words')]).toEqual([]);
});
test('the server stops a message and does not say which word: the coach reads what to do, in the message and in Tell parents', async ({ page }) => {
  const data = week(); Object.assign(data.class_sessions.find(s => s.id === 'mon2'), { status: 'cancelled', cancel_reason: 'Rain', notice_state: 'not_sent' }); const line = 'A word in this may be a child’s name. Use other words, or a shorter text.';
  await open(page, { data, refuse: { send_batch_announcement: "P0409 A word may be a child's name. Say whether it is, or use another word." } }); await page.evaluate(() => { (window as any).__words = null; }); await toClasses(page);
  await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('A devoted week'); await press(page, 'Approve and send'); await expect(page.getByText(line, { exact: true })).toBeVisible(); await press(page, 'Not now');
  await press(page, /, Intermediate,/); await press(page, /^Tell parents/); await press(page, 'Approve and send'); await expect(page.getByText(line, { exact: true })).toBeVisible();
});
test('Tell parents asks on its button too, not before', async ({ page }) => {
  const data = week(); data.students.push({ id: 'k9', name: 'Canc', age_years: 7, archived_at: null }); Object.assign(data.class_sessions.find(s => s.id === 'mon2'), { status: 'cancelled', cancel_reason: '', notice_state: 'not_sent' }); // the notice says "is cancelled"
  await open(page, { data }); await toClasses(page); await press(page, /, Intermediate,/); await press(page, /^Tell parents/); await page.waitForTimeout(400); await expect(asks(page, 'cancelled')).toHaveCount(0);
  await press(page, 'Approve and send'); await expect(asks(page, 'cancelled')).toBeVisible(); expect(await sent(page, 'send_batch_announcement')).toEqual([]); await press(page, 'No, not a child'); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible();
});
// A child whose name begins a word of the notice itself: the question comes on the button, nothing goes before the answer (P267).
const sheets: { sheet: string; kids: string[]; word: string; button: string; rpc: string; gone: boolean; open: (page: Page) => Promise<void> }[] = [
  { sheet: 'cancel', kids: ['Canc'], word: 'cancelled', button: 'Cancel and tell parents', rpc: 'cancel_class', gone: false, open: async page => { await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); } },
  { sheet: 'move', kids: ['Beg', 'Clas'], word: 'class', button: 'Move and tell parents', rpc: 'move_class', gone: false, open: async page => { await press(page, /^Reschedule/); await page.getByRole('radio', { name: 'Tue 22', exact: true }).click(); await pickTime(page, '5:30 PM'); } },
  { sheet: 'put back', kids: ['Agai'], word: 'again', button: 'Put it back and tell parents', rpc: '', gone: true, open: async page => { await press(page, /^Put the class back on/); } },
];
for (const { sheet, kids, word, button, rpc, gone, open: show } of sheets) test(`the ${sheet} sheet asks on its button, and nothing goes before the answer`, async ({ page }) => {
  const data = week(); kids.forEach((name, i) => data.students.push({ id: `k${20 + i}`, name, age_years: 7, archived_at: null })); if (gone) Object.assign(data.class_sessions.find(s => s.id === 'mon1')!, { status: 'cancelled', cancel_reason: '', notice_state: 'sent' });
  await open(page, { data }); await toClasses(page); await press(page, /, (Beginners|your class|Class)[ ,]/i); await show(page); await page.waitForTimeout(400); await expect(asks(page, word)).toHaveCount(0);
  await press(page, button); await expect(asks(page, word)).toBeVisible(); expect(await sent(page, 'send_batch_announcement')).toEqual([]); if (rpc) expect(await sent(page, rpc)).toEqual([]); else await expect(page.getByText('4 – 5 PM · Cancelled', { exact: true })).toBeVisible();
  await press(page, 'No, not a child'); await press(page, button); await expect.poll(async () => (await sent(page, 'send_batch_announcement')).length).toBe(1); if (rpc) expect((await sent(page, rpc)).length).toBe(1); else await expect(page.getByText('4 – 5 PM', { exact: true })).toBeVisible();
});
test('a “Yes” can still be put right when the same sentence is written again (P267)', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); const box = page.getByLabel('Your message', { exact: true }), yes = page.getByRole('button', { name: 'Approve and send', exact: true });
  await box.fill('Kabirbhai came'); await yes.click(); await press(page, 'Yes'); await box.fill('Kabirbhai left'); await yes.click(); await box.fill('Kabirbhai came'); await expect(yes).toBeDisabled(); await press(page, 'No, not a child'); await expect(yes).toBeEnabled();
});
test('put back on, and the message does not go out: the class says parents have not been told, and tells them after all (QA-DEF-13740)', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); await press(page, 'Cancel and tell parents'); await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible();
  await page.evaluate(() => { (window as any).__refuse = { send_batch_announcement: 'P0001' }; }); await press(page, /^Put the class back on/); await press(page, 'Put it back and tell parents'); await expect(page.getByText('Saved, but the message did not reach parents. Tap the class to send it again')).toBeVisible();
  await expect(page.getByText('Parents have not been told about this change yet.')).toBeVisible(); await page.evaluate(() => { (window as any).__refuse = {}; }); await press(page, /^Tell parents/); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible();
  expect((await sent(page, 'send_batch_announcement')).at(-1).message).toBe(`Class update: Beginners is now on ${stamp(DAY)} at 4 PM India time.`); await expect(page.getByText('Parents have not been told about this change yet.')).toHaveCount(0);
});
/** `after`: the database does it and the answer gets lost. `before`: the request never arrives. `gone`: the answer gets lost and nothing can be read either until `__gone` is false. */
const losing = (page: Page, name: string, how: 'after' | 'before' | 'gone') => page.evaluate(([name, how]) => { const w = window as any, inner = window.fetch.bind(window); let left = 1; w.__gone = false; window.fetch = async (i: any, o?: any) => { const url = String(i?.url ?? i); if (w.__gone && url.includes('.supabase.co')) throw new TypeError('Failed to fetch'); if (url.endsWith(`/rpc/${name}`) && left-- > 0) { if (how !== 'before') await inner(i, o); if (how === 'gone') w.__gone = true; throw new TypeError('Failed to fetch'); } return inner(i, o); }; }, [name, how] as const);
const LOSES = [
  { what: 'cancel', rpc: 'cancel_class', button: 'Cancel and tell parents', done: 'Class cancelled. Parents have been told', shows: '4 – 5 PM · Cancelled', start: async (page: Page) => { await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); } },
  { what: 'move', rpc: 'move_class', button: 'Move and tell parents', done: 'Class moved. Parents have been told', shows: '', start: async (page: Page) => { await press(page, /^Reschedule/); await page.getByRole('radio', { name: 'Tue 22', exact: true }).click(); await pickTime(page, '5:30 PM'); } },
  { what: 'put back', rpc: 'save_class_session', button: 'Put it back and tell parents', done: 'The class is back on. Parents have been told', shows: '4 – 5 PM', start: async (page: Page) => { await press(page, /^Put the class back on/); } },
];
for (const { what, rpc, button, done, shows, start } of LOSES) {
  const begin = async (page: Page, how: 'after' | 'before' | 'gone') => { const data = week(); if (what === 'put back') Object.assign(data.class_sessions.find((s: any) => s.id === 'mon1'), { status: 'cancelled', cancel_reason: 'Rain', notice_state: 'sent' }); await open(page, { data }); await toClasses(page); await press(page, /, Beginners,/); await start(page); await losing(page, rpc, how); await press(page, button); };
  test(`${what}: it was saved but the answer got lost: the app looks, says so and tells parents once (QA-DEF-13741)`, async ({ page }) => {
    await begin(page, 'after'); await expect(page.getByText(done)).toBeVisible(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); expect((await sent(page, rpc)).length).toBe(1); expect((await sent(page, 'send_batch_announcement')).length).toBe(1);
  });
  test(`${what}: it never arrived: that is said, and the second try does it once`, async ({ page }) => {
    await begin(page, 'before'); await expect(page.getByText('That did not save. Please try again.')).toBeVisible(); expect(await sent(page, 'send_batch_announcement')).toEqual([]); await press(page, button); await expect(page.getByText(done)).toBeVisible(); expect((await sent(page, rpc)).length).toBe(1); expect((await sent(page, 'send_batch_announcement')).length).toBe(1);
  });
  test(`${what}: nobody can say yet: neither "saved" nor "did not save"; the next press finds out and tells parents`, async ({ page }) => {
    await begin(page, 'gone'); await expect(page.getByText(/^We cannot see yet whether that was saved/)).toBeVisible(); await expect(page.getByText(/did not save/)).toHaveCount(0); await page.evaluate(() => { (window as any).__gone = false; }); await press(page, button); await expect(page.getByText(done)).toBeVisible(); expect((await sent(page, 'send_batch_announcement')).length).toBe(1);
  });
  if (shows) test(`${what}: nobody can say yet, and the coach puts the sheet away: the class shows what is true once it can be read`, async ({ page }) => {
    await begin(page, 'gone'); await expect(page.getByText(/^We cannot see yet whether that was saved/)).toBeVisible(); await page.evaluate(() => { (window as any).__gone = false; }); await press(page, 'Not now'); if (await page.getByText('Leave without saving?').count()) await press(page, /^Leave/);
    await expect(page.getByText(shows, { exact: true }).first()).toBeVisible(); await expect(page.getByText('Parents have not been told about this change yet.')).toBeVisible(); await expect(page.getByText('Tell parents', { exact: true })).toBeVisible();
  });
}
test('cancelled on another phone while this sheet was open is still said to have changed, and parents are not told twice', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); await page.evaluate(() => { const w = window as any; Object.assign(w.__data.class_sessions.find((s: any) => s.id === 'mon1'), { status: 'cancelled', cancel_reason: 'Hall is closed', notice_state: 'sent' }); w.__refuse = { cancel_class: '22023' }; });
  await press(page, 'Cancel and tell parents'); await expect(page.getByText('This class changed meanwhile. Open it again and check.')).toBeVisible(); expect(await sent(page, 'send_batch_announcement')).toEqual([]);
});
/** The message is stored for families, and its answer gets lost `times` times. Counts the notices to their phones. */
const unheard = (page: Page, times: number) => page.evaluate(times => { const w = window as any, inner = window.fetch.bind(window); let left = times; w.__phones = 0; window.fetch = async (i: any, o?: any) => { const url = String(i?.url ?? i); if (url.includes('/functions/v1/notify-batch')) { w.__phones++; return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }); } if (new RegExp(`/rpc/(send_batch_announcement${w.__twoSteps ? '' : '|tell_class_families'})$`).test(url) && left-- > 0) { await inner(i, o); throw new TypeError('Failed to fetch'); } return inner(i, o); }; }, times);
const families = (page: Page) => page.evaluate(() => { const w = window as any; return { said: (w.__said ?? []).map((m: any) => m.message), phones: w.__phones }; });
test('broadcast: the message went out but its answer got lost: it is said to be sent, and parents have it once, with one notice on their phones', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Please bring crayons'); await unheard(page, 1); await press(page, 'Approve and send');
  await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible(); await expect.poll(() => families(page)).toEqual({ said: ['Please bring crayons'], phones: 1 });
});
test('broadcast: no answer at all: neither "saved" nor "did not save"; put away and opened again, the same message is there, and parents have it once (QA-DEF-14601)', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); const field = page.getByLabel('Your message', { exact: true }); await field.fill('Please bring crayons'); await unheard(page, 2); await press(page, 'Approve and send');
  await expect(page.getByText(/^We cannot see yet whether that was saved/)).toBeVisible(); await expect(page.getByText(/did not save/)).toHaveCount(0); await press(page, 'Not now'); if (await page.getByText('Leave without saving?').count()) await press(page, /^Leave/); await expect(field).toHaveCount(0);
  await page.clock.setFixedTime(new Date(at(DAY, '13:55'))); await press(page, /^Send broadcast message/); await expect(field).toHaveValue('Please bring crayons'); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible(); await expect.poll(() => families(page)).toEqual({ said: ['Please bring crayons'], phones: 1 });
  await page.clock.setFixedTime(new Date(at(DAY, '13:57'))); await press(page, /^Send broadcast message/); await expect(field).toHaveValue(''); await field.fill('Please bring crayons'); await press(page, 'Approve and send'); await expect.poll(async () => (await families(page)).said.length).toBe(2); // answered since: the same words are a new message
});
for (const { what, button, done, start } of LOSES) {
  /** `old`: a database that sends and marks in two steps. */
  const begin = async (page: Page, times: number, old = false) => { const data = week(); if (what === 'put back') Object.assign(data.class_sessions.find((s: any) => s.id === 'mon1'), { status: 'cancelled', cancel_reason: 'Rain', notice_state: 'sent' }); await open(page, { data }); await page.evaluate(old => { (window as any).__twoSteps = old; }, old); await toClasses(page); await press(page, /, Beginners,/); await start(page); await unheard(page, times); await press(page, button); };
  for (const [times, old] of [[1, false], [1, true], [2, false]] as const) test(`${what}: the message went out but its answer got lost ${times === 1 ? 'once' : 'twice'}${old ? ', on a database with two steps' : ''}: parents have it once, and that is said`, async ({ page }) => { await begin(page, times, old); await expect(page.getByText(done)).toBeVisible(); await expect.poll(async () => { const f = await families(page); return [f.said.length, f.phones]; }).toEqual([1, 1]); await expect(page.getByText('Parents have not been told about this change yet.')).toHaveCount(0); });
  test(`${what}: no answer to the message at all, on a database with two steps: "Tell parents" sends that same message again, and parents still have it once`, async ({ page }) => {
    await begin(page, 2, true); await expect(page.getByText(/did not reach parents/)).toBeVisible(); const { said: [first] } = await families(page); if (what === 'move') { await press(page, /^Tue 22, 1 class/); await press(page, /, Beginners,/); }
    await press(page, /^Tell parents/); await expect(page.getByTestId('v6-sheet').getByText(first, { exact: true })).toBeVisible(); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible(); await expect.poll(() => families(page)).toEqual({ said: [first], phones: 1 });
    await expect(page.getByText('Parents have not been told about this change yet.')).toHaveCount(0);
  });
}
for (const old of [false, true]) test(`cancelled, the message got no answer${old ? ', on a database with two steps' : ' and nothing could be read'}; put back on: parents hear that it is on again (QA-DEF-13751)`, async ({ page }) => {
  await open(page); await page.evaluate(old => { (window as any).__twoSteps = old; }, old); await toClasses(page); await press(page, /, Beginners,/); await LOSES[0].start(page); await unheard(page, 2);
  // Nothing can be read for a while either, so the app cannot find out by itself.
  if (!old) await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); let dark = false; window.fetch = async (i: any, o?: any) => { const url = String(i?.url ?? i); if (dark && !w.__light && url.includes('/class_sessions')) throw new TypeError('Failed to fetch'); if (url.endsWith('/rpc/tell_class_families')) dark = true; return inner(i, o); }; });
  await press(page, 'Cancel and tell parents'); await expect(page.getByText(/did not reach parents/)).toBeVisible({ timeout: 12_000 }); await page.evaluate(() => { (window as any).__light = true; }); await page.context().setOffline(true); await page.context().setOffline(false); await expect(page.getByText('4 – 5 PM · Cancelled', { exact: true })).toBeVisible({ timeout: 12_000 });
  await press(page, /^Put the class back on/); await press(page, 'Put it back and tell parents'); await expect(page.getByText('The class is back on. Parents have been told')).toBeVisible(); expect((await families(page)).said).toEqual([`Class update: Beginners on ${stamp(DAY)} at 4 PM India time is cancelled. Reason: Rain`, `Class update: Beginners on ${stamp(DAY)} at 4 PM India time is on again.`]);
});
test('cancelled again for another reason after a message without an answer: parents read the new reason, not the old one (review P267)', async ({ page }) => {
  await open(page); await page.evaluate(() => { (window as any).__twoSteps = true; }); await toClasses(page); await press(page, /, Beginners,/); await LOSES[0].start(page); await unheard(page, 2); await press(page, 'Cancel and tell parents'); await expect(page.getByText(/did not reach parents/)).toBeVisible();
  await press(page, /^Put the class back on/); await press(page, 'Put it back and tell parents'); await expect(page.getByText('The class is back on. Parents have been told')).toBeVisible(); await page.evaluate(() => { (window as any).__refuse = { send_batch_announcement: 'P0001' }; });
  await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Hall is closed'); await press(page, 'Cancel and tell parents'); await expect(page.getByText(/did not reach parents/)).toBeVisible(); await page.evaluate(() => { (window as any).__refuse = {}; });
  await press(page, /^Tell parents/); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible(); expect((await families(page)).said.at(-1)).toBe(`Class update: Beginners on ${stamp(DAY)} at 4 PM India time is cancelled. Reason: Hall is closed`);
});
test('a message the database refuses is not tried again by itself', async ({ page }) => {
  await open(page, { refuse: { send_batch_announcement: '22023' } }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Please bring crayons'); await press(page, 'Approve and send'); await expect(page.getByText('This class changed meanwhile. Open it again and check.')).toBeVisible(); await page.waitForTimeout(1500); expect((await sent(page, 'send_batch_announcement')).length).toBe(1);
});
test('a class that is over says nothing about telling parents (review P266)', async ({ page }) => {
  const data = week(); Object.assign(data.class_sessions.find((s: any) => s.id === 'mon1'), { notice_state: 'not_sent' }); await open(page, { data, now: at(DAY, '17:30') }); await toClasses(page); await press(page, /, Beginners,/);
  await expect(page.getByText('Parents are told only after you confirm.')).toBeVisible(); await expect(page.getByText('Parents have not been told about this change yet.')).toHaveCount(0);
});
for (const { what, rpc, button, done, start } of LOSES) for (const alone of [false, true]) test(`${what}${alone ? ', the only class of its day' : ''}: saved, the answer lost, the phone offline and back: the sheet is still there with its words, and the next press tells parents (review P267)`, async ({ page, context }) => {
  const data = week(); if (alone) data.class_sessions = data.class_sessions.filter((s: any) => !['mon2', 'mon3'].includes(s.id)); if (what === 'put back') Object.assign(data.class_sessions.find((s: any) => s.id === 'mon1'), { status: 'cancelled', cancel_reason: 'Rain', notice_state: 'sent' });
  await open(page, { data }); await toClasses(page); await press(page, /, Beginners,/); await start(page); const words = await page.getByTestId('v6-sheet').getByText(/^Class update: /).textContent(); await losing(page, rpc, 'gone'); await press(page, button); await context.setOffline(true);
  await expect(page.getByText(/^We cannot see yet whether that was saved/)).toBeVisible(); await page.evaluate(() => { (window as any).__gone = false; }); await context.setOffline(false); await page.waitForTimeout(1500); // the page reads the classes by itself
  await expect(page.getByTestId('v6-sheet').getByText(words!, { exact: true })).toBeVisible(); await press(page, button); await expect(page.getByText(done)).toBeVisible(); expect((await sent(page, rpc)).length).toBe(1); expect((await sent(page, 'send_batch_announcement')).map(a => a.message)).toEqual([words]);
});
test('moved on another phone while the cancel sheet is open: parents read the time the class has now', async ({ page, context }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain');
  await page.evaluate(([from, to]) => { Object.assign((window as any).__data.class_sessions.find((s: any) => s.id === 'mon1'), { starts_at: from, ends_at: to }); }, [at('2026-12-22', '17:30'), at('2026-12-22', '18:30')]); await context.setOffline(true); await context.setOffline(false);
  await expect(page.getByTestId('v6-sheet').getByText(`Class update: Beginners on ${stamp('2026-12-22')} at 5:30 PM India time is cancelled. Reason: Rain`, { exact: true })).toBeVisible(); await press(page, 'Cancel and tell parents'); await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible();
});
test('the answer to Cancel is lost, and another phone has cancelled for another reason: this phone does not tell its own', async ({ page }) => {
  await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); await page.evaluate(() => { Object.assign((window as any).__data.class_sessions.find((s: any) => s.id === 'mon1'), { status: 'cancelled', cancel_reason: 'Hall is closed', notice_state: 'not_sent' }); });
  await losing(page, 'cancel_class', 'before'); await press(page, 'Cancel and tell parents'); await expect(page.getByText('That did not save. Please try again.')).toBeVisible(); await press(page, 'Cancel and tell parents'); await expect(page.getByText('This class changed meanwhile. Open it again and check.')).toBeVisible(); expect(await sent(page, 'send_batch_announcement')).toEqual([]);
});
const FIRST = { cancel: 'Class cancelled. ', move: 'Class moved. ', 'put back': 'The class is back on. ' } as Record<string, string>;
for (const { what, button, start } of LOSES) for (const old of [false, true]) {
  const begin = async (page: Page, connected: number) => { const data = week(); if (what === 'put back') Object.assign(data.class_sessions.find((s: any) => s.id === 'mon1'), { status: 'cancelled', cancel_reason: 'Rain', notice_state: 'sent' }); await open(page, { data }); await page.evaluate(([old, connected]) => { Object.assign(window as any, { __twoSteps: old, __connected: connected }); }, [old, connected] as const); await toClasses(page); await press(page, /, Beginners,/); await start(page); await press(page, button); if (what === 'move') { await press(page, /^Tue 22, 1 class/); await press(page, /, Beginners,/); } };
  const db = old ? ', on a database with two steps' : '', untold = (page: Page) => page.getByText('Parents have not been told about this change yet.');
  test(`${what}: no parent is connected${db}: that is said, long enough to read, and the class is not marked as told (QA-DEF-14600)`, async ({ page }) => {
    await begin(page, 0); await expect(page.getByText(`${FIRST[what]}No parent is connected yet, so nobody was told. Please call them.`)).toBeVisible(); await expect(untold(page)).toBeVisible(); await expect(page.getByText('Tell parents', { exact: true })).toBeVisible(); expect(await sent(page, 'mark_class_notice_sent')).toEqual([]);
    await page.waitForTimeout(3500); await expect(page.getByText(/nobody was told/)).toBeVisible();
    await page.evaluate(() => { (window as any).__connected = 6; }); await page.clock.setFixedTime(new Date(at(DAY, '13:55'))); await press(page, /^Tell parents/); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible(); await expect(untold(page)).toHaveCount(0); // a parent has connected since: a new message, not the one nobody got
    expect(await page.evaluate(() => new Set((window as any).__said.map((m: any) => m.key)).size)).toBe(2);
  });
  test(`${what}: some parents are connected${db}: it says how many children that covers, and the class is told`, async ({ page }) => { await begin(page, 4); await expect(page.getByText(`${FIRST[what]}Parents of 4 of 6 children were told. Please call the others.`)).toBeVisible(); await expect(untold(page)).toHaveCount(0); });
}
for (const [connected, says] of [[0, 'No parent is connected yet, so nobody got this message. Please call them.'], [1, 'Sent to the parents of 1 of 6 children. Please call the others.'], [6, 'Sent to parents']] as const) test(`broadcast, ${connected} of 6 connected: ${says}`, async ({ page }) => {
  await open(page); await page.evaluate(n => { (window as any).__connected = n; }, connected); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Please bring crayons'); await press(page, 'Approve and send'); await expect(page.getByText(says, { exact: true })).toBeVisible();
});
// How the coach writes the names (QA-DEF-13758, 13759, 13765, 13772). `known`: by child, what was written; the other children nobody answered for.
const spelt = (page: Page, known: Record<string, string> = {}) => page.evaluate(k => { (window as any).__spelt = { scripts: ['devanagari'], said: Object.entries(k).map(([student, written]) => ({ student, script: 'devanagari', written })) }; }, known), early = (page: Page, known: Record<string, string> = {}) => page.addInitScript(k => { (window as any).__spelt = { scripts: ['devanagari'], said: Object.entries(k).map(([student, written]) => ({ student, script: 'devanagari', written })) }; }, known);
const LINE = /^We could not check these names in your language: Aarav, Mira S, Mira K and 3 more\./, NO_CHILD = /^About “कब्बू”: This goes to every family, so it cannot name a child\./;
for (const { sheet, set, show, line } of [
  { sheet: 'message', set: {}, line: true, show: async (page: Page) => { await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('आज सबने अच्छा गाया'); } },
  { sheet: 'cancel', set: {}, line: true, show: async (page: Page) => { await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('हॉल बंद है'); } },
  { sheet: 'tell parents', set: { status: 'cancelled', cancel_reason: 'हॉल बंद है', notice_state: 'not_sent' }, line: true, show: (page: Page) => press(page, /^Tell parents/) },
  { sheet: 'message in English', set: {}, line: false, show: async (page: Page) => { await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Everyone sang well'); } },
]) test(`names that could not be checked are said before a text goes: ${sheet}`, async ({ page }) => {
  const data = week(); Object.assign(data.class_sessions.find(s => s.id === 'mon1')!, set); await early(page); await open(page, { data }); await toClasses(page); await press(page, /, Beginners,/); await show(page);
  await expect(page.getByRole('button', { name: /^(Approve and send|Cancel and tell parents)$/ })).toBeEnabled(); await page.waitForTimeout(200); await expect(page.getByText(LINE)).toHaveCount(line ? 1 : 0);
});
test('move and put back: a class whose own name is in Hindi letters says it too', async ({ page }) => {
  const data = week(); data.batches[0].name = 'सुबह का वर्ग'; Object.assign(data.class_sessions.find(s => s.id === 'wed1')!, { status: 'cancelled', notice_state: 'sent' }); await early(page); await open(page, { data }); await toClasses(page); await press(page, /, सुबह का वर्ग,/);
  await press(page, /^Reschedule/); await page.getByRole('radio', { name: 'Tue 22', exact: true }).click(); await expect(page.getByText(LINE)).toHaveCount(1); await press(page, 'Not now');
  await press(page, /^Wed 23/); await press(page, /, सुबह का वर्ग,/); await press(page, /^Put the class back on/); await expect(page.getByText(LINE)).toHaveCount(1);
});
test('a spelling another phone saved a moment ago stops the cancel before the class is changed, and the word is shown', async ({ page }) => {
  await early(page); await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('कब्बू बीमार है'); await spelt(page, { k3: 'कब्बू' });
  await press(page, 'Cancel and tell parents'); await expect(page.getByText(NO_CHILD)).toBeVisible(); expect(await sent(page, 'cancel_class')).toEqual([]); expect(await sent(page, 'send_batch_announcement')).toEqual([]);
  await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('हॉल बंद है'); await press(page, 'Cancel and tell parents'); await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible();
});
const NOT_READ = 'We could not check the children’s names in your language just now. Please read once more.', STOPPED = 'We could not check the names yet, so nothing was changed. Please try again in a moment.';
for (const how of ['slow', 'fails']) test(`the spellings are not known (${how}): said before the class is changed, and it is not changed; once they are there it is, and parents are told (QA-DEF-13759, 13784)`, async ({ page }) => {
  await page.addInitScript(h => { (window as any).__spelt = h; }, how); await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('हॉल बंद है');
  await expect(page.getByText(NOT_READ, { exact: true })).toBeVisible(); await press(page, 'Cancel and tell parents'); await expect(page.getByText(STOPPED, { exact: true })).toBeVisible(); expect(await sent(page, 'cancel_class')).toEqual([]); expect(await sent(page, 'send_batch_announcement')).toEqual([]);
  if (how === 'slow') await page.evaluate(() => (window as any).__answer()); else await spelt(page); await page.waitForTimeout(100); await press(page, 'Cancel and tell parents'); await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible(); expect(await sent(page, 'cancel_class')).toHaveLength(1);
});
test('words in the letters of the names need no spelling: with the spellings failing the class is cancelled and parents are told', async ({ page }) => {
  await page.addInitScript(() => { (window as any).__spelt = 'fails'; }); await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); await expect(page.getByText(NOT_READ, { exact: true })).toHaveCount(0);
  await press(page, 'Cancel and tell parents'); await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible();
});
for (const [what, go, changes, choose] of [['cancel', /^Cancel the class/, 'cancel_class', 'Cancel and tell parents'], ['move', /^Reschedule/, 'move_class', 'Move and tell parents']] as const) test(`${what}: "Not now" while the names are checked changes nothing and tells nobody (P267 on #889)`, async ({ page }) => {
  await early(page); await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, go); if (what === 'cancel') await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); else await page.getByRole('radio', { name: 'Tue 22', exact: true }).click();
  await page.evaluate(() => { (window as any).__spelt = 'slow'; }); await press(page, choose); await page.waitForTimeout(300); await press(page, 'Not now'); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); await page.evaluate(() => (window as any).__answer()); await page.waitForTimeout(600);
  expect(await sent(page, changes)).toEqual([]); expect(await sent(page, 'send_batch_announcement')).toEqual([]);
});
test('a late answer moves no button of the message sheet, which stands on the lower edge (QA-DEF-13785)', async ({ page }) => {
  await page.addInitScript(() => { (window as any).__spelt = 'slow'; }); await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('आज सबने अच्छा गाया'); await expect(page.getByText(NOT_READ, { exact: true })).toBeVisible();
  const at = async () => Promise.all(['Approve and send', 'Not now'].map(async name => Math.round((await page.getByRole('button', { name, exact: true }).boundingBox())!.y))), before = await at(); await page.evaluate(() => (window as any).__answer()); await expect(page.getByText(LINE)).toBeVisible(); await expect(page.getByText(NOT_READ, { exact: true })).toHaveCount(0); expect(await at()).toEqual(before);
});
test('Classes opened first knows the saved spellings: the name is stopped while it is typed', async ({ page }) => {
  await early(page, { k3: 'कब्बू' }); await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('कब्बू बीमार है'); await expect(page.getByText(NO_CHILD)).toBeVisible();
});
test('only the server knows the name: its refusal shows the word, and a saved reason is left out so parents can be told', async ({ page }) => {
  const data = week(); Object.assign(data.class_sessions.find(s => s.id === 'mon2')!, { status: 'cancelled', cancel_reason: 'कब्बू बीमार है', notice_state: 'not_sent' }); await early(page);
  await open(page, { data, refuse: { send_batch_announcement: '22023 A message to a class cannot name a child. Take the name out.' } }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('कब्बू ने अच्छा गाया'); await spelt(page, { k3: 'कब्बू' });
  await press(page, 'Approve and send'); await expect(page.getByText(NO_CHILD)).toHaveCount(1); await page.getByLabel('Your message', { exact: true }).fill(''); await press(page, 'Not now'); await press(page, /, Intermediate,/); await press(page, /^Tell parents/);
  await expect(page.getByText(`Class update: Intermediate on ${stamp(DAY)} at 5 PM India time is cancelled.`, { exact: true })).toBeVisible(); await page.evaluate(() => { (window as any).__refuse = {}; }); await press(page, 'Approve and send'); await expect(page.getByText('Sent to parents', { exact: true })).toBeVisible();
});
test('how many parents have the message is not known: nobody is said to have been told (QA-DEF-13772)', async ({ page }) => {
  await page.addInitScript(() => { (window as any).__blind = true; }); await open(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); await press(page, 'Cancel and tell parents');
  await expect(page.getByText('Saved, and the message is out. We cannot see how many parents have it. Please call those who do not use the app.')).toBeVisible(); await expect(page.getByText('Parents have been told', { exact: false })).toHaveCount(0);
});
const FULL = '54000 Too many messages to this batch. Try again later.';
test('the class has had its ten messages of this hour: the sheet says so and keeps the words (QA-DEF-13791)', async ({ page }) => {
  await open(page, { refuse: { send_batch_announcement: FULL } }); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Please bring water'); await press(page, 'Approve and send');
  await expect(page.getByText('This class has had too many messages in a short time, so this one was not sent. Please try again later. If it cannot wait, call the parents.', { exact: true })).toBeVisible(); await expect(page.getByLabel('Your message', { exact: true })).toHaveValue('Please bring water');
});
for (const [what, go, yes, saved] of [['cancelled', /^Cancel the class/, 'Cancel and tell parents', 'cancel_class'], ['moved', /^Reschedule/, 'Move and tell parents', 'move_class']] as const) test(`a class ${what} when it has had its ten messages: saved, and the coach reads that parents do not know and why (QA-DEF-13791)`, async ({ page }) => {
  await open(page, { refuse: { send_batch_announcement: FULL } }); await toClasses(page); await press(page, /, Beginners,/); await press(page, go); if (what === 'cancelled') await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); else await page.getByRole('radio', { name: 'Tue 22', exact: true }).click(); await press(page, yes);
  await expect(page.getByText('Saved, but parents have not been told: this class has had too many messages in a short time. Tap the class later to tell them, or call them now', { exact: true })).toBeVisible(); expect(await sent(page, saved)).toHaveLength(1);
});

// V6.6-CHG-51.
test('Provide feedback opens the review of that class; before it has begun, of the last one this group had; with none yet, Feedback as before', async ({ page, browser }) => {
  const review = async (p: Page, name: RegExp) => { await toClasses(p); await press(p, name); await p.getByText('Provide feedback', { exact: true }).click(); };
  await open(page, { now: at('2026-12-21', '17:30') }); await review(page, /, Beginners,/); await expect(page.getByTestId('v6-review-sheet')).toBeVisible(); await expect(page.getByTestId('v6-classes')).toBeVisible();
  const early = await browser.newPage(); await open(early); await review(early, /, Beginners,/); await expect(early.getByTestId('v6-feedback')).toBeVisible(); await expect(early.getByTestId('v6-review-sheet')).toHaveCount(0); await early.close();
});
