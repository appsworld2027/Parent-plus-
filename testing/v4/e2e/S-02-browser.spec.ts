// S-02 browser leg (CP-A2): unconfirmed sign-in, the 60 s resend limit, and a link opened on another device. Fictional data only.
// Prototype v4: M9, M8, M11, M17 and the `otherdev` message. Time uses page.clock so nothing waits in real time.
// The Supabase transport is stubbed on top of e2e/support/backend; no request leaves the browser.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../../e2e/support/backend';

const EMAIL = 'asha.sample@creative.test';
const PASSWORD = 'fictional clay window river words';
const M8 = 'Check your email and password, then try again.';
const M9 = 'Open your confirmation email before signing in.';
const M11 = 'This request could not finish. Check your connection and try again.';
const M17 = 'If this email still needs confirming, a new message will arrive.';
const OTHER_DEVICE = 'We could not sign you in from this link. Try signing in. If your email is not confirmed yet, request a new link.';
const RESEND_IDLE = 'Resend confirmation email';
const RAW = ['email_not_confirmed', 'Email not confirmed', 'over_email_send_rate_limit', 'Invalid login credentials', 'invalid_credentials', 'AuthApiError', 'Failed to fetch'];

type Mode = { password: 'unconfirmed' | 'invalid'; resend: 'ok' | 'rate' | 'offline' };
declare global { interface Window { __s02: (op: string) => Promise<Mode & { sessions: number }> } }

/** Stub: password sign-in answers email_not_confirmed (or invalid_credentials); /resend answers per mode; pkce exchange never works on another device. */
async function setup(page: Page, mode: Mode, counters = { resends: 0, sessions: 0 }) {
  await backend(page, { academy: true });
  await page.exposeFunction('__s02', (op: string) => {
    if (op === 'resend') counters.resends++;
    if (op === 'session') counters.sessions++;
    return { ...mode, sessions: counters.sessions };
  });
  await page.addInitScript(() => {
    const inner = window.fetch;
    const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'X-Supabase-Api-Version': '2024-01-01' } });
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      if (url.pathname.endsWith('/token')) {
        const grant = url.searchParams.get('grant_type');
        if (grant === 'password') {
          const m = await window.__s02('mode');
          return m.password === 'invalid'
            ? json({ code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400)
            : json({ code: 'email_not_confirmed', error_code: 'email_not_confirmed', msg: 'Email not confirmed' }, 400);
        }
        if (grant === 'pkce') return json({ code: 'flow_state_not_found', error_code: 'flow_state_not_found', msg: 'invalid flow state, no valid flow state found' }, 404);
      }
      if (url.pathname.endsWith('/resend')) {
        const m = await window.__s02('resend');
        if (m.resend === 'offline') throw new TypeError('Failed to fetch');
        if (m.resend === 'rate') return json({ code: 'over_email_send_rate_limit', error_code: 'over_email_send_rate_limit', msg: 'Email rate limit exceeded' }, 429);
        return json({});
      }
      return inner(input, init);
    };
  });
  return counters;
}
const resendBtn = (page: Page) => page.getByRole('button', { name: /^Resend confirmation email/ });
async function signIn(page: Page) {
  if (!(await page.getByLabel('Email address', { exact: true }).isVisible())) await page.goto('/');
  await page.getByLabel('Email address', { exact: true }).fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
async function expectNoRawText(page: Page) {
  const text = await page.locator('body').innerText();
  for (const part of RAW) expect(text, `raw service text "${part}" must not show`).not.toContain(part);
}

test('S-02 B1 an unconfirmed account sees M9 and an enabled "Resend confirmation email" control, and is not signed in', async ({ page }) => {
  const c = await setup(page, { password: 'unconfirmed', resend: 'ok' });
  await page.goto('/');
  await signIn(page);
  await expect(page.getByText(M9).first()).toBeVisible();
  await expect(resendBtn(page).first()).toHaveText(RESEND_IDLE);
  await expect(resendBtn(page).first()).toBeEnabled();
  await expect(page.getByRole('tab', { name: 'Students', exact: true })).toHaveCount(0);
  expect(c.resends, 'signing in sends no email by itself').toBe(0);
  await expectNoRawText(page);
});

test('S-02 B2 resend sends once, shows neutral M17, then waits 60 s (still disabled near the end, enabled after 60 s)', async ({ page }) => {
  await page.clock.install();
  const c = await setup(page, { password: 'unconfirmed', resend: 'ok' });
  await page.goto('/');
  await signIn(page);
  await expect(page.getByText(M9).first()).toBeVisible();
  await resendBtn(page).first().click();
  await expect(page.getByText(M17).first()).toBeVisible();
  expect(c.resends).toBe(1);
  await expect(resendBtn(page).first()).toBeDisabled();
  await expect(resendBtn(page).first()).toHaveText(/^Resend confirmation email in (60|59) s$/);
  await resendBtn(page).first().click({ force: true });
  await resendBtn(page).first().click({ force: true });
  expect(c.resends, 'taps during the wait send nothing').toBe(1);
  await page.clock.fastForward(58_000);
  await expect(resendBtn(page).first()).toBeDisabled();
  await expect(resendBtn(page).first()).toHaveText(/^Resend confirmation email in [12] s$/);
  await page.clock.fastForward(2_500);
  await expect(resendBtn(page).first()).toBeEnabled();
  await expect(resendBtn(page).first()).toHaveText(RESEND_IDLE);
  await resendBtn(page).first().click();
  await expect.poll(() => c.resends).toBe(2);
  await expect(resendBtn(page).first()).toBeDisabled();
});

test('S-02 B3 the service send limit shows the same neutral M17 and still starts the wait (no hint the account exists)', async ({ page }) => {
  await page.clock.install();
  const c = await setup(page, { password: 'unconfirmed', resend: 'rate' });
  await page.goto('/');
  await signIn(page);
  await resendBtn(page).first().click();
  await expect(page.getByText(M17).first()).toBeVisible();
  await expect(resendBtn(page).first()).toBeDisabled();
  expect(c.resends).toBe(1);
  await expectNoRawText(page);
});

test('S-02 B4 the 60 s wait survives a reload and is not restarted', async ({ page }) => {
  await page.clock.install();
  const c = await setup(page, { password: 'unconfirmed', resend: 'ok' });
  await page.goto('/');
  await signIn(page);
  await resendBtn(page).first().click();
  await expect(page.getByText(M17).first()).toBeVisible();
  await page.clock.fastForward(30_000);
  await page.reload();
  await signIn(page);
  await expect(page.getByText(M9).first()).toBeVisible();
  await expect(resendBtn(page).first()).toBeDisabled();
  const label = (await resendBtn(page).first().innerText()).trim();
  const left = Number(/in (\d+) s$/.exec(label)?.[1]);
  expect(left, `label "${label}" shows the remaining wait`).toBeGreaterThan(0);
  expect(left, 'the wait continued, it did not restart at 60').toBeLessThanOrEqual(31);
  await resendBtn(page).first().click({ force: true });
  expect(c.resends).toBe(1);
});

test('S-02 B5 an offline resend shows M11 and does not start the wait', async ({ page }) => {
  const c = await setup(page, { password: 'unconfirmed', resend: 'offline' });
  await page.goto('/');
  await signIn(page);
  await resendBtn(page).first().click();
  await expect(page.getByText(M11).first()).toBeVisible();
  await expect(page.getByText(M17)).toHaveCount(0);
  await expect(resendBtn(page).first()).toBeEnabled();
  await expect(resendBtn(page).first()).toHaveText(RESEND_IDLE);
  expect(c.resends).toBe(1);
});

test('S-02 B6 a wrong password shows M8 only: no resend control and no hint about which part was wrong', async ({ page }) => {
  await setup(page, { password: 'invalid', resend: 'ok' });
  await page.goto('/');
  await signIn(page);
  await expect(page.getByText(M8).first()).toBeVisible();
  await expect(page.getByText(M9)).toHaveCount(0);
  await expect(resendBtn(page)).toHaveCount(0);
  await expectNoRawText(page);
});

test('S-02 B7 a confirmation link opened on another device does not sign that device in and shows the exact guidance', async ({ browser, baseURL }) => {
  const c = { resends: 0, sessions: 0 };
  const context = await browser.newContext({ baseURL, viewport: { width: 412, height: 915 } });
  try {
    const other = await context.newPage();
    await setup(other, { password: 'unconfirmed', resend: 'ok' }, c);
    await other.goto('/auth/callback?module=coach&code=fictional-confirm-code-1');
    await expect(other.getByText(OTHER_DEVICE).first()).toBeVisible();
    await expect(other.getByRole('tab', { name: 'Students', exact: true })).toHaveCount(0);
    await expect(other.getByRole('tab', { name: 'Today', exact: true })).toHaveCount(0);
    await expect(other.getByRole('button', { name: 'Sign in', exact: true }).first()).toBeVisible();
    const keys = await other.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(k => k.includes('auth-token') && !k.includes('code-verifier')));
    expect(keys, 'no session is stored on the other device').toEqual([]);
    await expectNoRawText(other);
  } finally { await context.close(); }
});

