import { defineConfig } from 'vitest/config';
// Checks of P323 (courses): npx vitest run -c testing/v6/p323/p323.vitest.mts
export default defineConfig({ resolve: { alias: { 'react-native': 'react-native-web' } }, define: { __DEV__: 'false' }, test: { include: ['testing/v6/p323/*.check.ts'], environment: 'node', testTimeout: 60000 } });
