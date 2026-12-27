import { defineConfig } from 'vitest/config';
export default defineConfig({ define: { __DEV__: 'false' }, test: { include: ['testing/v6/w7/rtl-names.check.ts'], environment: 'node', testTimeout: 60000, maxWorkers: 1, fileParallelism: false } });
