// What SS-12 (e2e/acceptance/login-session-stability.spec.ts) promises for the earlier sign-in, for the V6 screens in a real production build:
// no developer preview, no preview data and no words that belong to the prototype's review tool.
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
test('a production build opens on Welcome with no developer or prototype content', async ({ page }, info) => {
  test.setTimeout(300_000);
  const out = info.outputPath('production-web');
  const build = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', EXPO_PUBLIC_APP_ENV: 'production',
    EXPO_PUBLIC_COACH_V6: '', EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_public_test_key' } });
  expect(build.status, build.stderr?.slice(-2000)).toBe(0);
  const server = createServer((req, res) => {
    let file = join(out, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname));
    if (!file.startsWith(out) || !existsSync(file) || statSync(file).isDirectory()) file = join(out, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }); createReadStream(file).pipe(res);
  });
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  try {
    const clean = async () => { await expect(page.getByRole('button', { name: /preview/i })).toHaveCount(0); await expect(page.getByText(/Development preview|interface preview|SIMULATED|Prototype|Fictional|Demo|Sample/i)).toHaveCount(0); };
    await page.goto(`http://127.0.0.1:${(server.address() as { port: number }).port}/`);
    await expect(page.getByTestId('v6-welcome')).toBeVisible(); await clean();
    await page.getByRole('button', { name: 'Get started', exact: true }).click(); await expect(page.getByTestId('v6-account')).toBeVisible(); await clean();
    await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await expect(page.getByRole('button', { name: 'Forgot password?', exact: true })).toBeVisible(); await clean();
  } finally { server.close(); }
});
