import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';
import base from './playwright.config';
// Lock 4 (docs/product/coach-v6/04-BUILD-PLAN.md): every built V6 screen is opened next to the locked prototype and compared.
const server = base.webServer && !Array.isArray(base.webServer) ? base.webServer : undefined;
// V6_PORT: another port, when somebody else's run has 18082 (scripts/build-v6-side-by-side.mjs finds a free one). The specs that name the address themselves read PLAYWRIGHT_BASE_URL.
const home = `http://127.0.0.1:${process.env.V6_PORT ?? '18082'}`; if (process.env.V6_PORT) process.env.PLAYWRIGHT_BASE_URL ??= home;
// Ten equal shares by number took from 10 to more than 25 minutes on GitHub, where a part is stopped at 25 (28 Dec 2026, run 52264857402): the last ones hold the camera, Home and the slowest comparisons.
// Ten shares by time then took 9 to more than 25 minutes, and one was stopped with 338 of 360 tests done and none failed (29 Dec 2026, run 52492298812). So there are thirteen now.
// The weights are numbers of tests in listed order, cut so that the measured times of the tests (runs 52492298812, 52487219508 and 52487040872) add up to about 11 minutes in every share, before the start of the machine. Every test still runs exactly once: tests/v6-shares.test.ts. Measured again when a part passes 20 minutes.
if (process.argv.some((a, i, all) => /^(--shard=)?\d+\/13$/.test(a) && (a.startsWith('--shard=') || all[i - 1] === '--shard'))) process.env.PWTEST_SHARD_WEIGHTS ??= '327:126:174:202:242:269:244:222:186:210:182:190:223';
// CI=1 turns live reload off, as on GitHub: a file changed during a run (a merge, another lane) otherwise puts Expo's "Refreshing..." notice over the screen being compared.
export default defineConfig({
  ...base, testDir: 'testing/v6', testMatch: [process.env.V6_WELCOME_PHOTOS ? 'welcome.photo.ts' : '**/*.spec.ts', ...(process.env.V6_GALLERY ? ['gallery.states.ts'] : [])], testIgnore: [], outputDir: 'test-results/v6',
  // Most of a test is waiting for the screen, so two at a time left the computer idle (load 1.1 of 4 cores), and whole files made the parts uneven (3,083 to 3,966 seconds; 26 Dec 2026).
  // Every test opens its own browser context and prototype and shares nothing with another one of its file; one core is left for the server.
  // GitHub's machines are 20 to 44 percent slower on some days, and a test that opens the app for several subjects then passed 30 seconds (28 Dec 2026). The whole test gets more time there; each single expectation keeps its 5 seconds.
  ...(process.env.CI && { timeout: 60_000 }),
  fullyParallel: true, workers: Math.max(2, availableParallelism() - 1),
  globalSetup: resolve(__dirname, 'testing/v6/firstBuild.ts'),
  use: { ...base.use, baseURL: process.env.PLAYWRIGHT_BASE_URL ?? home, viewport: { width: 390, height: 812 }, ...(process.env.V6_GALLERY ? { deviceScaleFactor: 2 } : {}) },
  webServer: server && { ...server, command: `npm run web -- --host localhost --port ${new URL(home).port} --clear`, url: home, env: { ...server.env, CI: '1', EXPO_PUBLIC_COACH_V6: 'on', EXPO_PUBLIC_GOOGLE_AUTH: 'simulated', EXPO_PUBLIC_PERSONALISED_SPACE: 'on',
    // V6_SHARED_SIGN_IN=1: the sign-in shared over tabs, as on the preview; the offline tests read the same switch and expect the words and the one outbox that belong to it (QA-DEF-14609).
    ...(process.env.V6_SHARED_SIGN_IN === '1' && { EXPO_PUBLIC_WEB_PERSIST_SESSION: 'on' }) } },
});
