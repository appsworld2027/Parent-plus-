// P360: started by run.sh, inside the checkout under test
import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: '.', testMatch: ['**/*.screen.ts'], fullyParallel: true, workers: Number(process.env.WORKERS ?? 2), timeout: 60_000, reporter: 'line', outputDir: `${process.env.P360_OUT}/pw-${process.env.PORT}-${process.env.PROBE}`,
  use: { baseURL: `http://127.0.0.1:${process.env.PORT}`, viewport: { width: 390, height: 812 }, trace: 'off', screenshot: 'on', /* the end of every probe, for the report */ actionTimeout: 6000, timezoneId: 'Asia/Kolkata', launchOptions: { executablePath: '/opt/pw-browsers/chromium', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } } });
