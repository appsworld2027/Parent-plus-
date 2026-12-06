// Q21 Lane C (6 Dec 2026): pins for Parent app defects found hands-on against parentplus-dev on 605aba0f.
// Read-only: every request is answered by the in-browser fixture transport (parentBackend), so the preview gets
// no backend writes. Fictional data only. Known defects are pinned with test.fail and their QA-DEF id.
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parentBackend } from '../support/parentBackend';

const shots = process.env.QA_PARENT_SCREENSHOT_DIR || 'qa-results/q21/screenshots';
const EMAIL = 'parent@example.test', PASSWORD = 'FictionalParentPassword123';
const FAMILY = { id: '11111111-1111-4111-8111-111111111111', owner_id: 'qa-owner', parent_name: 'Fictional Parent', name: 'Fictional Family', timezone: 'Asia/Kolkata' };
const MIRA = { id: '22222222-2222-4222-8222-222222222222', family_id: FAMILY.id, name: 'Fictional Mira', born_on: null, color: 'mint', archived_at: null };
const SEED = { requests: [], inviteEmails: {}, families: [FAMILY], children: [MIRA], moments: [], todos: [], events: [], links: [], permissions: [], invites: {}, loseMoment: false, missing: false, writes: [] };

async function snap(page: Page, id: string, step: string) {
  await fs.mkdir(shots, { recursive: true });
  await page.screenshot({ path: path.join(shots, `${id}--${step}.png`), fullPage: true, animations: 'disabled' });
}
/** Seeds an existing family and, optionally, makes the feedback feed answer 503 (runs after the fixture wraps fetch). */
async function start(page: Page, opts: { seeded?: boolean; failFeed?: boolean } = {}) {
  if (opts.seeded) await page.addInitScript(d => { if (!sessionStorage.getItem('__qa_seeded')) { sessionStorage.setItem('__qa_seeded', '1'); sessionStorage.setItem('__fictional_parent', JSON.stringify(d)); } }, SEED);
  await parentBackend(page);
  if (opts.failFeed) await page.addInitScript(() => {
    const inner = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.includes('/parent_feedback_feed')) return new Response(JSON.stringify({ message: 'QA forced 503' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
      return inner(input, init);
    };
  });
  await page.goto('/parent');
  await expect(page.getByText('YOUR FAMILY WORKSPACE', { exact: true })).toBeVisible({ timeout: 20000 });
  await page.getByLabel('Email address', { exact: true }).fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

// Control for QA-DEF-2101: with the feed answering, an existing family opens on its child, not on the setup form.
test('Q21-PIN-01 control: existing family opens Home on its child', async ({ page }) => {
  await start(page, { seeded: true });
  await expect(page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true })).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('button', { name: 'Create my family workspace', exact: true })).toHaveCount(0);
  await snap(page, 'Q21-PIN-01', '01-home');
});

// parent-prd-trace-X-038 / core-parent-workspace-X-017: a failed load must never look like a brand-new account.
test('QA-DEF-2101 feedback feed failure shows the create-family form to an existing family', async ({ page }) => {
  test.fail(true, 'QA-DEF-2101: when parent_feedback_feed fails, Parent shows "Your family, your space" (create family) instead of the family with a retry');
  await start(page, { seeded: true, failFeed: true });
  await page.waitForTimeout(8000);
  await snap(page, 'QA-DEF-2101', '01-feed-503');
  await expect(page.getByRole('button', { name: 'Create my family workspace', exact: true })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true })).toBeVisible({ timeout: 5000 });
});

// QA-DEF-601 extension: a plain validation error (empty family form) must not offer a connection retry.
test('QA-DEF-601 empty family form error offers no "Retry family connection"', async ({ page }) => {
  test.fail(true, 'QA-DEF-601: validation alerts on Parent forms also show "Retry family connection"');
  await start(page);
  await expect(page.getByLabel('Your parent name', { exact: true })).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await expect(page.getByText('Enter your name and a family name.').first()).toBeVisible();
  await snap(page, 'QA-DEF-601', '02-empty-family-form');
  await expect(page.getByRole('button', { name: 'Retry family connection', exact: true })).toHaveCount(0, { timeout: 3000 });
});
