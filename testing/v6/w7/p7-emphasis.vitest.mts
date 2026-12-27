import { defineConfig } from 'vitest/config';
export default defineConfig({ define: { __DEV__: 'false' }, test: { include: ['testing/v6/w7/p7-emphasis.check.ts'], environment: 'node', testTimeout: 120000, maxWorkers: 1, fileParallelism: false } });
