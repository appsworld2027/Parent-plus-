// S-46 browser journeys (CP-A4, rule 10): unsent drafts stay locked to their coach for 7 days; sign out of this device warns; sign out everywhere asks to confirm (M19).
// Oracle: docs/product/coach-plus-pm-pack/05-scenarios.md S-46, 08-rules-states-data.md rule 10, prototype v4 A.signout / A.expire / M19. App driven only through its UI
// with the fictional fixture transport (e2e/support/backend.ts). Coach B is a second fictional account served by a small wrapper over that transport. page.clock.setFixedTime moves Date only.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../../e2e/support/backend';

const M19 = 'Sign out of all devices? You will need to sign in again everywhere. Unsent drafts on this device will be removed.';
const WARNING_TITLE = 'Remove unsent device drafts and sign out?';
const UNSENT_LINE = '1 unsent attendance draft';
const A_EMAIL = 'coach@example.test', A_PASSWORD = 'fictional-password';
const B_EMAIL = 'second@example.test', B_PASSWORD = 'second fictional coach password';
const B_ID = '00000000-0000-0000-0000-000000000002';
const CLASS_BUTTON = 'Attendance for Fictional Clay Class at 16:00';
const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.parse('2026-12-10T05:00:00.000Z');
const RESUME = (page: Page) => page.getByRole('button', { name: 'Resume attendance draft', exact: true });

