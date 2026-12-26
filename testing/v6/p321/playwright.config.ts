// P321, independent tester of V6.5. Not part of CI: P321_OUT=<folder> PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> npx playwright test -c testing/v6/p321/playwright.config.ts --trace off
import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: '.', testMatch: ['**/*.probe.ts'], fullyParallel: true, workers: Number(process.env.WORKERS ?? 3), timeout: 90_000, outputDir: `${process.env.P321_OUT}/pw`,
  use: { ignoreHTTPSErrors: true, baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18090', viewport: { width: 390, height: 812 }, trace: 'off', actionTimeout: 6000, timezoneId: 'Asia/Kolkata', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? '/opt/pw-browsers/chromium' } } });
