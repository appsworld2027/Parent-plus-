import { defineConfig } from 'vitest/config';
// Runs the V1-today component tests until the shared component config includes testing/v4/**/*.test.tsx (owned by lane L0).
// Usage: npx vitest run -c testing/v4/unit/today/vitest.today.config.mts
export default defineConfig({
  resolve: { alias: {
    'react-native': 'react-native-web',
    'react-native-svg': new URL('../../../../tests/support/svgStub.tsx', import.meta.url).pathname,
    'expo-font': new URL('../../../../tests/support/expoFontStub.ts', import.meta.url).pathname,
  } },
  test: { root: new URL('../../../../', import.meta.url).pathname, include: ['testing/v4/unit/today/**/*.test.tsx'], environment: 'node', maxWorkers: 1, fileParallelism: false },
});
