// Q29 lane D2 (6 Dec 2026): read-only performance pins against the preview (no sign-in, no writes).
// Known defects are pinned with test.fail: the suite turns red when a defect is fixed (then remove test.fail).
import { expect, test } from '@playwright/test';

async function appBundle(page: import('@playwright/test').Page) {
  const sizes: { url: string; cc: string; transfer: number; decoded: number }[] = [];
  page.on('response', async r => {
    if (/\/_expo\/static\/js\/.*\.js$|\.ttf$/.test(r.url())) sizes.push({ url: r.url(), cc: r.headers()['cache-control'] ?? '', transfer: 0, decoded: (await r.body()).length });
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
  return sizes;
}

test.describe('Q29 performance pins', () => {
  test('QA-DEF-1101 main JS bundle is split (no single script above 1 MB decoded)', async ({ page }) => {
    test.fail(true, 'QA-DEF-1101 open: one 1.77 MB decoded bundle on 605aba0f');
    const files = await appBundle(page);
    const js = files.filter(f => f.url.endsWith('.js'));
    expect(js.length).toBeGreaterThan(0);
    expect(Math.max(...js.map(f => f.decoded))).toBeLessThan(1_000_000);
  });

  test('QA-DEF-2903 hashed static assets are cacheable (not max-age=0)', async ({ page }) => {
    test.fail(true, 'QA-DEF-2903 open: hashed bundle and font served with max-age=0, must-revalidate');
    const files = await appBundle(page);
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(f.cc, f.url).not.toMatch(/max-age=0/);
  });

  test('sign-in screen is usable within 3 s on the normal network', async ({ page }) => {
    const t = Date.now();
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible({ timeout: 10000 });
    expect(Date.now() - t).toBeLessThan(3000);
  });
});
