// V4+ browser journeys (ARCHITECTURE.md: specs live in testing/v4plus/e2e and set the flag on). Extends the root config:
// same local web server and fictional Supabase domain, plus EXPO_PUBLIC_PERSONALISED_SPACE=on.
// Run: npx playwright test -c testing/v4plus/e2e/playwright.config.ts
import { defineConfig } from '@playwright/test';
import base from '../../../playwright.config';

// V4+ journeys are named *.e2e.ts: Playwright adds `**/` to the root testMatch `e2e/**/*.spec.ts`, so a *.spec.ts here
// would also run under the root config with the flag off, where a flag-on journey cannot pass.
const web = base.webServer && !Array.isArray(base.webServer) ? base.webServer : undefined;
export default defineConfig({
  ...base,
  testDir: '../../..',
  testMatch: ['testing/v4plus/e2e/**/*.e2e.ts'],
  testIgnore: ['**/.claude/**', '**/perf-*.e2e.ts'], // .claude/skills copies must never be collected (P137); perf specs run only through playwright.perf.config.ts (production export)
  webServer: web ? { ...web, port: undefined, url: 'http://127.0.0.1:18082', command: web.command.replace('18081', '18082'),
    env: { ...(web.env ?? {}), EXPO_PUBLIC_PERSONALISED_SPACE: 'on' } } : undefined,
  use: { ...base.use, baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18082' },
});
