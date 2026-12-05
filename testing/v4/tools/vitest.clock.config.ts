import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
// Not part of `npm run check` (full suite, slow). Run: SHIFT_DAYS=60 npm run check:v4-clock  (also try 400). Every failure is a clock-dependent test.
export default defineConfig({
  root: fileURLToPath(new URL('../../..', import.meta.url)),
  test: { maxWorkers: 1, fileParallelism: false, hookTimeout: 120000, testTimeout: 60000,
    setupFiles: [fileURLToPath(new URL('./clock-shift.ts', import.meta.url))], include: ['tests/**/*.test.ts', 'testing/v4/**/*.test.ts'], exclude: ['**/node_modules/**'] },
});
