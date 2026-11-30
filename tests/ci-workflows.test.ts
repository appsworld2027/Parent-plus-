// CI scripts: an empty suite or a failed database lab must not look like a pass.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('CI scripts report failures honestly', () => {
  it('CI-05 the browserless report fails when a suite runs no tests', () => {
    expect(readFileSync('scripts/test-report.mjs', 'utf8')).toMatch(/suites\.every\(.*total > 0\)/);
  });
  it('CI-06 qa:lab reports a database-lab failure even when the browser lab passes', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts['qa:lab']).toContain('exit $((a || b))');
  });
});
