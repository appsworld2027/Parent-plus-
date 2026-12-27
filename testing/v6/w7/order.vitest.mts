import { defineConfig } from 'vitest/config';
export default defineConfig({ define: { __DEV__: 'false' }, test: { include: ['testing/v6/w7/order-*.check.ts'], environment: 'node', testTimeout: 280000 } });
