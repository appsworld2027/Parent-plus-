// Perf run against the PRODUCTION web export (minified React, no dev-mode checks): the number a coach's phone sees.
// Build once:  EXPO_PUBLIC_PERSONALISED_SPACE=on EXPO_PUBLIC_SUPABASE_URL=https://example.supabase.co EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_example_public_test_key EXPO_PUBLIC_APP_ENV=test npx expo export --platform web --output-dir dist-perf
// Run:         PERF_DIST=dist-perf npx playwright test -c testing/v4plus/e2e/playwright.perf.config.ts
// Without PERF_DIST the dev-server config is used (numbers are then dev-mode and several times slower).
import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';
import dev from './playwright.config';

const dist = process.env.PERF_DIST;
export default defineConfig({
  ...dev,
  testMatch: ['testing/v4plus/e2e/perf-*.e2e.ts'],
  testIgnore: ['**/.claude/**'], // the dev config ignores perf specs; this one selects them
  webServer: dist ? { command: `node ${resolve(__dirname, 'serve-dist.mjs')} ${resolve(dist)} 18083`, url: 'http://127.0.0.1:18083', reuseExistingServer: false, timeout: 30_000 } : dev.webServer,
  use: { ...dev.use, baseURL: dist ? 'http://127.0.0.1:18083' : dev.use?.baseURL },
});
