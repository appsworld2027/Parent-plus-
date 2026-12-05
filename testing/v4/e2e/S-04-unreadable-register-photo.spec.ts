// S-04 browser leg (CP-C3): an unreadable register photo guesses nothing; a blank age stays blank. Fictional data; scan-roster is stubbed.
// Prototype v4 `badscan`: "The photo could not be read. No fields were guessed. Retake it or type the names."
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedPage as blockedTest } from './blockedPage';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
async function setup(page: Page, scan: unknown) {
  await backend(page, { academy: true, readyClass: true });
  await page.addInitScript(payload => {
    const original = window.fetch.bind(window); (window as any).__imports = 0;
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.startsWith('data:') || raw.startsWith('blob:')) return original(input, init);
      const url = new URL(raw, location.origin);
      if (url.pathname.endsWith('/coach_photos')) return new Response(JSON.stringify(url.searchParams.has('entity_id') ? null : []), { headers: { 'Content-Type': 'application/json' } });
      if (url.pathname.endsWith('/functions/v1/scan-roster')) return new Response(JSON.stringify(payload), { headers: { 'Content-Type': 'application/json' } });
      if (url.pathname.endsWith('/rpc/import_roster_scan')) { (window as any).__imports++; return new Response('[]', { headers: { 'Content-Type': 'application/json' } }); }
      return original(input, init);
    };
  }, scan);
  await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Scan student list', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Take or choose register photo', exact: true }).click();
  await (await chooser).setFiles({ name: 'fictional-register.png', mimeType: 'image/png', buffer: PNG });
}

test('S-04 T12 an unreadable photo shows an error, creates no rows and saves nothing', async ({ page }) => {
  await setup(page, { students: [], warnings: [], rawLines: [] });
  await expect(page.getByText('No readable students found. Try a clearer photo.')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('textbox', { name: 'Student name row 1', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__imports)).toBe(0);
});

test('S-04 T13 a readable photo with a blank age leaves the Age box empty, not 0', async ({ page }) => {
  await setup(page, { students: [{ name: 'Yuvan', age: null }], warnings: [], rawLines: ['Yuvan'] });
  await expect(page.getByRole('textbox', { name: 'Student name row 1', exact: true })).toHaveValue('Yuvan', { timeout: 15000 });
  await expect(page.getByRole('textbox', { name: 'Age row 1', exact: true })).toHaveValue('');
  expect(await page.evaluate(() => (window as any).__imports)).toBe(0);
});

blockedTest('P41', 'S-04 T14 the unreadable photo message tells the coach nothing was guessed and offers to type the names', 'V6', async ({ page }) => {
  await setup(page, { students: [], warnings: [], rawLines: [] });
  await expect(page.getByText('The photo could not be read. No fields were guessed. Retake it or type the names.')).toBeVisible({ timeout: 15000 });
});
