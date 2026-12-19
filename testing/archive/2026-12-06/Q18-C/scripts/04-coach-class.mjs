// Q21: coach creates an ended class (-60 min) and a later class (+120 min) today, marks Mira present / Kabir absent,
// writes class feedback, shares it to Parent, and messages each family.
import { open, snap, BASE, save } from './lib.mjs';
import { STATE, dump, BATCH, login } from './common.mjs';
const TZ = 'Asia/Kolkata';
function at(off) {
  const d = new Date(Date.now() + off * 60000);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  const e = new Date(d.getTime() + 45 * 60000);
  const q = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(e).map(x => [x.type, x.value]));
  const dl = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(d).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, start: `${p.hour}:${p.minute}`, end: `${q.hour}:${q.minute}`, dayLabel: `${dl.weekday}, ${dl.day} ${dl.month}` };
}
const step = process.argv[2] || 'all';
const { browser, ctx, page, diag } = await open();
const notes = [];
async function addClass(t) {
  await page.getByRole('button', { name: 'Add a class', exact: true }).click();
  await page.getByLabel('Class batch', { exact: true }).selectOption({ label: BATCH });
  await page.getByLabel('Start date (YYYY-MM-DD)', { exact: true }).fill(t.date);
  await page.getByLabel('Start time (HH:MM, 24 hour)', { exact: true }).fill(t.start);
  await page.getByLabel('End time (HH:MM, 24 hour)', { exact: true }).fill(t.end);
  await page.getByRole('button', { name: 'Save class', exact: true }).click();
  await page.getByRole('button', { name: 'Attendance for ' + BATCH + ' at ' + t.start, exact: true }).waitFor({ timeout: 30000 });
}
try {
  await login(page, BASE, 'coach');
  const ended = at(-60), later = at(120);
  notes.push({ ended, later });
  if (step === 'all' || step === 'class') {
    await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
    await addClass(ended); await addClass(later);
    await snap(page, 'p-attendance-coach', '01-classes');
    await page.getByRole('button', { name: 'Attendance for ' + BATCH + ' at ' + ended.start, exact: true }).click();
    await page.getByRole('radio', { name: 'Mira Test: present', exact: true }).click();
    await page.getByRole('radio', { name: 'Kabir Test: absent', exact: true }).click();
    await page.getByRole('button', { name: 'Save attendance to class', exact: true }).click();
    await page.getByText(/Attendance saved to your class/).first().waitFor({ timeout: 30000 });
    await snap(page, 'p-attendance-coach', '02-attendance-saved');
    notes.push('attendance saved');
    await page.getByRole('button', { name: 'Write feedback for this class', exact: true }).click();
    await page.waitForTimeout(1500); await dump(page, 'feedback form');
  }
  console.log(JSON.stringify(notes));
} catch (e) { console.log('ERR', String(e).slice(0, 400)); await dump(page, 'fail'); await snap(page, 'Q21-COACH', '98-fail'); }
save('diag-04-coach.json', { notes, diag });
await browser.close();
