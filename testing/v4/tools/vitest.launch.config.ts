import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
// Launch-only database tests (launch: re-enable, DEBT-21). Not part of `npm run check`; run `npm run check:v4-launch` and move the files back at launch.
export default defineConfig({ root: fileURLToPath(new URL('../../..', import.meta.url)), test: { maxWorkers: 1, fileParallelism: false, hookTimeout: 120000, testTimeout: 60000, include: ['testing/v4/launch/**/*.test.ts'] } });
