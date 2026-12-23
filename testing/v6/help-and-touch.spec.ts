// Independent review of #726 in a real browser: Back and error help after a bad link (1, 2), touch areas of at least 44 points (4), reduced motion switched on while Welcome is open (9).
import { expect, test, type Locator, type Page } from '@playwright/test';

/** How far the control answers a tap, left to right and top to bottom through its middle. hitSlop does nothing in a browser, so only what the page really hits counts. */
const reach = (c: Locator) => c.evaluate(el => {
  el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  const hit = (px: number, py: number) => el.contains(document.elementFromPoint(px, py));
  const run = (dx: number, dy: number) => { let n = 0; while (n < 200 && hit(x + dx * (n + 0.5), y + dy * (n + 0.5))) n += 0.5; return n; };
  return { w: run(-1, 0) + run(1, 0), h: run(0, -1) + run(0, 1) };
});
async function big(page: Page, names: string[]) {
  for (const name of names) { const r = await reach(page.getByRole('button', { name, exact: true })); expect.soft(r.w, `${name} width`).toBeGreaterThanOrEqual(44); expect.soft(r.h, `${name} height`).toBeGreaterThanOrEqual(44); }
}
test('every control on Welcome, Create account and Sign in answers in an area of at least 44 by 44', async ({ page }) => {
  await page.goto('/'); await big(page, ['Get started', 'I already have an account']);
  await page.getByRole('button', { name: 'Get started', exact: true }).click();
  await big(page, ['Back', 'Sign up as a Parent', 'Show password', 'Create account', 'Sign up with Google', 'Sign in']);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await big(page, ['Back', 'Sign up as a Parent', 'Show password', 'Forgot password?', 'Sign in', 'Continue with Google', 'Create account']);
});
test('after a bad e-mail link: help is offered, the reference is folded away, and Back opens Welcome', async ({ page }) => {
  await page.goto('/auth/callback?error=access_denied&error_code=otp_expired');
  await expect(page.getByText(/We could not sign you in from this link/)).toBeVisible();
  await expect(page.getByText(/PP-/)).toHaveCount(0); await expect(page.getByRole('link', { name: 'Contact support', exact: true })).toBeVisible();
  await big(page, ['Details']);
  await page.getByRole('button', { name: 'Details', exact: true }).click(); await expect(page.getByText(/^Reference: /)).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click(); await expect(page.getByTestId('v6-welcome')).toBeVisible();
});
test('after a bad recovery link a new one can be requested', async ({ page }) => {
  await page.goto('/auth/recovery?error=access_denied&error_code=otp_expired');
  await expect(page.getByText(/This link could not be used/)).toBeVisible(); await expect(page.getByText(/PP-/)).toHaveCount(0);
  await big(page, ['Request a new link']);
  await page.getByRole('button', { name: 'Request a new link', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Send recovery email', exact: true })).toBeVisible(); await expect(page.getByText(/This link could not be used/)).toHaveCount(0);
});
test('reduced motion switched on during a later slide returns to the first one, still and fully shown', async ({ page }) => {
  await page.clock.install(); await page.goto('/'); await expect(page.getByTestId('v6-welcome')).toBeVisible();
  await page.clock.runFor(12_000); await expect(page.getByTestId('v6-slide-0')).toHaveAttribute('aria-hidden', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.clock.runFor(200);
  await expect(page.getByTestId('v6-slide-1')).toHaveCount(0);
  const first = page.getByTestId('v6-slide-0'); await expect(first).not.toHaveAttribute('aria-hidden', 'true');
  expect(await first.evaluate(e => [getComputedStyle(e).opacity, getComputedStyle(e).transform])).toEqual(['1', 'none']);
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.clock.runFor(2000); await expect(page.getByTestId('v6-slide-1')).toHaveCount(1);
});
