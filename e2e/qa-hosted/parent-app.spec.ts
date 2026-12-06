// Q10 Lane D: Parent app hands-on QA (QA-PAR-*). Read-only: every request is served by the
// in-browser fixture transport (parentBackend), so the hosted preview gets no backend writes.
// All data is fictional. Each test maps to a docs/product/parent-prd-trace/SCENARIOS.csv id.
// Screenshots: <test_id>--<step>.png in QA_PARENT_SCREENSHOT_DIR; console errors and failed
// requests per test: <test_id>--diagnostics.json next to them.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parentBackend } from '../support/parentBackend';

const shots = process.env.QA_PARENT_SCREENSHOT_DIR || 'qa-results/parent-app/screenshots';
const EMAIL = 'parent@example.test', PASSWORD = 'FictionalParentPassword123';
type Diag = { console: string[]; failed: string[] };
const diags = new WeakMap<Page, Diag>();

async function snap(page: Page, id: string, step: string) {
  await fs.mkdir(shots, { recursive: true });
  await page.screenshot({ path: path.join(shots, `${id}--${step}.png`), fullPage: true, animations: 'disabled' });
}
function watch(page: Page) {
  const d: Diag = { console: [], failed: [] }; diags.set(page, d);
  page.on('console', m => { if (m.type() === 'error') d.console.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => d.console.push(`pageerror: ${String(e).slice(0, 300)}`));
  page.on('requestfailed', r => d.failed.push(`${r.method()} ${r.url().replace(/[?#].*$/, '')} ${r.failure()?.errorText ?? ''}`));
  page.on('response', r => { if (r.status() >= 400) d.failed.push(`${r.status()} ${r.url().replace(/[?#].*$/, '')}`); });
}
test.afterEach(async ({ page }, info) => {
  const id = info.title.split(' ')[0];
  await fs.mkdir(shots, { recursive: true });
  await fs.writeFile(path.join(shots, `${id}--diagnostics.json`), JSON.stringify({ test_id: id, status: info.status, ...(diags.get(page) ?? {}) }, null, 2));
});

/** Optional seed (fictional) written before the fixture reads sessionStorage. */
async function seed(page: Page, data?: { parent?: object; media?: object }) {
  if (data) await page.addInitScript(d => {
    if (!sessionStorage.getItem('__qa_seeded')) {
      sessionStorage.setItem('__qa_seeded', '1');
      if (d.parent) sessionStorage.setItem('__fictional_parent', JSON.stringify(d.parent));
      if (d.media) sessionStorage.setItem('__fictional_media', JSON.stringify(d.media));
    }
  }, data);
}
/** Turns the next sign-in into a wrong-password reply (runs after the fixture wraps fetch). */
async function rejectPassword(page: Page) {
  await page.addInitScript(() => {
    const inner = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.includes('/token')) return new Response(JSON.stringify({ code: 'invalid_credentials', error: 'invalid_grant', msg: 'Invalid login credentials' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      return inner(input, init);
    };
  });
}
async function start(page: Page, opts: { seedData?: { parent?: object; media?: object }; wrongPassword?: boolean } = {}) {
  watch(page); await seed(page, opts.seedData); await parentBackend(page);
  if (opts.wrongPassword) await rejectPassword(page);
  await page.goto('/parent');
  await expect(page.getByText('YOUR FAMILY WORKSPACE', { exact: true })).toBeVisible({ timeout: 20000 });
}
async function signIn(page: Page) {
  await page.getByLabel('Email address', { exact: true }).fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
async function createFamily(page: Page) {
  await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent');
  await page.getByLabel('Family name', { exact: true }).fill('Fictional Family');
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add my first child', exact: true })).toBeVisible({ timeout: 15000 });
}
const FAMILY = { id: '11111111-1111-4111-8111-111111111111', owner_id: 'qa-owner', parent_name: 'Fictional Parent', name: 'Fictional Family', timezone: 'Asia/Kolkata' };
const MIRA = { id: '22222222-2222-4222-8222-222222222222', family_id: FAMILY.id, name: 'Fictional Mira', born_on: '2018-04-12', color: 'mint', archived_at: null };
const KABIR = { id: '33333333-3333-4333-8333-333333333333', family_id: FAMILY.id, name: 'Fictional Kabir', born_on: null, color: 'mint', archived_at: null };
const LINK = { id: '44444444-4444-4444-8444-444444444444', academy_id: 'academy-test', student_id: 'st-qa-mira', child_id: MIRA.id, active: true, academy_name: 'Fictional Test Academy', student_name: 'Fictional Mira' };
const NOTE = 'Fictional reviewed note: Mira shaped a clay bowl on her own.';
const SEEDED = {
  parent: { requests: [], inviteEmails: {}, families: [FAMILY], children: [MIRA, KABIR], moments: [], todos: [], events: [], links: [LINK],
    permissions: [{ link_id: LINK.id, allow_photos: false, allow_videos: false, allow_parent_sharing: false, source: 'parent_account', recorded_at: '2026-12-01T10:00:00Z' }],
    invites: {}, loseMoment: false, missing: false, writes: [] },
  media: { consents: [], media: [], handoffs: [{ id: '55555555-5555-4555-8555-555555555555', student_id: LINK.student_id, observation_revision: 1, observation_id: 'obs-qa', media_ids: [], snapshot: { note: NOTE, student_id: LINK.student_id }, state: 'available_to_parent' }], requests: {}, uploads: [], loseFinish: false, loseQueue: false, missing: false },
};
async function seededHome(page: Page) {
  await start(page, { seedData: SEEDED }); await signIn(page);
  await expect(page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true })).toBeVisible({ timeout: 20000 });
}

// parent-prd-trace-X-001 (P1.1 sign in path offered)
test('QA-PAR-001 sign-in happy path reaches family setup', async ({ page }) => {
  await start(page); await snap(page, 'QA-PAR-001', '01-signin');
  await expect(page.getByRole('button', { name: 'Create an account', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Forgot password?', exact: true })).toBeVisible();
  await signIn(page);
  await expect(page.getByLabel('Your parent name', { exact: true })).toBeVisible({ timeout: 20000 });
  await snap(page, 'QA-PAR-001', '02-family-setup');
});

// parent-prd-trace-X-005 (P1.1 failure/recovery)
test('QA-PAR-002 wrong password shows a plain error and stays on sign-in', async ({ page }) => {
  await start(page, { wrongPassword: true }); await signIn(page);
  const alert = page.getByRole('alert').first();
  await expect(alert).toBeVisible({ timeout: 15000 });
  await expect(alert).not.toContainText('invalid_grant');
  await expect(page.getByLabel('Your parent name', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  await snap(page, 'QA-PAR-002', '01-wrong-password');
});

// parent-prd-trace-X-007 (P1.1 boundary: empty fields)
test('QA-PAR-003 empty sign-in fields are refused with a field message', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter a valid email address.').first()).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill(EMAIL);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByLabel('Your parent name', { exact: true })).toHaveCount(0);
  await snap(page, 'QA-PAR-003', '01-empty-fields');
});

// parent-prd-trace-X-003 / X-007 (P1.1 account creation validation)
test('QA-PAR-004 signup refuses invalid email, short and mismatched passwords', async ({ page }) => {
  watch(page); await parentBackend(page); await page.goto('/parent/signup');
  const create = page.getByRole('button', { name: 'Create account', exact: true });
  await expect(create).toBeVisible({ timeout: 20000 });
  await create.click();
  await expect(page.getByText('Enter a valid email address.').first()).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByLabel('Confirm password', { exact: true }).fill('short');
  await create.click(); await snap(page, 'QA-PAR-004', '01-short-password');
  await expect(page.getByText(/15 characters/).first()).toBeVisible();
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password', { exact: true }).fill(PASSWORD + 'x');
  await create.click(); await snap(page, 'QA-PAR-004', '02-mismatch');
  await expect(page.getByRole('alert').first()).toBeVisible();
  expect(await page.evaluate(() => window.__coachFixture.calls.filter(c => c.endsWith('/signup')).length)).toBe(0);
});

// parent-prd-trace-X-017 (P1.4 workspace set-up)
test('QA-PAR-005 create family workspace', async ({ page }) => {
  await start(page); await signIn(page); await createFamily(page);
  await expect(page.getByRole('status').first()).toContainText('Your private family workspace is ready');
  await snap(page, 'QA-PAR-005', '01-workspace-ready');
});

// parent-prd-trace-X-036 (P2.2 family summary: first child)
test('QA-PAR-006 add first child, refusing an empty name', async ({ page }) => {
  await start(page); await signIn(page); await createFamily(page);
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await page.getByRole('button', { name: 'Save child', exact: true }).click();
  await expect(page.getByText('Enter a child name, up to 100 characters.').first()).toBeVisible();
  expect(await page.evaluate(() => window.__parentFixture.children.length)).toBe(0);
  await snap(page, 'QA-PAR-006', '01-empty-name');
  await page.getByLabel('Child name', { exact: true }).fill('Fictional Mira');
  await page.getByRole('button', { name: 'Save child', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true })).toBeVisible({ timeout: 15000 });
  await snap(page, 'QA-PAR-006', '02-child-saved');
});

// parent-prd-trace-X-042 (P2.2 boundary). Validation error must not offer "Retry family connection".
test('QA-PAR-007 empty child name error offers no misleading connection retry', async ({ page }) => {
  test.fail(true, 'QA-DEF-601: child-name validation alert shows "Retry family connection"');
  await start(page); await signIn(page); await createFamily(page);
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await page.getByRole('button', { name: 'Save child', exact: true }).click();
  await expect(page.getByText('Enter a child name, up to 100 characters.').first()).toBeVisible();
  await snap(page, 'QA-PAR-007', '01-retry-shown');
  await expect(page.getByRole('button', { name: 'Retry family connection', exact: true })).toHaveCount(0, { timeout: 3000 });
});

// parent-prd-trace-X-041 (P2.2 accessibility/reach at desktop size)
test('QA-PAR-008 Save child is reachable at 1280x800', async ({ page }) => {
  test.fail(true, 'QA-DEF-502: Save child can sit off-screen at 1280x800');
  await page.setViewportSize({ width: 1280, height: 800 });
  await start(page); await signIn(page); await createFamily(page);
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await page.getByLabel('Child name', { exact: true }).fill('Fictional Mira');
  const save = page.getByRole('button', { name: 'Save child', exact: true });
  await snap(page, 'QA-PAR-008', '01-sheet-1280');
  await expect(save).toBeInViewport({ timeout: 5000 });
  await save.click({ timeout: 5000 });
  await expect(page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true })).toBeVisible({ timeout: 10000 });
});

// parent-prd-trace-X-028 / X-036 (P2.1, P2.2 Home summary)
test('QA-PAR-009 Home shows week summary, plans and to-dos', async ({ page }) => {
  await seededHome(page);
  for (const t of ['Together mins', 'Open to-dos', 'Coming up', 'Family to-dos']) await expect(page.getByText(t, { exact: true }).first()).toBeVisible();
  await snap(page, 'QA-PAR-009', '01-home');
});

// parent-prd-trace-X-071 (P4.1/P6.1 Explore tools)
test('QA-PAR-010 Explore lists family tools and connected coach', async ({ page }) => {
  await seededHome(page);
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  for (const b of ['Connect a coach', 'Add a family plan', 'Add a reminder', 'Save a family memory']) await expect(page.getByRole('button', { name: b, exact: true })).toBeVisible();
  await expect(page.getByText('Fictional Test Academy').first()).toBeVisible();
  await snap(page, 'QA-PAR-010', '01-explore');
});

// parent-prd-trace-X-017 / X-018 (P1.4 child switching, data isolation per child)
test('QA-PAR-011 child switcher changes the selected child', async ({ page }) => {
  await seededHome(page);
  const kabir = page.getByRole('tab', { name: 'Choose child Fictional Kabir', exact: true });
  await kabir.click(); await expect(kabir).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(NOTE)).toHaveCount(0);
  await snap(page, 'QA-PAR-011', '01-kabir');
  const mira = page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true });
  await mira.click(); await expect(mira).toHaveAttribute('aria-selected', 'true');
  await snap(page, 'QA-PAR-011', '02-mira');
});

// parent-prd-trace-X-141 (P7.2 coach observations reach the parent)
test('QA-PAR-012 reviewed coach feedback shows for the linked child only', async ({ page }) => {
  await seededHome(page);
  await page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true }).click();
  await expect(page.getByText(NOTE).first()).toBeVisible({ timeout: 15000 });
  await page.getByText(NOTE).first().scrollIntoViewIfNeeded(); await snap(page, 'QA-PAR-012', '01-feedback');
});

// parent-prd-trace-X-009 (P1.2 session management: sign-out)
test('QA-PAR-013 sign-out returns to sign-in and reload stays signed out', async ({ page }) => {
  await seededHome(page);
  await page.getByRole('button', { name: 'My family setup', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  const confirm = page.getByRole('button', { name: /^Sign out$/ }).last();
  if (await page.getByText('YOUR FAMILY WORKSPACE', { exact: true }).count() === 0 && await confirm.isVisible().catch(() => false)) await confirm.click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible({ timeout: 15000 });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible({ timeout: 20000 });
  await expect(page.getByText(NOTE)).toHaveCount(0);
  await snap(page, 'QA-PAR-013', '01-signed-out');
});