async function start(page: Page) {
  await page.clock.setFixedTime(T0);
  await backend(page, { academy: true, readyClass: true });
  // Coach B: a second fictional account on the same fixture transport. B owns an empty academy; every B data request answers empty.
  await page.addInitScript(({ bId, bEmail }) => {
    const inner = window.fetch.bind(window);
    const json = (data: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'X-Supabase-Api-Version': '2024-01-01' } });
    const part = (v: object) => btoa(JSON.stringify(v)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    const user = { id: bId, email: bEmail, aud: 'authenticated', role: 'authenticated', email_confirmed_at: '2026-01-01T00:00:00Z', created_at: '2026-01-01T00:00:00Z', app_metadata: {}, user_metadata: {}, identities: [] };
    const subOf = (init?: RequestInit, input?: RequestInfo | URL) => {
      const bearer = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined)).get('Authorization') ?? '';
      try { return JSON.parse(atob(bearer.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub as string; } catch { return ''; }
    };
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      let body: { email?: string } = {}; try { body = init?.body ? JSON.parse(String(init.body)) : {}; } catch { /* not JSON */ }
      if (url.pathname.endsWith('/token') && String(body.email ?? '').toLowerCase() === bEmail) {
        const exp = Math.floor(Date.now() / 1000) + 3600;
        return json({ token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'fictional-refresh-b', user,
          access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: bId, exp })}.fictional_signature` });
      }
      if (subOf(init, input) === bId) {
        if (url.pathname.endsWith('/auth/v1/user')) return json(user);
        if (url.pathname.endsWith('/logout')) return json(null, 204);
        if (url.pathname.endsWith('/academies')) return json([{ id: 'academy-second', name: 'Fictional Second Academy', timezone: 'Asia/Kolkata', currency: 'INR' }]);
        if (url.pathname.endsWith('/rpc/coach_home_ready')) return json(true);   // B is an existing coach: past the 21 Dec Home gate
        if (url.pathname.includes('/rest/v1/')) return json(url.pathname.includes('/rpc/') ? null : []);
      }
      return inner(input, init);
    };
  }, { bId: B_ID, bEmail: B_EMAIL });
}
async function signIn(page: Page, email: string, password: string) {
  if (!(await page.getByRole('textbox', { name: 'Email address' }).isVisible().catch(() => false))) await page.goto('/');
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Students', exact: true })).toBeVisible();
}
async function makeAttendanceDraft(page: Page) {
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: CLASS_BUTTON, exact: true }).click();
  await page.getByRole('button', { name: 'Mark all present', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Draft saved on this device');
}
async function openSupport(page: Page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and account', exact: true }).click();
}
async function openSettings(page: Page) {
  await openSupport(page);
  await page.getByRole('button', { name: /^(Open )?settings$/i }).first().click();
  await expect(page.getByRole('heading', { name: /settings/i }).first()).toBeVisible();
}
// FB16 UX (17 Dec): plain Sign out is only at the pinned foot of the menu root.
const signOutHere = async (page: Page) => { await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'Sign out', exact: true }).first().click(); };
const welcome = (page: Page) => page.getByRole('heading', { name: 'Welcome back.', exact: true });
const sessionKeys = (page: Page) => page.evaluate(() => [...Object.keys(sessionStorage), ...Object.keys(localStorage)].filter(k => k.includes('auth-token') && !k.includes('code-verifier')));
// The session ends without the coach choosing to sign out (expiry): the stored login is gone, device drafts stay.
async function endSessionAndSetDay(page: Page, days: number, extraMs = 0) {
  await page.evaluate(() => { for (const k of Object.keys(sessionStorage)) if (k.includes('auth-token')) sessionStorage.removeItem(k); });
  await page.clock.setFixedTime(T0 + days * DAY + extraMs);
  await page.reload();
  await expect(welcome(page)).toBeVisible();
  expect(await sessionKeys(page)).toEqual([]);
}
async function coachADraftThenSessionEnds(page: Page) {
  await start(page); await page.goto('/'); await signIn(page, A_EMAIL, A_PASSWORD); await makeAttendanceDraft(page);
}
async function returnAsA(page: Page) {
  await signIn(page, A_EMAIL, A_PASSWORD);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
}

test('S-46 B1 sign out of this device with one unsent attendance draft warns and lists "1 unsent attendance draft"', async ({ page }) => {
  await coachADraftThenSessionEnds(page);
  await signOutHere(page);
  await expect(page.getByText(WARNING_TITLE, { exact: true })).toBeVisible();
  await expect(page.getByText(UNSENT_LINE, { exact: false })).toBeVisible();
  await expect(page.getByText('Unsent on this device: 1 unsent attendance draft.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Keep editing', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove drafts and sign out', exact: true })).toBeVisible();
  await expect(welcome(page)).toHaveCount(0);
});

test('S-46 B2 cancelling the warning ("Keep editing") changes nothing: still signed in, session and draft kept', async ({ page }) => {
  await coachADraftThenSessionEnds(page);
  const before = await sessionKeys(page); expect(before.length).toBeGreaterThan(0);
  await signOutHere(page);
  await page.getByRole('button', { name: 'Keep editing', exact: true }).click();
  await expect(page.getByText(WARNING_TITLE, { exact: true })).toHaveCount(0);
  await expect(welcome(page)).toHaveCount(0);
  expect(await sessionKeys(page)).toEqual(before);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Students', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await expect(RESUME(page)).toBeVisible();
});

test('S-46 B3 with no unsent items there is no warning: sign out goes straight to the welcome screen', async ({ page }) => {
  await start(page); await page.goto('/'); await signIn(page, A_EMAIL, A_PASSWORD);
  await signOutHere(page);
  await expect(welcome(page)).toBeVisible();
  await expect(page.getByText(WARNING_TITLE, { exact: true })).toHaveCount(0);
  await expect(page.getByText(UNSENT_LINE, { exact: false })).toHaveCount(0);
  expect(await sessionKeys(page)).toEqual([]);
});

test('S-46 B4 sign out of all devices shows the exact M19 text and needs a confirmation; Cancel changes nothing', async ({ page }) => {
  await coachADraftThenSessionEnds(page);
  await openSettings(page);
  await page.getByRole('button', { name: 'Sign out of all devices', exact: true }).click();
  const box = page.getByRole('alert').filter({ hasText: 'Sign out of all devices?' });
  await expect(box).toBeVisible();
  const text = ((await box.innerText()).replace(/\s+/g, ' ').trim());
  expect(text).toContain(M19);
  await expect(box.getByRole('button', { name: 'Sign out everywhere', exact: true })).toBeVisible();
  await box.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(box).toHaveCount(0);
  await expect(welcome(page)).toHaveCount(0);
  expect((await sessionKeys(page)).length).toBeGreaterThan(0);
});

test('S-46 B5 confirming sign out everywhere ends this session (only the confirm button signs out)', async ({ page }) => {
  await start(page); await page.goto('/'); await signIn(page, A_EMAIL, A_PASSWORD);
  await openSettings(page);
  await page.getByRole('button', { name: 'Sign out of all devices', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Students', exact: true })).toBeVisible();
  await expect(welcome(page)).toHaveCount(0);
  await page.getByRole('alert').filter({ hasText: 'Sign out of all devices?' }).getByRole('button', { name: 'Sign out everywhere', exact: true }).click();
  await expect(welcome(page)).toBeVisible();
  expect(await sessionKeys(page)).toEqual([]);
});

test('S-46 B6 day 7 (exactly 7 days): coach A signs back in and finds the unsent attendance draft', async ({ page }) => {
  await coachADraftThenSessionEnds(page);
  await endSessionAndSetDay(page, 7);
  await returnAsA(page);
  await expect(RESUME(page)).toBeVisible();
});

test('S-46 B6b 6 days 23:59 (inside the 7 days): the unsent attendance draft is still found', async ({ page }) => {
  await coachADraftThenSessionEnds(page);
  await endSessionAndSetDay(page, 7, -60 * 1000);
  await returnAsA(page);
  await expect(RESUME(page)).toBeVisible();
});

test('S-46 B7 day 8: the unsent draft is gone when coach A signs back in', async ({ page }) => {
  await coachADraftThenSessionEnds(page);
  await endSessionAndSetDay(page, 8);
  await returnAsA(page);
  await expect(page.getByText('Fictional Test Academy').first()).toBeVisible();
  // The schedule has loaded and the class is still there, still "Not marked": only the draft is gone.
  const missing = page.getByRole('button', { name: 'Open attendance for Fictional Clay Class on Thu, 10 Dec', exact: true });
  await expect(missing).toBeVisible();
  await expect(missing).toContainText('Not marked');
  await expect(RESUME(page)).toHaveCount(0);
  await expect(page.getByText('Attendance draft on this device', { exact: true })).toHaveCount(0);
});

test('S-46 B8 coach B signing in on the same device sees none of A\'s drafts and the sign-out warning does not count them', async ({ page }) => {
  await coachADraftThenSessionEnds(page);
  await endSessionAndSetDay(page, 2);
  await signIn(page, B_EMAIL, B_PASSWORD);
  await expect(page.getByText('Fictional Second Academy').first()).toBeVisible();
  for (const tab of ['Today', 'Schedule', 'Post', 'Students']) {
    await page.getByRole('tab', { name: tab === 'Post' ? 'Collect Feedback' : tab, exact: true }).click();
    await expect(RESUME(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Resume observation draft', exact: true })).toHaveCount(0);
    await expect(page.getByText('Attendance draft on this device', { exact: true })).toHaveCount(0);
  }
  await signOutHere(page);
  await expect(welcome(page)).toBeVisible();
  await expect(page.getByText(UNSENT_LINE, { exact: false })).toHaveCount(0);
});

test('S-46 B9 A\'s draft survives coach B signing in and out: A returns on day 3 and finds it', async ({ page }) => {
  await coachADraftThenSessionEnds(page);
  await endSessionAndSetDay(page, 2);
  await signIn(page, B_EMAIL, B_PASSWORD);
  await signOutHere(page);
  await expect(welcome(page)).toBeVisible();
  await page.clock.setFixedTime(T0 + 3 * DAY);
  await page.reload();
  await returnAsA(page);
  await expect(RESUME(page)).toBeVisible({ timeout: 5000 });
});
