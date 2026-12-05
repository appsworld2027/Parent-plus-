import { describe, expect, it } from 'vitest';
// V4-H-01: proves vitest picks up testing/v4 (config wiring, lane L0).
describe('V4 test harness', () => { it('V4-H-01 testing/v4 is included by vitest', () => { expect(true).toBe(true); }); });
