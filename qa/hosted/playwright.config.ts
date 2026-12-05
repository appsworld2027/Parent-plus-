import base from '../../playwright.config';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  ...base,
  // QA standard folder: every read-only, fixture-backed spec in e2e/qa-hosted runs against the preview (Q6, 5 Dec).
  testDir: '../..',
  testMatch: [/qa\/hosted\/headless-live\.spec\.ts$/, /e2e\/qa-hosted\/.*\.spec\.ts$/],
  testIgnore: [],
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  outputDir: '../../qa-results/headless-live/test-results',
  reporter: [
    ['json', { outputFile: '../../qa-results/headless-live/results.json' }],
    ['list']
  ],
  use: {
    ...base.use,
    viewport: { width: 412, height: 915 },
    screenshot: 'off',
    video: 'off',
    trace: 'off'
  }
});