/** The app stores the wait in sessionStorage as a one-chunk manifest (src/auth/storage.ts); seed it in that format. */
async function seed(page: Page, value: string) {
  await page.evaluate(v => {
    const key = 'parentplus.resend.until.v1';
    sessionStorage.setItem(`${key}.seed-1.0`, encodeURIComponent(v));
    sessionStorage.setItem(key, JSON.stringify({ version: 1, generation: 'seed-1', count: 1 }));
  }, value);
}

test('S-02 B8 boundary: a far-future stored wait is capped at 60 s, and a bad stored value (NaN, negative) cannot lock the control', async ({ page }) => {
  await page.clock.install();
  const c = await setup(page, { password: 'unconfirmed', resend: 'ok' });
  await page.goto('/');
  await seed(page, String(Date.now() + 10 * 24 * 3600 * 1000));
  await page.reload();
  await signIn(page);
  await expect(page.getByText(M9).first()).toBeVisible();
  await expect(resendBtn(page).first()).toBeDisabled();
  const label = (await resendBtn(page).first().innerText()).trim();
  const left = Number(/in (\d+) s$/.exec(label)?.[1]);
  expect(left, `label "${label}" must be a wait of at most 60 s`).toBeGreaterThan(0);
  expect(left).toBeLessThanOrEqual(60);
  for (const bad of ['NaN', '-5000', 'abc']) {
    await seed(page, bad);
    await page.reload();
    await signIn(page);
    await expect(page.getByText(M9).first()).toBeVisible();
    await expect(resendBtn(page).first(), `stored "${bad}" is ignored`).toBeEnabled();
    await expect(resendBtn(page).first()).toHaveText(RESEND_IDLE);
  }
  expect(c.resends).toBe(0);
});
