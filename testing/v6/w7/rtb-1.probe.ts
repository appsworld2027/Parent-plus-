// Lane RTB: the owner sets up, chooses to be found, corrects the coach type, invites coach, administrator and assistant.
import { test } from '@playwright/test';
import { b, onboard, sql } from './real';
import { S, keep, menu, phone, steps, tab, text, buttons } from './rtb';
test('owner', async ({ browser }) => {
  test.setTimeout(200_000); const p = await phone(browser, { permissions: ['clipboard-read', 'clipboard-write'] }), id = Date.now().toString(36), mail = `rtb-own${id}@example.test`, s = steps(p, 'own'); keep({ id, owner: mail });
  await onboard(p, { email: mail, name: 'Meera Rao', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 3am Beginners, Tue Thu 8pm Advanced' }, async n => { if (n === 'profile' || n === 'academy') { await p.waitForTimeout(300); await p.screenshot({ path: `${S}own-sign-${n}.png` }); console.log('SIGNUP', n, (await text(p)).slice(-300)); } });
  await s('today');
  await s('added', async () => { await b(p, /^Add Students/).click(); await p.getByLabel('Student names').fill('Aarav\nMira S\nKabir'); const r = p.getByRole('radio', { name: /Beginners/ }); if (await r.count()) await r.first().click(); await b(p, 'Add these students').click(); }, 1800);
  console.log('ENROL', sql(`select s.name,b.name from students s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id left join enrolments e on e.student_id=s.id left join batches b on b.id=e.batch_id where u.email='${mail}'`));
  await tab(p, 'Today'); await s('menu', () => b(p, 'Menu').first().click()); await s('settings', () => b(p, /Settings/).last().click());
  await s('type-sheet', () => b(p, /^Coach type/).click()); await s('type-home', () => p.getByRole('radio', { name: /Home tutor/i }).click(), 1500); await s('menu-type', () => b(p, 'Back').first().click());
  await s('settings2', () => b(p, /Settings/).last().click()); await s('found-sheet', () => b(p, /find my academy/i).click()); await s('found-area', () => p.getByLabel(/area/i).last().fill('Indiranagar')); console.log(await buttons(p));
  await s('found-on', () => b(p, /Let coaches find|Turn on|Start|Let them/i).last().click(), 1500); console.log('DISC', sql(`select discoverable,area from academies a join auth.users u on u.id=a.owner_id where u.email='${mail}'`));
  await b(p, 'Back').first().click(); await s('academy', () => b(p, /Academy/).last().click(), 1500);
  await s('link', () => b(p, 'Invite a coach').click(), 1500); keep({ link: /https?:\/\/\S+/.exec(await p.getByTestId('v6-invite-link').innerText())?.[0] ?? '' });
  await s('staff', () => b(p, /Meera Rao/).click(), 2000); await p.screenshot({ path: `${S}own-staff-full.png`, fullPage: true });
  const make = async (name: string, cls?: string) => { await p.getByLabel('Coach name').fill(name); if (cls) await p.getByRole('checkbox', { name: `Class ${cls}` }).click(); await b(p, 'Create invite link').first().click(); const f = p.getByLabel('Invite link', { exact: true }).first(); await f.waitFor(); const v = await f.inputValue(); await b(p, 'Hide link').first().click(); return v; };
  const neha = await make('Neha Iyer', 'Beginners'), rahul = await make('Rahul Das', 'Beginners'), kavya = await make('Kavya Menon'); keep({ neha, rahul, kavya });
  for (const k of ['asst1', 'asst2']) { await p.getByRole('checkbox', { name: 'Batch Beginners' }).last().click(); await b(p, 'Create invite link').last().click(); await p.waitForTimeout(1200); const v = (await p.locator('input').evaluateAll(xs => xs.map(x => (x as HTMLInputElement).value))).find(v => v.includes('assistant_invite')) ?? ''; keep({ [k]: v }); await b(p, 'Hide link').last().click().catch(() => {}); if (await p.getByRole('checkbox', { name: 'Batch Beginners', checked: true }).count()) await p.getByRole('checkbox', { name: 'Batch Beginners' }).last().click(); }
  await s('end');
});
