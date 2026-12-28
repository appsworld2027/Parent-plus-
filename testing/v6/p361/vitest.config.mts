import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['testing/v6/p361/*.probe.ts'], testTimeout: 300_000, hookTimeout: 300_000 } });
