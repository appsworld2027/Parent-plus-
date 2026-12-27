// Q301c: where the parent in New York finds the cancelled class, and what day and time it names.
import { test } from '@playwright/test';
import { PASS, b } from './real';
import { abroad, act, see, start, when } from './ruw-kit';
test('parent', async ({ browser }) => { const R = process.env.RUN ?? '1', mail = `q301c-newyork-${R}@example.test`; start('2026-12-30', '21:10'); const w = await abroad(browser, 'ny', 'America/New_York'), x = w.page; await x.goto('/parent'); await x.waitForTimeout(1500); const has = b(x, /already have an account|Sign in/); if (await has.count()) await has.first().click(); await x.waitForTimeout(500);
  await act(w, 'sign-in', async () => { await x.getByLabel(/Email/).first().fill(mail); await x.locator('input[type=password]').first().fill(PASS); await x.getByRole('button', { name: /^Sign in/ }).last().click(); }, 4000, 9000); await x.goto('/parent'); await see(w, 'home', 4500, 9000);
  await act(w, 'cancelled', () => x.getByText(/is cancelled/).first().scrollIntoViewIfNeeded(), 500, 300);
  await when('2026-12-29', '07:10'); await act(w, 'class-line', async () => { await x.goto('/parent'); await x.waitForTimeout(4000); await x.getByText(/Tue, 29 Dec/).first().evaluate(e => e.scrollIntoView({ block: 'center' })); }, 800, 300); });
