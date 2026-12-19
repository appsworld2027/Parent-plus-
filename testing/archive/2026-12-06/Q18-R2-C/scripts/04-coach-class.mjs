// Coach: ended class (-60 min) and later class (+120 min) today; attendance Mira present, Kabir absent, Ravi late;
// reviewed feedback shared to Parent for Mira and Kabir; one message to each family.
import { open, snap, save, body, login, BATCH } from './lib.mjs';
const TZ = 'Asia/Kolkata';
function at(off) {
  const d = new Date(Date.now() + off * 60000);
  const f = (dt, o) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hourCycle: 'h23', ...o }).formatToParts(dt).map(x => [x.type, x.value]));
  const p = f(d, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const q = f(new Date(d.getTime() + 45 * 60000), { hour: '2-digit', minute: '2-digit' });
  return { date: `${p.year}-${p.month}-${p.day}`, start: `${p.hour}:${p.minute}`, end: `${q.hour}:${q.minute}` };
}
const { browser, page, diag } = await open();
const notes = [];
const step = process.argv[2] || 'all';
try {
  await login(page, 'coach');
  const ended = at(-60), later = at(120); notes.push({ ended, later });
  if (step === 'all' || step === 'class') {
    await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
    for (const t of [ended, later]) {
      await page.getByRole('button', { name: 'Add a class', exact: true }).click();
      await page.getByLabel('Class batch', { exact: true }).selectOption({ label: BATCH });
      await page.getByLabel('Start date (YYYY-MM-DD)', { exact: true }).fill(t.date);
      await page.getByLabel('Start time (HH:MM, 24 hour)', { exact: true }).fill(t.start);
      await page.getByLabel('End time (HH:MM, 24 hour)', { exact: true }).fill(t.end);
      await page.getByRole('button', { name: 'Save class', exact: true }).click();
      await page.getByRole('button', { name: 'Attendance for ' + BATCH + ' at ' + t.start, exact: true }).waitFor({ timeout: 30000 });
    }
    await page.getByRole('button', { name: 'Attendance for ' + BATCH + ' at ' + ended.start, exact: true }).click();
    await page.getByRole('radio', { name: 'Mira Test: present', exact: true }).click();
    await page.getByRole('radio', { name: 'Kabir Test: absent', exact: true }).click();
    await page.getByRole('radio', { name: 'Ravi Nair: late', exact: true }).click().catch(() => notes.push('no late radio'));
    await page.getByRole('button', { name: 'Save attendance to class', exact: true }).click();
    await page.getByText(/Attendance saved to your class/).first().waitFor({ timeout: 30000 });
    await snap(page, 'parent-attendance-SC-002', '01-coach-saved');
    notes.push('attendance saved');
  }
  if (step === 'all' || step === 'feedback') {
    for (const child of ['Mira Test', 'Kabir Test']) {
      await page.getByRole('tab', { name: /Post/ }).click(); await page.waitForTimeout(1500);
      if (await page.getByRole('button', { name: 'Start a new update', exact: true }).count()) await page.getByRole('button', { name: 'Start a new update', exact: true }).first().click();
      await page.getByLabel('Feedback batch', { exact: true }).selectOption({ label: BATCH });
      await page.getByRole('button', { name: /^One child/ }).first().click().catch(() => notes.push('one-child chip not a button'));
      await page.waitForTimeout(800);
      for (const o of ['Mira Test', 'Kabir Test', 'Ravi Nair']) {
        const sel = await page.getByText(o + ' · selected', { exact: true }).count();
        if ((o === child) !== (sel > 0)) await page.getByText(sel ? o + ' · selected' : o, { exact: true }).first().click();
      }
      await page.getByLabel('Observation text', { exact: true }).fill(`Q43 fictional note: ${child} shaped a clay bowl today.`);
      await page.getByRole('button', { name: 'Save feedback', exact: true }).click();
      await page.getByRole('button', { name: 'Review and share to Parent', exact: true }).first().waitFor({ timeout: 30000 });
      await page.getByRole('button', { name: 'Review and share to Parent', exact: true }).first().click();
      await page.getByRole('checkbox', { name: 'I reviewed the feedback, recipients and media for parents', exact: true }).click();
      await page.getByRole('button', { name: 'Share approved feedback to Parent', exact: true }).click();
      await page.waitForTimeout(5000);
      notes.push(child + ' share: ' + (await page.getByRole('status').allInnerTexts()).join(' / ').slice(0, 200));
    }
  }
  if (step === 'all' || step === 'msg') {
    for (const child of ['Mira Test', 'Kabir Test']) {
      await page.getByRole('tab', { name: 'Students', exact: true }).click();
      await page.getByRole('button', { name: 'View profile for ' + child, exact: true }).click();
      const box = page.getByLabel('Message', { exact: true });
      await box.waitFor({ timeout: 30000 });
      await box.fill(`Q43 fictional coach message for ${child}'s family.`);
      await page.getByRole('button', { name: 'Send message', exact: true }).click();
      await page.getByText(`Q43 fictional coach message for ${child}'s family.`).first().waitFor({ timeout: 30000 });
      notes.push('message sent ' + child);
      await page.getByRole('button', { name: 'Back to students', exact: true }).click().catch(() => {});
    }
  }
} catch (e) { notes.push('ERR ' + String(e).slice(0, 300)); console.log(await body(page)); await snap(page, 'Q43-SETUP', '98-class-fail'); }
console.log(JSON.stringify(notes, null, 1)); save('diag-04-coach.json', { notes, diag }); await browser.close();
