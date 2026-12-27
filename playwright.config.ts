import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';

// Hosted checks exercise the deployed bundle with the same fictional transport.
// Keep the default local runner unchanged when no external URL is provided.
const hostedURL = process.env.PLAYWRIGHT_BASE_URL;

// One locked spec (SS-12) makes its own production build from this process's settings, so the switch is set here as well as for the web server.
// testing/v6/production.spec.ts makes the same promise for a production build with V6 on.
process.env.EXPO_PUBLIC_COACH_V6 ??= 'off';

export default defineConfig({
  testDir: '.',
  // e2e/ as before, plus the independent V4 browser specs (testing/v4/e2e).
  testMatch: ['e2e/**/*.spec.ts', 'testing/v4/e2e/**/*.spec.ts'],
  // Q5 cross-cutting audit is long (11 screens x 4 sizes); it runs in qa/hosted/playwright.config.ts, not in CI e2e.
  testIgnore: ['e2e/qa-hosted/**'],
  outputDir: process.env.QA_E2E_OUTPUT_DIR || 'test-results',
  fullyParallel: false,
  // Our own server builds the app when it is first asked for it: about 25 seconds on GitHub, which the first test paid out of its 30 (#909, 26 Dec 2026).
  globalSetup: hostedURL ? undefined : resolve(__dirname, 'testing/v6/firstBuild.ts'),
  use: {
    baseURL: hostedURL ?? 'http://127.0.0.1:18081',
    viewport: { width: 412, height: 915 },
    trace: 'retain-on-failure',
    screenshot: process.env.QA_CAPTURE_E2E_SHOTS === 'true' ? 'on' : 'off',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {},
  },
  webServer: hostedURL ? undefined : {
    command: 'npm run web -- --host localhost --port 18081 --clear',
    url: 'http://127.0.0.1:18081',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', EXPO_PUBLIC_APP_ENV: 'test',
      // One file with everything: the development server repeats what parts share in each of them, about 60 MB a test. The parts themselves are tested on a production build (testing/v6/production.spec.ts, QA-DEF-1101).
      EXPO_NO_METRO_LAZY: '1',
      EXPO_PUBLIC_ENABLE_PARENT_ATTENDANCE: 'true',
      // V4+ is on by default; the V4 e2e/acceptance specs pin V4 screens, so they run with the kill switch (src/space/flag.ts).
      EXPO_PUBLIC_PERSONALISED_SPACE: 'off',
      // Same for V6: these specs pin the earlier screens. V6 screens are compared with the prototype in playwright.v6.config.ts.
      EXPO_PUBLIC_COACH_V6: 'off',
      // The interface preview (app shell with no account) is a developer tool: e2e specs that use it opt in here; real builds never show it.
      EXPO_PUBLIC_DEV_PREVIEW: '1',
      // Fixtures only: all authentication tests intercept this domain.
      EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_public_test_key',
    },
  },
});
