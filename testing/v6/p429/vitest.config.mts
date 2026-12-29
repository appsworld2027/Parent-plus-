// The probes of P429: npx vitest run -c testing/v6/p429/vitest.config.mts <name>
import base from '../../../vitest.component.config.mts';
import { mergeConfig } from 'vitest/config';
const c = mergeConfig(base as object, { test: { testTimeout: 180_000 } }) as { test: { include: string[] } };
c.test.include = ['testing/v6/p429/*.probe.test.{ts,tsx}'];
export default c;
