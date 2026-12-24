import { defineConfig } from 'vitest/config';
// P296: the right thing for each coach, asked of the app's own functions. Run: npx vitest run -c testing/v6/w7/smart/smart.vitest.mts --root .
const at = (p: string) => new URL(`../../../../tests/support/${p}`, import.meta.url).pathname;
export default defineConfig({
  resolve: { alias: { 'react-native': 'react-native-web', 'react-native-svg': at('svgStub.tsx'), 'react-native-safe-area-context': at('safeAreaStub.tsx'), 'expo-font': at('expoFontStub.ts') } },
  define: { __DEV__: 'false' }, test: { include: ['testing/v6/w7/smart/*.check.ts'], environment: 'node', testTimeout: 110000 },
});
