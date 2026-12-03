import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const screenshotDir = process.env.QA_SCREENSHOT_DIR || 'qa-results/headless-live/screenshots';
const diagnosticsDir = path.join(path.dirname(screenshotDir), 'diagnostics');
const diagnosticByTest = new Map<string, { pageErrors: string[]; consoleErrors: string[]; authMutations: string[] }>();
const screenshotCounts = new Map<string, number>();

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'screen';
}
function safeText(value: string) {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/sb_publishable_[A-Za-z0-9_-]+/g, '[redacted-key]')
    .replace(/([?&](?:code|token|access_token|refresh_token|sb_flow_id)=)[^&\s]*/gi, '$1[redacted]');
}
async function screenshot(page: import('@playwright/test').Page, label: string, info: import('@playwright/test').TestInfo) {
  await fs.mkdir(screenshotDir, { recursive: true });
  const firstToken = info.title.trim().split(/\s+/, 1)[0];
  const prefix = /^[a-z0-9][a-z0-9-]+-[a-z]*\d+$/i.test(firstToken) ? firstToken : 'SUPPLEMENTAL-' + slug(info.title);
  const index = (screenshotCounts.get(info.testId) ?? 0) + 1;
  const filename = prefix + '--' + slug(label) + '-' + index + '.png';
  const filepath = path.join(screenshotDir, filename);
  await page.screenshot({ path: filepath, fullPage: true, animations: 'disabled', timeout: 20000 });
  screenshotCounts.set(info.testId, index);
  await info.attach(label, { path: filepath, contentType: 'image/png' });
}
async function open(page: import('@playwright/test').Page, route: string) {
  const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
  expect(response, 'Hosted route should return a document').not.toBeNull();
  expect(response!.status(), 'Hosted route should not be an HTTP error').toBeLessThan(400);
}

test.beforeEach(async ({ page }, info) => {
  const diagnostic = { pageErrors: [] as string[], consoleErrors: [] as string[], authMutations: [] as string[] };
  diagnosticByTest.set(info.testId, diagnostic);
  // This public-entry suite must never write to live services, even if validation regresses.
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const backend = url.hostname.endsWith('.supabase.co');
    if (backend && url.hostname !== 'zcgcnycnanqkbdlwojln.supabase.co') {
      diagnostic.authMutations.push('BLOCKED unexpected backend ' + url.hostname);
      await route.abort();
      return;
    }
    if (backend && !['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
      diagnostic.authMutations.push('BLOCKED backend write ' + url.pathname);
      await route.abort();
      return;
    }
    await route.continue();
  });
  page.on('pageerror', error => diagnostic.pageErrors.push(safeText(error.message)));
  page.on('console', message => {
    if (message.type() === 'error') diagnostic.consoleErrors.push(safeText(message.text()));
  });
  page.on('request', request => {
    const url = new URL(request.url());
    if (/\/auth\/v1\/(signup|token|recover|resend)(?:$|\/)/.test(url.pathname)) {
      diagnostic.authMutations.push(request.method() + ' ' + url.origin + url.pathname);
    }
  });
});

test.afterEach(async ({ page }, info) => {
  try { await screenshot(page, 'final-screen', info); } catch { /* Prior successful, scenario-linked screenshots remain valid evidence. */ }
  const diagnostic = diagnosticByTest.get(info.testId);
  const current = new URL(page.url());
  current.search = '';
  current.hash = '';
  await fs.mkdir(diagnosticsDir, { recursive: true });
  await fs.writeFile(
    path.join(diagnosticsDir, slug(info.title) + '.json'),
    JSON.stringify({
      test_title: info.title,
      status: info.status,
      page_url: current.origin + current.pathname,
      page_errors: diagnostic?.pageErrors ?? [],
      console_errors: diagnostic?.consoleErrors ?? [],
      auth_mutation_requests: diagnostic?.authMutations ?? [],
      screenshot_count: screenshotCounts.get(info.testId) ?? 0,
      note: 'Request paths only; no request bodies, cookies, headers, passwords, tokens or email-link codes are recorded.'
    }, null, 2) + '\n'
  );
  expect(diagnostic?.authMutations ?? [], 'This UI-only run must not create accounts, sign in, or send recovery emails').toEqual([]);
  expect(screenshotCounts.get(info.testId) ?? 0, 'Every executed browser test must have at least one successfully captured scenario-linked screenshot').toBeGreaterThan(0);
});

test('login-signup-password-rules-X-013 Coach signup opens on the deployed Vercel app', async ({ page }) => {
  await open(page, '/coach/signup');
  await expect(page.getByRole('heading', { name: 'A calmer teaching day starts here.' })).toBeVisible();
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Confirm password', { exact: true })).toBeVisible();
  await expect(page.getByText('Use at least 15 characters.', { exact: false })).toBeVisible();
  await screenshot(page, 'coach-signup-ready', test.info());
});

