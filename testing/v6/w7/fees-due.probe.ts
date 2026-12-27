// QA-DEF-14012 on the real local services (stack/up.sh): a first fee saved for a later day is not in force before it, and the class can be billed from that day by opening Fees. Fictional names only.
import { expect, test, type Page } from '@playwright/test';
import { b, onboard, sql } from './real';

const EMAIL = `due-${Date.now().toString(36)}@example.test`;
test.use({ actionTimeout: 15_000, timezoneId: 'Asia/Kolkata' });
const quiet = async (page: Page, route: string) => { await expect(page.getByTestId(`v6-${route}`)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const fees = async (page: Page) => { await page.goto('/'); await quiet(page, 'today'); await page.getByRole('button', { name: 'Open menu' }).or(page.getByRole('button', { name: 'Menu' })).first().click(); await b(page, /Fees/).click(); await quiet(page, 'fees'); };

test('a first fee that starts later: nobody owes it before, everybody can be billed from its day', async ({ page }) => {
  test.setTimeout(120_000); await onboard(page, { email: EMAIL, name: 'Meera Joshi', call: 'Meera', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners' });
  await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Students' }).click(); await quiet(page, 'students'); await b(page, /Add students$/).click(); await page.getByLabel('Student names', { exact: true }).fill('Riya\nKabir'); await b(page, 'Add these students').click(); await quiet(page, 'students');
  const [academy, owner, batch] = sql(`select a.id, a.owner_id, b.id from academies a join batches b on b.academy_id=a.id join auth.users u on u.id=a.owner_id where u.email='${EMAIL}'`)[0].split('\t');
  const as = (who: string, call: string) => sql(`begin; set local role authenticated; select set_config('request.jwt.claims','{"sub":"${who}","role":"authenticated"}',true); ${call}; commit`), amount = () => sql(`select monthly_fee_paise from batches where id='${batch}'`)[0];
  as(owner, `select set_fee_plan('${academy}','${batch}',300000,((now() at time zone 'Asia/Kolkata')::date + 1),gen_random_uuid())`);
  await fees(page); await expect(page.getByText(/₹3,000/)).toHaveCount(0); expect(amount()).toBe('0');
  // The day comes.
  sql(`update fee_plan_versions set effective_from = effective_from - 1 where batch_id='${batch}' and effective_from > '2000-01-01'`); expect(amount()).toBe('0');
  await fees(page); await expect(page.getByRole('button', { name: /^Confirm Riya paid ₹3,000/ })).toBeVisible(); await expect(page.getByRole('button', { name: /^Confirm Kabir paid ₹3,000/ })).toBeVisible(); expect(amount()).toBe('300000');
  // Another signed-in person, as a parent is, reads neither the fee nor the plans, and cannot put one in force.
  const stranger = '00000000-0000-4000-8000-00000000dead'; expect(as(stranger, `select count(*) from fee_plan_versions where batch_id='${batch}'`)).toContain('0'); expect(as(stranger, `select count(*) from batches where id='${batch}'`)).toContain('0'); expect(() => as(stranger, `select apply_due_fee_plans('${academy}')`)).toThrow();
});
