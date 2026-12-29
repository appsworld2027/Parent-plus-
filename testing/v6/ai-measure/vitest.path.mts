import { defineConfig } from 'vitest/config';
import { ALL_WORDS } from '../../../vitest.config.mts';
// Only the measurement of the whole way: npx vitest run --config testing/v6/ai-measure/vitest.path.mts
export default defineConfig({ resolve: { alias: ALL_WORDS }, test: { include: ['testing/v6/ai-measure/path.measure.ts'], environment: 'node' } });
