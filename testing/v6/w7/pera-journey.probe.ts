// W7 lane PERA: the independent coach's whole journey in one sitting, on the real local services.
import { test } from '@playwright/test';
import { b, classNow, dump, onboard, signIn, sql, watch } from './real';
test('independent coach, one go', async ({ page }) => {
  test.setTimeout(420_000);
  const log = watch(page), email = `pera1${Date.now().toString(36)}@example.test`; console.log('EMAIL', email);
  const d = (x: string, w?: number) => dump(page, `pera1-${x}`, w);
  const step = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).slice(0, 300)); } await d(name); if (log.length) console.log('   E:', [...new Set(log.splice(0))].join(' || ')); };
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', subjects: ['Drawing & Art'], week: 'Mon Wed Fri 9pm Beginners, Tue Thu 9pm Advanced' }, async n => {
    await d(`0-${n}`, 300);
    if (n === 'personalise') { const r = page.getByRole('radio'); console.log('RADIOS', (await r.evaluateAll(x => x.map(e => `${e.getAttribute('aria-label') || e.textContent}:${e.getAttribute('aria-checked')}`))).join(' | ')); await page.getByRole('radio', { name: /^Sketchbook/ }).click(); await page.waitForTimeout(500); await d('0-personalise-changed'); }
  });
  await d('1-today');
  await step('2-names', async () => { await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Aarav\nMira\nMira\nKabir'); await b(page, 'Add these students').click(); await page.waitForTimeout(1200); });
  await step('3-today5', () => b(page, /Today$/).last().click());
  await step('4-roadmap', () => page.getByText('Pick a course for these classes').click());
  await step('5-course', async () => { await b(page, /Use this course/).click(); await b(page, 'Approve and use it').click(); await page.waitForTimeout(900); });
  for (const [i, n, c] of [[0, 'Aarav', 'Beginners'], [0, 'Mira', 'Beginners'], [1, 'Mira', 'Beginners'], [0, 'Kabir', 'Advanced']] as const) { await b(page, /Students$/).last().click(); await page.waitForTimeout(500); await page.getByText(n, { exact: true }).nth(i).click(); await b(page, 'Add to a class').click(); await b(page, new RegExp('^' + c)).click(); await page.waitForTimeout(900); }
  await step('6-students', () => b(page, /Students$/).last().click());
  await step('7-today7', () => b(page, /Today$/).last().click());
  await step('8-plan', () => b(page, 'Next class, open plan').click());
  await step('9-prep', () => page.getByText('Make it your own', { exact: true }).last().click());
  await step('10-prep-saved', async () => { await page.getByRole('textbox').first().fill('Draw your own kite, then colour it.'); await b(page, 'Save my plan').click(); await page.waitForTimeout(900); });
  // the class is due now (its hour is moved, nothing else); the app is opened again, as after a break
  console.log('NOW', classNow(email, 1).join()); await page.goto('/'); await page.getByTestId('v6-today').waitFor({ timeout: 10000 });
  await step('11-classes', () => b(page, /Classes$/).last().click());
  await step('12-class', () => b(page, /^Open Beginners/).first().click());
  await step('13-start', async () => { await b(page, /Start class|Back to the class/).first().click(); await page.waitForTimeout(900); });
  await step('14-att', () => b(page, /Mark attendance/).click());
  await step('15-marked', async () => { const p = b(page, 'Present'), a = b(page, 'Absent'); await p.nth(0).click(); await p.nth(1).click(); await a.nth(2).click(); });
  await step('16-done', async () => { await b(page, 'Done').click(); await page.waitForTimeout(1200); });
  await step('17-end', async () => { await b(page, 'End class').click(); await page.waitForTimeout(1500); });
  await step('18-feedback', () => page.getByText('Share how it went').click());
  await step('19-group', async () => { await b(page, /^Colour mixing/).click(); await b(page, 'Steady').click(); await b(page, 'Effort: Good').click(); await b(page, 'Preview message').click(); });
  const obs = () => sql(`select o.audience, o.status, o.note, coalesce(string_agg(s.name||':'||right(s.id::text,4), ',' order by s.id),'') from observations o join auth.users u on u.id=o.author_id left join observation_recipients r on r.observation_id=o.id left join students s on s.id=r.student_id where u.email='${email}' group by o.id order by o.created_at`).join('\n     ');
  console.log('BEFORE APPROVE', obs() || 'nothing saved');
  await step('20-sent', async () => { await b(page, 'Approve and send').click(); await page.getByTestId('v6-sent').waitFor({ timeout: 8000 }); await page.screenshot({ path: `${process.env.W7_SHOTS}pera1-20-party.png` }); });
  await step('21-parent-view', () => page.getByText('Parent Plus view').click());
  await step('22-today', async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await page.waitForTimeout(1000); });
  await step('23-child', async () => { await b(page, /Feedback$/).last().click(); await b(page, 'Aarav').click(); await b(page, /^Focus/).click(); await b(page, 'Growing').click(); await page.getByLabel(/Milestone/).fill('Drew a kite on his own'); await b(page, 'Preview message').click(); });
  await step('24-child-sent', async () => { await b(page, 'Approve and send').click(); await page.getByTestId('v6-sent').waitFor({ timeout: 8000 }); });
  await step('25-today', () => b(page, 'Back to Today').click());
  await step('26-aarav', async () => { await b(page, /Students$/).last().click(); await page.waitForTimeout(500); await page.getByText('Aarav', { exact: true }).first().click(); });
  console.log('OBS', obs());
  console.log('ATT', sql(`select s.name, t.status from attendance t join students s on s.id=t.student_id join academies a on a.id=t.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}'`).join(' | '));
  await step('27-settings', async () => { await b(page, /Today$/).last().click(); await b(page, 'Menu').click(); await b(page, /Settings/).click(); });
  await step('28-out', async () => { await b(page, 'Sign out').click(); await page.getByTestId('v6-welcome').waitFor({ timeout: 8000 }); });
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await d('29-back', 1500);
  await step('30-classes', () => b(page, /Classes$/).last().click());
  await step('31-class', () => b(page, /^Open Beginners/).first().click());
  await step('32-prep', () => page.getByText('Make it your own', { exact: true }).last().click());
  console.log('OWN PLAN KEPT', await page.getByRole('textbox').first().inputValue().catch(() => 'no field'));
  await step('33-students', () => b(page, /Students$/).last().click());
  await step('34-roadmap', async () => { await b(page, /Today$/).last().click(); await page.getByRole('button', { name: /(Open|Explore) →/ }).last().click(); });
});
