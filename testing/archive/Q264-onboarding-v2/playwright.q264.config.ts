// Q264 independent QA config. Run from repo root:
//   PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test -c testing/results/2026-12-21/Q264-onboarding-v2/playwright.q264.config.ts
// PLAYWRIGHT_BASE_URL = preview URL of the announced SHA; otherwise the repo's local Expo web server is started (fixture backend, no network).
import { defineConfig } from '@playwright/test';
const hosted = process.env.PLAYWRIGHT_BASE_URL;
export default defineConfig({
  testDir: '.', testMatch: ['onboarding-v2.q264.spec.ts'], fullyParallel: false, workers: 1, timeout: 60_000,
  outputDir: '/tmp/q264-pw', reporter: [['list'], ['json', { outputFile: 'run.json' }]],
  use: { baseURL: hosted ?? 'http://127.0.0.1:18081', viewport: { width: 390, height: 844 }, deviceScaleFactor: 1,
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {} },
  webServer: hosted ? undefined : { command: 'npm run web -- --host localhost --port 18081 --clear', url: 'http://127.0.0.1:18081', timeout: 180_000, reuseExistingServer: true,
    env: { EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', EXPO_PUBLIC_APP_ENV: 'test', EXPO_PUBLIC_PERSONALISED_SPACE: 'off', EXPO_PUBLIC_DEV_PREVIEW: '1',
      EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_public_test_key' } },
});