test('login-signup-password-rules-X-015 all invalid email values are rejected before Auth is called', async ({ page }) => {
  await open(page, '/coach/signup');
  const email = page.getByLabel('Email address', { exact: true });
  const submit = page.getByRole('button', { name: 'Create account', exact: true });
  const alert = page.getByRole('alert');
  const invalidEmails = ['', 'coach01', 'coach01@', 'coach 01@example.test', '@example.test', "' OR '1'='1"];
  for (let i = 0; i < invalidEmails.length; i++) {
    await email.fill(invalidEmails[i]);
    await submit.click();
    await expect(alert).toContainText('Enter a valid email address.');
    await screenshot(page, 'invalid-email-' + (i + 1), test.info());
  }
});

test('login-signup-password-rules-X-019 invalid password values are rejected before Auth is called', async ({ page }) => {
  await open(page, '/coach/signup');
  const email = page.getByLabel('Email address', { exact: true });
  const password = page.getByLabel('Password', { exact: true });
  const confirm = page.getByLabel('Confirm password', { exact: true });
  const submit = page.getByRole('button', { name: 'Create account', exact: true });
  const alert = page.getByRole('alert');
  const cases = [
    { name: 'empty-password', value: '', confirmation: '', expected: 'Enter your password.' },
    { name: '14-character-password', value: 'abcdefghijklmn', confirmation: 'abcdefghijklmn', expected: 'at least 15 characters' },
    { name: '73-byte-password', value: 'a'.repeat(73), confirmation: 'a'.repeat(73), expected: 'up to 72 bytes' },
    { name: '74-byte-unicode-password', value: 'é'.repeat(37), confirmation: 'é'.repeat(37), expected: 'up to 72 bytes' },
    { name: 'mismatched-confirmation', value: 'river lamp orange chair', confirmation: 'different confirm', expected: 'passwords do not match' },
    { name: 'sql-shaped-password-probe', value: "' OR '1'='1", confirmation: "' OR '1'='1", expected: 'at least 15 characters' }
  ];
  for (const item of cases) {
    await email.fill('qa-coach-owner-20261203@example.test');
    await password.fill(item.value);
    await confirm.fill(item.confirmation);
    await submit.click();
    await expect(alert).toContainText(item.expected);
    await screenshot(page, item.name, test.info());
  }
});

test('login-signup-password-rules-X-006 password above 72 bytes is refused and not truncated', async ({ page }) => {
  await open(page, '/coach/signup');
  const value = 'a'.repeat(73);
  const password = page.getByLabel('Password', { exact: true });
  await page.getByLabel('Email address', { exact: true }).fill('qa-coach-owner-20261203@example.test');
  await password.fill(value);
  await page.getByLabel('Confirm password', { exact: true }).fill(value);
  await expect(password).toHaveValue(value);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('up to 72 bytes');
  await expect(password).toHaveValue(value);
  await screenshot(page, '73-byte-value-retained-and-refused', test.info());
});

test('login-signup-password-rules-X-007 overlong pasted value remains intact for validation', async ({ page }) => {
  await open(page, '/coach/signup');
  const value = 'z'.repeat(101);
  const password = page.getByLabel('Password', { exact: true });
  await password.fill(value);
  await expect(password).toHaveValue(value);
  await screenshot(page, 'overlong-input-retained', test.info());
});

test('login-signup-password-rules-X-011 Show password reveals and hides the entered value', async ({ page }) => {
  await open(page, '/coach/signup');
  const password = page.getByLabel('Password', { exact: true });
  await password.fill('QA-FICTIONAL-INPUT-ONLY');
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password', exact: true }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue('QA-FICTIONAL-INPUT-ONLY');
  await screenshot(page, 'password-visible-test-value', test.info());
  await page.getByRole('button', { name: 'Hide password', exact: true }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await screenshot(page, 'password-hidden', test.info());
});

test('login-signup-password-rules-X-036 signup validation is operable using keyboard only', async ({ page }) => {
  await open(page, '/coach/signup');
  const email = page.getByLabel('Email address', { exact: true });
  const password = page.getByLabel('Password', { exact: true });
  const confirm = page.getByLabel('Confirm password', { exact: true });
  const create = page.getByRole('button', { name: 'Create account', exact: true });
  const trace: unknown[] = [];
  const tabTo = async (locator: typeof email) => {
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const state = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        return {
          tag: element?.tagName ?? '',
          type: element?.getAttribute('type') ?? '',
          label: element?.getAttribute('aria-label') ?? '',
          name: element?.getAttribute('name') ?? '',
          text: (element?.innerText ?? '').trim().slice(0, 60)
        };
      });
      trace.push(state);
      if (await locator.evaluate(element => element === document.activeElement)) return true;
    }
    return false;
  };
  const foundEmail = await tabTo(email);
  await fs.mkdir(diagnosticsDir, { recursive: true });
  await fs.writeFile(path.join(diagnosticsDir, 'keyboard-tab-order.json'), JSON.stringify(trace, null, 2) + '\n');
  await test.info().attach('keyboard-tab-order.json', { body: JSON.stringify(trace, null, 2), contentType: 'application/json' });
  expect(foundEmail, 'Tab order should reach the Email address input').toBe(true);
  await page.keyboard.type('qa-keyboard-20261203@example.test');
  expect(await tabTo(password), 'Tab order should reach Password').toBe(true);
  await page.keyboard.type('abcdefghijklmn');
  expect(await tabTo(confirm), 'Tab order should reach Confirm password').toBe(true);
  await page.keyboard.type('abcdefghijklmn');
  expect(await tabTo(create), 'Tab order should reach Create account').toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('at least 15 characters');
  await screenshot(page, 'keyboard-only-validation', test.info());
});

