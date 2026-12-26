// P267: PostgREST answers P0409 with HTTP 500, so the client's mapping of a 400 answer to 40001 does not run. Every place that knows "it changed meanwhile" must know both codes.
import { expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { shipped } from '../src/library';
import { feeFailure, feeRejected } from '../src/fees/service';
import { identityFailure } from '../src/parent/identity';
import { workshopError } from '../src/workshops/service';
for (const code of ['P0409', '40001']) it(`${code} says that it changed meanwhile`, () => {
  const e = { code, message: 'Fee changed; review current fee' };
  expect(feeFailure(e, 'fallback')).toContain('The fee or balance changed.'); expect(identityFailure(e)).toBe(shipped('student.link-details-changed')); expect(workshopError(e)).toBe('The request timed out or changed elsewhere. Refresh and try again.');
});
for (const code of ['P0409', '40001']) it(`${code} is a refusal: a payment is not left waiting to be sent again`, () => { expect(feeRejected({ code })).toBe(true); });
it('no other place in the app knows only the older code', async () => {
  const { execSync } = await import('node:child_process'), { readFileSync } = await import('node:fs');
  const files = execSync("grep -rl 40001 src --include=*.ts --include=*.tsx", { encoding: 'utf8' }).trim().split('\n');
  expect(files.filter(f => !/P0409|staleCode/.test(readFileSync(f, 'utf8')) && f !== 'src/v6/outbox/attendance.ts')).toEqual([]); // that one makes the code itself
});
it('a connection that was refused or not confirmed asks for nothing the screen does not have (QA-DEF-13531)', () => {
  for (const code of ['22023', 'XX000']) { expect(identityFailure({ code })).not.toMatch(/status|refresh/i); expect(identityFailure({ code })).toMatch(/again/); }
});
