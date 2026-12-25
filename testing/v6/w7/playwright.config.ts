// Independent W7 tests (P280). Not part of CI: run with
//   PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> npx playwright test -c testing/v6/w7/playwright.config.ts --trace off
// against a static export of the build under test (see testing/v6/w7/README.md).
import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: '.', testMatch: ['**/*.probe.ts'], fullyParallel: true, workers: Number(process.env.W7_WORKERS ?? 2), timeout: 120_000, outputDir: process.env.W7_OUT ?? '../../../test-results/w7',
  use: { ignoreHTTPSErrors: true, baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18090', viewport: { width: 390, height: 812 }, trace: 'off', actionTimeout: 3000, launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {} } });
