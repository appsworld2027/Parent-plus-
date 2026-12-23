import { defineConfig } from 'vitest/config';
// Lane RTC (Q280 retest 2): what each class band gets from the real course files, and what a held course lets through. Run from the repository root: npx vitest run -c testing/v6/w7/rtc.vitest.mts --root .
const at = (p: string) => `${process.cwd()}/tests/support/${p}`;
export default defineConfig({ resolve: { alias: { 'react-native': 'react-native-web', 'react-native-svg': at('svgStub.tsx'), 'react-native-safe-area-context': at('safeAreaStub.tsx'), 'expo-font': at('expoFontStub.ts') } },
  define: { __DEV__: 'false' }, test: { setupFiles: ['tests/support/spaceEnvReset.ts'], include: ['testing/v6/w7/rtc-*.check.ts'], environment: 'node', testTimeout: 60000, maxWorkers: 1, fileParallelism: false } });
