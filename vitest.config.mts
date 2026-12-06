import { defineConfig } from 'vitest/config';
// hookTimeout/testTimeout: disposable-Postgres (PGlite) suites need more than the 10s default to start when the machine is busy (agents, CI). Timeouts only; no test is skipped or weakened.
export default defineConfig({ test: { maxWorkers: 1, fileParallelism: false, hookTimeout: 120000, testTimeout: 60000, include: ['tests/**/*.test.ts', 'testing/v4/**/*.test.ts'], exclude: ['**/node_modules/**', 'testing/v4/launch/**'] } });
