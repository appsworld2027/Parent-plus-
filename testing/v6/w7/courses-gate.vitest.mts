import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';
// Lane GAT (Q280 round 4): the course library's gate, check and picker. Run from the repository root, for any checkout that holds src/curriculum/check.ts:
//   GATE_TREE=<path of the checkout> GATE_OUT=<folder for the results> npx vitest run -c testing/v6/w7/courses-gate.vitest.mts --root .
// Without GATE_TREE it tests this checkout.
const tree = resolve(process.env.GATE_TREE ?? '.'), at = (p: string) => `${tree}/tests/support/${p}`;
export default defineConfig({
  resolve: { preserveSymlinks: true, alias: { 'react-native': 'react-native-web', 'react-native-svg': at('svgStub.tsx'), 'react-native-safe-area-context': at('safeAreaStub.tsx'), 'expo-font': at('expoFontStub.ts') } },
  define: { __DEV__: 'false' }, server: { fs: { strict: false } },
  test: { include: ['testing/v6/w7/courses-gate*.check.ts'], environment: 'node', testTimeout: 600000, hookTimeout: 600000, maxWorkers: 1, fileParallelism: false },
});
