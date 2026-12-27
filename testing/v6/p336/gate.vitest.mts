// P336: the check of lane GAT (testing/v6/w7/courses-gate.check.ts, app and database) with my own lines. GATE_OUT=<folder> npx vitest run -c testing/v6/p336/gate.vitest.mts --root .
import { mergeConfig } from 'vitest/config';
import base from '../w7/courses-gate.vitest.mts';
export default mergeConfig(base, { plugins: [{ name: 'p336-lines', enforce: 'pre', resolveId: (id: string) => id.endsWith('courses-gate.lines.json') ? new URL('./lines.json', import.meta.url).pathname : null }] });
