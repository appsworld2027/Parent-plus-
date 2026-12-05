import { defineConfig } from '@playwright/test';
// Screenshot capture only (V6 staff, real shell): same web server and fictional env as the root playwright.config.ts.
export default defineConfig({
  testDir: '.', testMatch: 'shell-capture.spec.ts', outputDir: '../../../../test-results/v6-shell-capture', fullyParallel: false, timeout: 120_000,
  use: { launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}, baseURL: 'http://127.0.0.1:18081', viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 },
  webServer: process.env.V1_NO_SERVER ? undefined : { command: 'npm run web -- --host localhost --port 18081 --clear', url: 'http://127.0.0.1:18081', reuseExistingServer: true, timeout: 180_000,
    env: { EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', EXPO_PUBLIC_APP_ENV: 'test', EXPO_PUBLIC_ENABLE_PARENT_ATTENDANCE: 'true',
      EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_public_test_key' } },
});
