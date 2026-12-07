// Fresh account after the usage-limit stop: academy, batch, 3 children, classes used by j07-j11.
import { shot, text, toClasses, BASE } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs?v=2';
export default async function ({ signUp, run }) {
  const s = await signUp(`qa-q34-${run}-coach@example.test`); const p = s.page;
  try {
    await p.getByLabel('Your name', { exact: true }).waitFor({ timeout: 40000 });
    await p.getByLabel('Your name', { exact: true }).fill('Fictional Coach Q39');
    await p.getByLabel('Academy name', { exact: true }).fill(`QA-q34-${run}-Academy`);
    await p.getByRole('button', { name: 'Create my workspace', exact: true }).click();
    await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 40000 });
    await p.getByRole('tab', { name: 'Students', exact: true }).click();
    await p.getByRole('button', { name: 'Batches', exact: true }).click();
    await p.getByRole('button', { name: 'Create a batch', exact: true }).click();
    await p.getByLabel('Batch name', { exact: true }).fill('Clay Q39');
    await p.getByLabel('Room or location', { exact: true }).fill('Studio Q39');
    await p.getByLabel('Monthly fee (₹)', { exact: true }).fill('2500');
    await p.getByRole('button', { name: 'Save batch', exact: true }).click();
    await p.getByRole('status').filter({ hasText: 'Batch saved' }).first().waitFor({ timeout: 20000 });
    await p.waitForTimeout(1000);
    for (const st of ['Aarav Test', 'Kiara Test', 'Ria Test']) {
      if (!await p.getByRole('button', { name: 'Add a student', exact: true }).count()) { await p.getByRole('button', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1500); }
      await p.getByRole('button', { name: 'Add a student', exact: true }).click();
      await p.getByLabel('Student name', { exact: true }).fill(st);
      await p.getByLabel('Guardian name', { exact: true }).fill('Fictional Guardian ' + st.split(' ')[0]);
      await p.getByRole('checkbox', { name: 'Clay Q39', exact: true }).click();
      await p.getByRole('button', { name: 'Save student', exact: true }).click();
      await p.getByRole('button', { name: 'View profile for ' + st, exact: true }).waitFor({ timeout: 25000 }); await p.waitForTimeout(800);
    }
    console.log('STUDENTS OK');
    for (const [d, st, en] of [['2026-12-06', '10:00', '11:00'], ['2026-12-06', '12:00', '13:00'], ['2026-12-06', '14:00', '15:00'], ['2026-12-13', '17:00', '18:00'], ['2026-12-19', '17:00', '18:00'], ['2026-12-20', '17:00', '18:00'], ['2026-12-29', '16:30', '17:30'], ['2100-12-31', '16:30', '17:30'], ['2000-01-01', '16:30', '17:30'], ['2028-02-29', '16:30', '17:30']]) {
      await p.goto(BASE); await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(1200);
      await toClasses(p); await p.getByRole('button', { name: 'Add a class' }).click(); await p.getByLabel('Start date (YYYY-MM-DD)').waitFor();
      await p.getByLabel('Start date (YYYY-MM-DD)', { exact: true }).fill(d); await p.getByLabel('Start time (HH:MM, 24 hour)', { exact: true }).fill(st); await p.getByLabel('End time (HH:MM, 24 hour)', { exact: true }).fill(en);
      await p.getByRole('button', { name: 'Save class' }).click(); await p.getByText(/Class saved|could not|must|Enter/).first().waitFor({ timeout: 20000 }).catch(() => {});
      console.log('CLASS', d, st, ((await text(p)).match(/[^\n]*(Class saved|could not|must|Enter)[^\n]*/) || [''])[0]);
    }
    await shot(p, 'Q39-setup-r2e--01-classes');
  } catch (e) { console.log('ERROR', String(e).split('\n')[0]); await shot(p, 'Q39-setup-r2e--99-error'); console.log((await text(p)).slice(0, 800)); }
  await s.ctx.close();
}
