import { defineConfig } from 'vitest/config';
// Browserless component tests: React Native components render through react-native-web + react-dom/server (no browser, no device).
// testTimeout: same value and reason as vitest.config.mts (a busy machine); no test is skipped or weakened.
export default defineConfig({
  resolve: { alias: {
    '../words/here': new URL('./tests/support/allWords.ts', import.meta.url).pathname, // as in vitest.config.mts
    'react-native': 'react-native-web',
    'react-native-svg': new URL('./tests/support/svgStub.tsx', import.meta.url).pathname,
    'react-native-safe-area-context': new URL('./tests/support/safeAreaStub.tsx', import.meta.url).pathname,
    'expo-secure-store': new URL('./tests/support/secureStoreStub.ts', import.meta.url).pathname,
    'expo-font': new URL('./tests/support/expoFontStub.ts', import.meta.url).pathname,
  } },
  // pool: as in vitest.config.mts.
  test: { pool: 'vmForks', vmMemoryLimit: '1500MB', setupFiles: ['tests/support/freshProcess.ts', 'tests/support/spaceEnvReset.ts'], include: ['tests/component/**/*.test.tsx', 'testing/v4/**/*.test.tsx'], environment: 'node', testTimeout: 60000, maxWorkers: 1, fileParallelism: false },
});
