// P101 Batch A: coach and parent screens never point at a "coding partner" (QA-DEF-1908/2207 follow-up).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
describe('auth copy', () => {
  for (const file of ['src/auth/AuthGate.tsx', 'src/auth/AuthProvider.tsx']) it(`${file} has no "coding partner" copy`, () => {
    expect(readFileSync(file, 'utf8')).not.toMatch(/coding partner/i);
  });
});
