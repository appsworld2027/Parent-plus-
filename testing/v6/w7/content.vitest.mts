import { defineConfig } from 'vitest/config';
// Lane CNT (Q280 round 3): what a coach of each subject gets, asked of the app's own functions. Run: npx vitest run -c testing/v6/w7/content.vitest.mts --root .
const at = (p: string) => new URL(`../../../tests/support/${p}`, import.meta.url).pathname;
export default defineConfig({
  resolve: { alias: { 'react-native': 'react-native-web', 'react-native-svg': at('svgStub.tsx'), 'react-native-safe-area-context': at('safeAreaStub.tsx'), 'expo-font': at('expoFontStub.ts') } },
  define: { __DEV__: 'false' }, test: { include: ['testing/v6/w7/content-*.check.ts'], environment: 'node', testTimeout: 60000, maxWorkers: 1, fileParallelism: false },
});