test('login-signup-password-rules-X-037 Coach signup has no serious or critical WCAG 2.1 AA axe violations', async ({ page }) => {
  await open(page, '/coach/signup');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  const serious = results.violations.filter(item => item.impact === 'serious' || item.impact === 'critical');
  await test.info().attach('axe-serious-critical.json', {
    body: JSON.stringify(serious.map(item => ({ id: item.id, impact: item.impact, help: item.help, nodes: item.nodes.length, targets: item.nodes.slice(0, 5).map(node => node.target) })), null, 2),
    contentType: 'application/json'
  });
  await screenshot(page, 'signup-accessibility-scan', test.info());
  expect(serious.map(item => item.id + ' (' + item.impact + ')')).toEqual([]);
});

test('login-signup-password-rules-X-039 Coach signup fits 320, 390, 768 and 1440 pixel viewports', async ({ page }) => {
  await open(page, '/coach/signup');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('heading', { name: 'A calmer teaching day starts here.' })).toBeVisible();
    const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
    await screenshot(page, 'responsive-' + width + 'px', test.info());
    expect(overflow, 'Horizontal overflow at ' + width + 'px').toBeLessThanOrEqual(0);
  }
});

test('login-signin-verification-X-013 Coach sign-in screen opens on the deployed Vercel app', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await screenshot(page, 'coach-signin-ready', test.info());
});

test('login-signin-verification-X-005 empty password is refused before Auth is called', async ({ page }) => {
  await open(page, '/');
  await page.getByLabel('Email address', { exact: true }).fill('qa-coach-owner-20261203@example.test');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Enter your password.');
  await screenshot(page, 'signin-empty-password', test.info());
});

test('login-signin-verification-X-015 all invalid email values are rejected before Auth is called', async ({ page }) => {
  await open(page, '/');
  const email = page.getByLabel('Email address', { exact: true });
  const submit = page.getByRole('button', { name: 'Sign in', exact: true });
  const alert = page.getByRole('alert');
  const invalidEmails = ['', 'coach01', 'coach01@', 'coach 01@example.test', '@example.test', "' OR '1'='1"];
  for (let i = 0; i < invalidEmails.length; i++) {
    await email.fill(invalidEmails[i]);
    await submit.click();
    await expect(alert).toContainText('Enter a valid email address.');
    await screenshot(page, 'signin-invalid-email-' + (i + 1), test.info());
  }
});

test('login-recovery-X-011 Forgot password opens the recovery screen', async ({ page }) => {
  await open(page, '/');
  await page.getByRole('button', { name: 'Forgot password?', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Let’s get you back in.' })).toBeVisible();
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send recovery email', exact: true })).toBeVisible();
  await screenshot(page, 'password-recovery-ready', test.info());
});

test('login-recovery-X-013 all invalid recovery email values are rejected before Auth is called', async ({ page }) => {
  await open(page, '/');
  await page.getByRole('button', { name: 'Forgot password?', exact: true }).click();
  const email = page.getByLabel('Email address', { exact: true });
  const submit = page.getByRole('button', { name: 'Send recovery email', exact: true });
  const alert = page.getByRole('alert');
  const invalidEmails = ['', 'coach01', 'coach01@', 'coach 01@example.test', '@example.test', "' OR '1'='1"];
  for (let i = 0; i < invalidEmails.length; i++) {
    await email.fill(invalidEmails[i]);
    await submit.click();
    await expect(alert).toContainText('Enter a valid email address.');
    await screenshot(page, 'recovery-invalid-email-' + (i + 1), test.info());
  }
});

test('QA-ENTRY-PARENT-001 Parent sign-in entry and account-creation navigation work', async ({ page }) => {
  await open(page, '/parent');
  await expect(page.getByText('Parent Plus', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  await screenshot(page, 'parent-signin-ready', test.info());
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'More time for the little things.' })).toBeVisible();
  await screenshot(page, 'parent-signup-from-signin', test.info());
});

test('QA-ENTRY-PARENT-002 Parent signup route exposes the expected fictional-input form', async ({ page }) => {
  await open(page, '/parent/signup');
  await expect(page.getByRole('heading', { name: 'More time for the little things.' })).toBeVisible();
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Confirm password', { exact: true })).toBeVisible();
  await screenshot(page, 'parent-signup-ready', test.info());
});
