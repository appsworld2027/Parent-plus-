import { defineConfig } from '@playwright/test';
import base from './playwright.config';
// Lock 4 (docs/product/coach-v6/04-BUILD-PLAN.md): every built V6 screen is opened next to the locked prototype and compared.
const server = base.webServer && !Array.isArray(base.webServer) ? base.webServer : undefined;
export default defineConfig({
  ...base, testDir: 'testing/v6', testMatch: ['**/*.spec.ts'], testIgnore: [], outputDir: 'test-results/v6',
  use: { ...base.use, baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18082', viewport: { width: 390, height: 812 } },
  webServer: server && { ...server, command: 'npm run web -- --host localhost --port 18082 --clear', url: 'http://127.0.0.1:18082', env: { ...server.env, EXPO_PUBLIC_COACH_V6: 'on', EXPO_PUBLIC_GOOGLE_AUTH: 'on', EXPO_PUBLIC_PERSONALISED_SPACE: 'on' } },
});
