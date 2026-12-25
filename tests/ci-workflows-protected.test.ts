// CI: the Git workflows keep checking the development branch and the Coach Plus baseline.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const checks = readFileSync('.github/workflows/checks.yml', 'utf8');
describe('CI keeps the integrated branch and the product baseline checked', () => {
  it('CI-01 a push to MM/development runs full validation, including documentation-only changes', () => {
    const push = checks.slice(checks.indexOf('  push:'), checks.indexOf('  pull_request:'));
    expect(push).toContain('MM/development');
    expect(push).not.toContain('paths-ignore');
  });
  it('CI-02 the baseline and the prototype trace are checked, and a trace problem fails the job', () => {
    expect(checks).toContain('node scripts/check-coach-baseline.mjs');
    expect(checks).toContain('node scripts/check-prototype-trace.mjs --strict');
  });
  it('CI-03 a later merge does not cancel the post-merge run of an earlier one', () => {
    expect(checks).toContain("cancel-in-progress: ${{ github.event_name == 'pull_request' }}");
  });
  it('CI-04 the agent loop requires the jobs that run the type check and unit tests', () => {
    const required = JSON.parse(readFileSync('.ai-org/manifest.json', 'utf8')).loop.requiredChecks;
    expect(required).toEqual(expect.arrayContaining(['foundation', 'browserless-report', 'workspace-concurrency']));
  });
  it('CI-05 the V6 browser tests are their own check, every part runs, and each part has time to spare', () => {
    // Founder decision, 23 Dec 2026: the older browser tests and the V6 ones no longer fit in one 25-minute job.
    const job = (name: string) => checks.split(new RegExp(`^  ${name}:$`, 'm'))[1]!.split(/^  [a-z][\w-]*:$/m)[0]!;
    const minutes = (text: string) => Number(/timeout-minutes: (\d+)/.exec(text)![1]);
    const earlier = job('foundation'), v6 = job('v6-screens');
    expect(earlier).toContain('npx playwright test --reporter=list');
    expect(earlier).not.toMatch(/test:e2e|test:v6/);
    const parts = JSON.parse(/part: (\[[^\]]+\])/.exec(v6)![1]!) as number[];
    expect(parts).toEqual(parts.map((_, i) => i + 1));
    expect(v6).toContain(`npm run test:v6 -- --shard=\${{ matrix.part }}/${parts.length} --reporter=list`);
    expect(v6).toContain('fail-fast: false'); // one failing part never hides the others
    expect(minutes(earlier)).toBeGreaterThanOrEqual(45); // takes about 19
    expect(minutes(v6)).toBeGreaterThanOrEqual(40); // takes about 13
  });
});
