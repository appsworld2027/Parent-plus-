// V4+ browser journeys (ARCHITECTURE.md: specs live in testing/v4plus/e2e and set the flag on). Extends the root config:
// same local web server and fictional Supabase domain, plus EXPO_PUBLIC_PERSONALISED_SPACE=on.
// Run: npx playwright test -c testing/v4plus/e2e/playwright.config.ts
import { defineConfig } from '@playwright/test';
import base from '../../../playwright.config';

// Marks runs of this config: V4+ journeys need the flag on, so a spec here runs only under this config. Playwright adds
// `**/` to the root testMatch `e2e/**/*.spec.ts`, so the root run (flag off) also finds these files and must not run them.
process.env.V4PLUS_E2E = 'on';
const web = base.webServer && !Array.isArray(base.webServer) ? base.webServer : undefined;
export default defineConfig({
  ...base,
  testDir: '../../..',
  testMatch: ['testing/v4plus/e2e/**/*.spec.ts'],
  testIgnore: [],
  webServer: web ? { ...web, port: undefined, url: 'http://127.0.0.1:18082', command: web.command.replace('18081', '18082'),
    env: { ...(web.env ?? {}), EXPO_PUBLIC_PERSONALISED_SPACE: 'on' } } : undefined,
  use: { ...base.use, baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18082' },
});
