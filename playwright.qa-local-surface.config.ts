import { defineConfig } from '@playwright/test';
import base from './playwright.config';

if (process.env.PLAYWRIGHT_BASE_URL !== undefined || !base.webServer || Array.isArray(base.webServer)) {
  throw new Error('Local surface QA requires an isolated loopback app; unset PLAYWRIGHT_BASE_URL.');
}

export default defineConfig({
  ...base,
  webServer: {
    ...base.webServer,
    env: { ...base.webServer.env, EXPO_PUBLIC_ENABLE_PARENT_ATTENDANCE: 'false' },
  },
  testDir: './qa/local-surface',
  use: {
    ...base.use,
    serviceWorkers: 'block',
  },
});
