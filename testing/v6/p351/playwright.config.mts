// P351: TREE=<checkout> P351_OUT=<folder> npx playwright test -c testing/v6/p351/playwright.config.mts --trace off (the app of that checkout runs through server.sh)
import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: '.', testMatch: ['**/*.screen.ts'], fullyParallel: true, workers: Number(process.env.WORKERS ?? 3), timeout: 90_000, outputDir: `${process.env.P351_OUT}/pw`,
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18351', viewport: { width: 390, height: 812 }, trace: 'off', actionTimeout: 6000, timezoneId: 'Asia/Kolkata', launchOptions: { executablePath: '/opt/pw-browsers/chromium' } } });
