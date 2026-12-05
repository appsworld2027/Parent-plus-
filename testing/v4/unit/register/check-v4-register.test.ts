import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../../helpers';

const HEAD = 'id,kind,title,test_file,level,phase,last_run_date,result,evidence_path,spec_file,v4_test,blocked_by,notes\n';
function fixture(registerRows: string, files: Record<string, string> = {}) {
  const root = mkdtempSync(join(tmpdir(), 'v4reg-'));
  mkdirSync(join(root, 'testing/v4'), { recursive: true });
  writeFileSync(join(root, 'testing/v4/REGISTER.csv'), HEAD + registerRows);
  for (const [p, c] of Object.entries(files)) { mkdirSync(join(root, p, '..'), { recursive: true }); writeFileSync(join(root, p), c); }
  return root;
}
const run = (root: string) => spawnSync('node', [join(ROOT, 'scripts/check-v4-register.mjs'), '--root', root], { encoding: 'utf8' });

describe('check:v4-register honesty rules', () => {
  it('fails a PASS row with no evidence path', () => {
    const r = run(fixture('S-90,scenario,t,,U,V1,,pass,,,,,\n'));
    expect(r.status).toBe(1); expect(r.stderr).toContain('S-90: PASS without evidence_path');
  });
  it('fails a PASS row whose results.csv has no row for the id', () => {
    const r = run(fixture('S-90,scenario,t,,U,V1,,pass,testing/v4/runs/d-V1,,,,\n', { 'testing/v4/runs/d-V1/results.csv': 'id,result,command\nS-91,pass,x\n' }));
    expect(r.status).toBe(1); expect(r.stderr).toContain('no row for this id');
  });
  it('fails when REGISTER says pass but the run file says fail', () => {
    const r = run(fixture('S-90,scenario,t,,U,V1,,pass,testing/v4/runs/d-V1,,,,\n', { 'testing/v4/runs/d-V1/results.csv': 'id,result,command\nS-90,fail,npx vitest\n' }));
    expect(r.status).toBe(1); expect(r.stderr).toContain('results.csv says "fail"');
  });
  it('accepts a PASS row backed by a run row with a command, and prints counts', () => {
    const r = run(fixture('S-90,contract,t,,U,V1,,pass,testing/v4/runs/d-V1,,,,\nS-91,contract,t,,U,V1,,not run,,,,,\n', { 'testing/v4/runs/d-V1/results.csv': 'id,result,command\nS-90,pass,npx vitest run x\n' }));
    expect(r.status).toBe(0); expect(r.stdout).toMatch(/pass\s+1/); expect(r.stdout).toMatch(/not run\s+1/);
  });
  it('fails an unknown status word, a blocked row without an owner, and duplicate ids', () => {
    const r = run(fixture('S-90,scenario,t,,U,V1,,green,,,,,\nS-91,scenario,t,,U,V1,,blocked,,,,,\nS-91,scenario,t,,U,V1,,not run,,,,,\n'));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('"green" is not one of'); expect(r.stderr).toContain('blocked without blocked_by'); expect(r.stderr).toContain('duplicate id');
  });
  it('fails a blocked() call whose owner is not in the register, and any it.fails/skip/todo', () => {
    const r = run(fixture('S-90,scenario,t,,U,V1,,not run,,,,P31,\n', {
      'testing/v4/unit/a.test.ts': "blocked('P99', 'x', () => {});\n",
      'testing/v4/unit/b.test.ts': "it.todo('later');\n",
    }));
    expect(r.status).toBe(1); expect(r.stderr).toContain("blocked('P99')"); expect(r.stderr).toContain('it.fails / skip / todo');
  });
});
