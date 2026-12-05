import base from '../../playwright.config';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  ...base,
  // Q5 adds the cross-cutting a11y/responsive/timing spec (records findings, fails only if a screen is unreachable).
  testDir: '../..',
  testMatch: [/qa\/hosted\/headless-live\.spec\.ts$/, /e2e\/qa-hosted\/cross-cutting\.spec\.ts$/],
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
