import { shot, text, buttons } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs';
export default async function ({ signUp, run }) {
  const s = await signUp(`qa-q34-${run}-coach@example.test`); const p = s.page;
  try {
    await p.getByLabel('Your name', { exact: true }).waitFor({ timeout: 40000 });
    await p.getByLabel('Your name', { exact: true }).fill('Fictional Coach Q39');
    await p.getByLabel('Academy name', { exact: true }).fill(`QA-q34-${run}-Academy`);
    await p.getByRole('button', { name: 'Create my workspace', exact: true }).click();
    await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 40000 });
    await shot(p, 'Q39-setup--01-workspace');
    await p.getByRole('tab', { name: 'Students', exact: true }).click();
    await p.getByRole('button', { name: 'Batches', exact: true }).click();
    await p.getByRole('button', { name: 'Create a batch', exact: true }).click();
    await p.getByLabel('Batch name', { exact: true }).fill('Clay Q39');
    await p.getByLabel('Room or location', { exact: true }).fill('Studio Q39');
    await p.getByLabel('Monthly fee (₹)', { exact: true }).fill('2500');
    await p.getByRole('button', { name: 'Save batch', exact: true }).click();
    await p.getByRole('status').filter({ hasText: 'Batch saved' }).first().waitFor({ timeout: 20000 });
    for (const st of ['Aarav Test', 'Kiara Test', 'Ria Test']) {
      await p.waitForTimeout(1000);
      await p.getByRole('button', { name: 'Add a student', exact: true }).click();
      await p.getByLabel('Student name', { exact: true }).fill(st);
      await p.getByLabel('Guardian name', { exact: true }).fill('Fictional Guardian ' + st.split(' ')[0]);
      await p.getByRole('checkbox', { name: 'Clay Q39', exact: true }).click();
      await p.getByRole('button', { name: 'Save student', exact: true }).click();
      await p.getByRole('button', { name: 'View profile for ' + st, exact: true }).waitFor({ timeout: 25000 });
      console.log('added', st);
    }
    await shot(p, 'Q39-setup--02-students'); console.log('SETUP OK');
  } catch (e) { console.log('ERROR', String(e).split('\n')[0]); await shot(p, 'Q39-setup--99-error'); console.log((await text(p)).slice(0, 1200)); console.log(await buttons(p)); }
  console.log('LOG', s.log); await s.ctx.close();
}
