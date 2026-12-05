import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

// DG: the documentation framework stays true (AGENTS.md A12). Scenario IDs DG-01 to DG-05.
describe('documentation governance', () => {
  it('DG-01 scripts/check-docs.mjs reports 0 problems on the repository', () => {
    const out = execFileSync('node', ['scripts/check-docs.mjs'], { encoding: 'utf8' });
    expect(out).toMatch(/ 0 problems/);
  });
  it('DG-02 the check fails on a missing mandatory file (run in an empty git repo)', () => {
    const r = spawnSync('bash', ['-c', 'd=$(mktemp -d) && cd "$d" && git init -q && git commit -q --allow-empty -m x && node "$OLDPWD/scripts/check-docs.mjs"'], { encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('MISSING mandatory file AGENTS.md');
  });
  it('DG-03 CLAUDE.md is a thin pointer that imports AGENTS.md', () => {
    const c = readFileSync('CLAUDE.md', 'utf8');
    expect(c).toMatch(/^@AGENTS\.md\s*$/m);
    expect(c.split('\n').length).toBeLessThanOrEqual(30);
  });
  it('DG-04 AGENTS.md carries the rule classes, the authority order and the branch retirement rule', () => {
    const a = readFileSync('AGENTS.md', 'utf8');
    for (const t of ['ALWAYS', 'CONDITIONAL', 'DEFAULT', 'REFERENCE', 'Authority order', 'Delete/<name>', 'docs/README.md']) expect(a, t).toContain(t);
    expect(readFileSync('BRANCH_MANAGEMENT.md', 'utf8')).toContain('Retirement by rename');
  });
  it('DG-05 the retired documentation files are gone', () => {
    for (const f of ['docs/DOCUMENTATION_OPERATING_SYSTEM.md', 'docs/DOCUMENTATION_STATUS_MAP.md', 'docs/product/ACCOUNT_WIDE_BRANCH_POLICY.md']) expect(existsSync(f), f).toBe(false);
  });
});
