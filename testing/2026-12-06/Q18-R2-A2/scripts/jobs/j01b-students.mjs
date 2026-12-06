import { shot, text, buttons } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs';
export default async function ({ signIn }) {
  const s = await signIn(); const p = s.page; console.log('signin ms', s.signinMs);
  try {
    await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1500);
    for (const st of ['Aarav Test', 'Kiara Test', 'Ria Test']) {
      if (!await p.getByRole('button', { name: 'Add a student', exact: true }).count()) { await p.getByRole('button', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1500); }
      await p.getByRole('button', { name: 'Add a student', exact: true }).click();
      await p.getByLabel('Student name', { exact: true }).fill(st);
      await p.getByLabel('Guardian name', { exact: true }).fill('Fictional Guardian ' + st.split(' ')[0]);
      await p.getByRole('checkbox', { name: 'Clay Q39', exact: true }).click();
      await p.getByRole('button', { name: 'Save student', exact: true }).click();
      await p.getByRole('button', { name: 'View profile for ' + st, exact: true }).waitFor({ timeout: 25000 });
      console.log('added', st); await p.waitForTimeout(1000);
    }
    await shot(p, 'Q39-setup--02-students'); console.log('SETUP OK');
  } catch (e) { console.log('ERROR', String(e).split('\n')[0]); await shot(p, 'Q39-setup--99-error'); console.log((await text(p)).slice(0, 1000)); console.log(await buttons(p)); }
  await s.ctx.close();
}
