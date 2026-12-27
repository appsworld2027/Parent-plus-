// P303 (qa/v6-accept-3): final acceptance of the V6 rules on the local services. Not part of CI.
import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: '.', testMatch: ['**/*.probe.ts'], fullyParallel: true, workers: 1, timeout: 170_000, outputDir: `${process.env.A3_OUT}/pw`,
  use: { ignoreHTTPSErrors: true, baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18092', viewport: { width: 390, height: 812 }, trace: 'off', actionTimeout: 6000, timezoneId: 'Asia/Kolkata', launchOptions: { executablePath: '/opt/pw-browsers/chromium' } } });
