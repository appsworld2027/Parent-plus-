// P361: my own probes on a running web server. PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> npx playwright test -c testing/v6/p361/app.config.ts --trace off
import { defineConfig } from '@playwright/test'; import base from '../../../playwright.v6.config';
export default defineConfig({ ...base, testDir: '.', testMatch: ['*.app.ts'], webServer: undefined, workers: 3, retries: 0, reporter: 'line', timeout: 40_000, outputDir: '../../../test-results/p361', expect: { timeout: 12_000 } });
