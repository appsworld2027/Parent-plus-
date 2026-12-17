// V7 S-42 browser leg (G7 HIGH, P98): a cancelled camp reaches the linked family inside Parent Plus, for that child only.
// Fictional data; the workshop_notices read and the coach link are simulated in the page. Database rules: tests/workshop-notices-parent-db.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

async function loginParent(page: Page) { await page.goto('/parent'); await expect(page.getByText('Welcome to Parent Plus', { exact: true })).toBeVisible(); await page.getByLabel('Email address', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123'); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await expect(page.getByLabel('Your parent name', { exact: true })).toBeVisible(); }
async function family(page: Page) { await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent'); await page.getByLabel('Family name', { exact: true }).fill('Fictional Family'); await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click(); await page.getByRole('button', { name: 'Add my first child', exact: true }).click(); await page.getByLabel('Child name', { exact: true }).fill('Fictional Family Ria'); await page.getByLabel('Birth date (optional)', { exact: true }).fill('2018-04-12'); await page.getByRole('button', { name: 'Save child', exact: true }).click(); await expect(page.getByRole('tab', { name: 'Choose child Fictional Family Ria', exact: true })).toBeVisible(); }

async function setup(page: Page, notices: 'one' | 'none' | 'fail') {
  await parentBackend(page);
  await page.addInitScript(mode => {
    const original = window.fetch.bind(window);
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    (window as any).__noticeReads = [];
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const kids = (JSON.parse(sessionStorage.getItem('__fictional_parent') ?? '{}').children ?? []) as { id: string }[];
      const link = kids.length ? [{ id: 'link-1', academy_id: 'academy-1', student_id: 'student-1', child_id: kids[0].id, active: true, academy_name: 'Fictional Clay Studio', student_name: 'Ria (coach record)' }] : [];
      if (raw.includes('/parent_coach_links') || raw.includes('/rpc/get_parent_coach_connections')) return json(link);
      if (raw.includes('/workshop_notices')) {
        (window as any).__noticeReads.push(raw);
        if (mode === 'fail') return json({ message: 'Fictional failure' }, 500);
        return json(mode === 'one' ? [{ id: 'notice-1', academy_id: 'academy-1', student_id: 'student-1', workshop_id: 'camp-1', kind: 'cancelled', created_at: '2026-12-05T10:00:00Z' }] : []);
      }
      return original(input, init);
    };
  }, notices);
  await loginParent(page); await family(page); await page.reload();
  await expect(page.getByRole('tab', { name: 'Choose child Fictional Family Ria', exact: true })).toBeVisible();
}

test('S-42 B1 the linked family sees "Camp cancelled" in the app with the date and what to do next', async ({ page }) => {
  await setup(page, 'one');
  await expect(page.getByText('Camp cancelled', { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('Fictional Clay Studio cancelled a camp Fictional Family Ria was booked into. Notice from 5 Dec.', { exact: true })).toBeVisible();
  await expect(page.getByText('Message your coach in Parent Plus about any fee you already paid.', { exact: true })).toBeVisible();
  const reads = await page.evaluate(() => (window as any).__noticeReads as string[]);
  expect(reads.some(u => u.includes('student_id=in.%28student-1%29') || u.includes('student_id=in.(student-1)'))).toBe(true);
});
test('S-42 B2 with no notice there is no camp card', async ({ page }) => {
  await setup(page, 'none');
  await page.waitForTimeout(1000);
  await expect(page.getByText('Camp cancelled', { exact: true })).toHaveCount(0);
});
test('S-42 B3 a failed read says so and offers Try again', async ({ page }) => {
  await setup(page, 'fail');
  await expect(page.getByText('Camp notices could not be loaded. Check the connection and try again.', { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
});
