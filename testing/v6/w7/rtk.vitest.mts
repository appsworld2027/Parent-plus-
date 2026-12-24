import { defineConfig } from 'vitest/config';
// Lane RTK: RTE_TREE=<build source> npx vitest run -c testing/v6/w7/rtk.vitest.mts --root .
const at = (p: string) => `${process.cwd()}/tests/support/${p}`;
export default defineConfig({ resolve: { alias: { 'react-native': 'react-native-web', 'react-native-svg': at('svgStub.tsx'), 'react-native-safe-area-context': at('safeAreaStub.tsx'), 'expo-font': at('expoFontStub.ts') } },
  define: { __DEV__: 'false' }, server: { fs: { strict: false } }, test: { setupFiles: ['tests/support/spaceEnvReset.ts'], include: ['testing/v6/w7/rtk-*.check.ts'], environment: 'node', testTimeout: 60000, maxWorkers: 1, fileParallelism: false } });
