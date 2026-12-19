export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = [];
  async function toList() { const dc = page.getByRole('button', { name: 'Discard changes' }); if (await dc.count()) { await dc.first().click(); await page.waitForTimeout(1200); } const b = page.getByRole('button', { name: 'Back to students' }); if (await b.count()) { await b.first().click(); await page.waitForTimeout(1500); } const dc2 = page.getByRole('button', { name: 'Discard changes' }); if (await dc2.count()) { await dc2.first().click(); await page.waitForTimeout(1200); } await L.tab(page, 'Students'); }
  async function count() { const m = (await L.text(page)).match(/(\d+) children? · (\d+) batch/); return m ? m[1] : '?'; }
  async function attempt(id, vals, shotName) {
    await toList(); const before = await count();
    await page.getByRole('button', { name: 'Add a student' }).first().click(); await page.waitForTimeout(1500);
    for (const [k, v] of Object.entries(vals)) await page.getByLabel(k, { exact: true }).first().fill(v);
    const cb = page.getByRole('checkbox', { name: /Q40 Clay/ }); if (await cb.count()) await cb.first().check().catch(() => {});
    await page.getByRole('button', { name: 'Save student', exact: true }).click(); await page.waitForTimeout(3500);
    const t = await L.text(page);
    const alerts = await page.getByRole('alert').allInnerTexts().catch(() => []);
    const form = await page.getByRole('button', { name: 'Save student', exact: true }).count();
    const kept = form ? await page.getByLabel(Object.keys(vals)[0], { exact: true }).first().inputValue().catch(() => null) : null;
    let s; if (shotName) s = await L.shot(page, shotName);
    await toList(); const after = await count();
    const r = { id, vals: JSON.stringify(vals).slice(0, 120), stillOnForm: !!form, kept, alerts, msg: t.replace(/.*THE PEOPLE BEHIND YOUR TEACHING \| /, '').slice(0, 300), before, after, shot: s };
    R.push(r); return r;
  }
  const A = (n) => 'a'.repeat(n);
  await attempt('name-empty', { 'Student name': '' }, 'core-roster-scan-X-006--roster-name-empty');
  await attempt('name-spaces', { 'Student name': '     ' }, 'core-roster-X-012--name-spaces');
  await attempt('name-101', { 'Student name': A(101) }, 'core-roster-X-012--name-101');
  await attempt('name-100', { 'Student name': A(100) }, 'core-roster-X-012--name-100');
  await attempt('name-1', { 'Student name': 'a' });
  await attempt('name-hindi', { 'Student name': '  आरव शर्मा  ' }, 'core-roster-scan-X-008--hindi');
  await attempt('name-apos', { 'Student name': "Zoë O'Neil-D’Souza" });
  await attempt('name-script', { 'Student name': '<script>alert(1)</script>' }, 'core-roster-X-012--script');
  await attempt('age--1', { 'Student name': 'Q40 Age neg', 'Age (optional)': '-1' }, 'core-roster-X-016--age-neg');
  await attempt('age-4.5', { 'Student name': 'Q40 Age frac', 'Age (optional)': '4.5' });
  await attempt('age-five', { 'Student name': 'Q40 Age five', 'Age (optional)': 'five' });
  await attempt('age-121', { 'Student name': 'Q40 Age 121', 'Age (optional)': '121' }, 'core-roster-X-016--age-121');
  await attempt('age-120', { 'Student name': 'Q40 Age 120', 'Age (optional)': '120' });
  await attempt('age-0', { 'Student name': 'Q40 Age 0', 'Age (optional)': '0' });
  await attempt('age-1000', { 'Student name': 'Q40 Age 1000', 'Age (optional)': '1000' });
  await attempt('mail-coach01', { 'Student name': 'Q40 Mail bad1', 'Guardian name': 'Asha Test', 'Guardian email': 'coach01' }, 'core-roster-X-019--email-invalid');
  await attempt('mail-at-end', { 'Student name': 'Q40 Mail bad2', 'Guardian name': 'Asha Test', 'Guardian email': 'coach01@' });
  await attempt('mail-space', { 'Student name': 'Q40 Mail bad3', 'Guardian name': 'Asha Test', 'Guardian email': 'coach 01@example.test' });
  await attempt('mail-noLocal', { 'Student name': 'Q40 Mail bad4', 'Guardian name': 'Asha Test', 'Guardian email': '@example.test' });
  await attempt('mail-trim', { 'Student name': 'Q40 Mail trim', 'Guardian name': 'Asha Test', 'Guardian email': '  coach02@example.test  ' }, 'core-roster-X-021--email-trim');
  await attempt('mail-short', { 'Student name': 'Q40 Mail short', 'Guardian name': 'Asha Test', 'Guardian email': 'a@b.co' });
  await attempt('phone-7', { 'Student name': 'Q40 Phone 7', 'Guardian name': 'Asha Test', 'Guardian phone': '+1000000' }, 'core-roster-X-023--phone-7');
  await attempt('phone-abc', { 'Student name': 'Q40 Phone abc', 'Guardian name': 'Asha Test', 'Guardian phone': '+91abcde' });
  await attempt('phone-16', { 'Student name': 'Q40 Phone 16', 'Guardian name': 'Asha Test', 'Guardian phone': '+1000000000000000' });
  await attempt('phone-ok', { 'Student name': 'Q40 Phone ok', 'Guardian name': 'Asha Test', 'Guardian phone': '+910000000001' }, 'core-roster-X-025--phone-ok');
  await attempt('phone-8', { 'Student name': 'Q40 Phone 8', 'Guardian name': 'Asha Test', 'Guardian phone': '+10000000' });
  await attempt('phone-31', { 'Student name': 'Q40 Phone 31', 'Guardian name': 'Asha Test', 'Guardian phone': '+91 0000 0000 0000 0000 0000 000' });
  await toList(); await L.shot(page, 'core-roster-X-038--list-many', true);
  return R;
};
