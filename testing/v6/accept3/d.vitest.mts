import { defineConfig } from 'vitest/config';
export default defineConfig({ define: { __DEV__: 'false' }, test: { include: ['testing/v6/accept3/[deghi]-*.check.ts'], environment: 'node', testTimeout: 90000, maxWorkers: 1, fileParallelism: false } });
