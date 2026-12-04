import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /write-journeys\.spec\.ts$/,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90000,
  expect: { timeout: 15000 },
  outputDir: '../../qa-results/write-journeys/test-results',
  reporter: [
    ['json', { outputFile: '../../qa-results/write-journeys/results.json' }],
    ['list']
  ],
  use: {
    baseURL: process.env.QA_DEPLOYMENT_URL,
    viewport: { width: 412, height: 915 },
    screenshot: 'off',
    video: 'off',
    trace: 'off'
  }
});
