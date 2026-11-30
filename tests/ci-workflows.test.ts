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
  it('CI-05 the browserless report fails when a suite runs no tests', () => {
    expect(readFileSync('scripts/test-report.mjs', 'utf8')).toMatch(/suites\.every\(.*total > 0\)/);
  });
  it('CI-06 qa:lab reports a database-lab failure even when the browser lab passes', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts['qa:lab']).toContain('exit $((a || b))');
  });
});
