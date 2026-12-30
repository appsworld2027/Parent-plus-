import { afterEach, describe, expect, it } from 'vitest';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { delimiter, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const runnerPath = fileURLToPath(new URL('../scripts/test-report.mjs', import.meta.url));
const tempDirs: string[] = [];

const fakeNpxSource = [
  '#!/usr/bin/env node',
  "const fs = require('node:fs');",
  "const path = require('node:path');",
  'const args = process.argv.slice(2);',
  // With FAKE_TYPES_WAIT the type check ends only once the unit suite has begun.
  "if (args[0] === 'tsc') { const until = Date.now() + 8000; while (process.env.FAKE_TYPES_WAIT && !fs.existsSync('calls.txt') && Date.now() < until) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);",
  "  process.exit(process.env.FAKE_TYPES_WAIT && !fs.existsSync('calls.txt') ? 4 : Number(process.env.FAKE_TYPES_EXIT || 0)); }",
  "if (args[0] !== 'vitest') { console.error('unexpected command'); process.exit(2); }",
  "const suite = args.includes('-c') ? 'COMPONENT' : 'UNIT';",
  "const outputArg = args.find((arg) => arg.startsWith('--outputFile='));",
  "if (!outputArg) { console.error('missing output file'); process.exit(2); }",
  "const outputFile = outputArg.slice('--outputFile='.length);",
  "const shard = (args.find((arg) => arg.startsWith('--shard=')) || '').slice('--shard='.length);",
  "const picked = args.filter((arg) => /^t\\/.*\\.test\\.tsx?$/.test(arg));",
  "fs.appendFileSync('calls.txt', suite + ' ' + (picked.join(',') || shard) + '\\n');",
  "const failing = !process.env.FAKE_COMPONENT_ONLY_SHARD || suite === 'UNIT' || shard === process.env.FAKE_COMPONENT_ONLY_SHARD;",
  // Overlap probe: each suite announces itself, then waits for the other one. Run one after the other, the first waits in vain.
  "if (process.env.FAKE_NEED_OVERLAP === 'true') {",
  "  const other = suite === 'UNIT' ? 'COMPONENT' : 'UNIT';",
  "  fs.writeFileSync('started-' + suite, '');",
  '  const until = Date.now() + 8000;',
  "  while (!fs.existsSync('started-' + other) && Date.now() < until) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);",
  "  if (!fs.existsSync('started-' + other)) { console.error('suites did not overlap'); process.exit(3); }",
  '}',
  "const shouldWrite = !failing || process.env['FAKE_' + suite + '_WRITE'] !== 'false';",
  'if (shouldWrite) {',
  "  const assertionFailed = failing && process.env['FAKE_' + suite + '_ASSERTION_FAIL'] === 'true';",
  '  const report = {',
  '    numTotalTests: 1,',
  '    numPassedTests: assertionFailed ? 0 : 1,',
  '    numFailedTests: assertionFailed ? 1 : 0,',
  '    numPendingTests: 0,',
  '    numTodoTests: 0,',
  "    testResults: (picked.length ? picked.filter((name) => name !== process.env.FAKE_LEFT_OUT) : [suite.toLowerCase() + '.test.ts']).map((name) => ({ name, assertionResults: [{ fullName: suite + ' fake assertion', status: assertionFailed ? 'failed' : 'passed', failureMessages: assertionFailed ? ['assertion failed'] : [] }] })),",
  '  };',
  '  fs.mkdirSync(path.dirname(outputFile), { recursive: true });',
  '  fs.writeFileSync(outputFile, JSON.stringify(report));',
  '}',
  "if (process.env['FAKE_' + suite + '_LOST']) fs.writeFileSync(process.env.REPORT_LOST_ERRORS, JSON.stringify([process.env['FAKE_' + suite + '_LOST']]));",
  "process.exit(Number((failing && process.env['FAKE_' + suite + '_EXIT']) || 0));",
].join('\n');

function makeSandbox(overrides: Record<string, string> = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'parent-plus-test-report-'));
  tempDirs.push(cwd);
  const bin = join(cwd, 'bin');
  mkdirSync(bin, { recursive: true });
  const fakeNpx = join(bin, 'npx');
  writeFileSync(fakeNpx, fakeNpxSource, 'utf8');
  chmodSync(fakeNpx, 0o755);
  mkdirSync(join(cwd, 'reports'), { recursive: true });

  return {
    cwd,
    env: {
      ...process.env,
      CI: 'false',
      GITHUB_STEP_SUMMARY: '',
      TEST_PART: '', TEST_FILES: '', UNIT_FILES: '', COMPONENT_FILES: '', // on GitHub this file itself runs in a share
      PATH: `${bin}${delimiter}${process.env.PATH || ''}`,
      ...overrides,
    },
  };
}

function executeReport(overrides: Record<string, string> = {}) {
  const sandbox = makeSandbox(overrides);
  const result = spawnSync(process.execPath, [runnerPath], {
    cwd: sandbox.cwd,
    env: sandbox.env,
    encoding: 'utf8',
    timeout: 30000,
  });
  const report = readFileSync(join(sandbox.cwd, 'reports', 'test-report.md'), 'utf8');
  return { ...sandbox, result, report };
}

afterEach(() => {
  for (const directory of tempDirs.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('test-report runner integrity', () => {
  it('passes only when typecheck and both fresh Vitest reports succeed', () => {
    const { result, report } = executeReport();
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(report).toContain('Overall: PASS');
    expect(report).toContain('| **All** | | **10** | **10** | **0** | **0** | **PASS** | |');
  });

  it('runs the component suite in eight parts that together are the whole suite, once each, and writes one component.json', () => {
    const { cwd, report } = executeReport();
    expect(readFileSync(join(cwd, 'calls.txt'), 'utf8').trim().split('\n').map(l => l.trim()).sort()).toEqual([...Array.from({ length: 8 }, (_, i) => `COMPONENT ${i + 1}/8`), 'UNIT']);
    expect(report).toContain('| Component and journey | 8 | 8 | 8 | 0 | 0 | PASS | 0 |');
    const json = JSON.parse(readFileSync(join(cwd, 'reports', 'component.json'), 'utf8')); expect(json.testResults).toHaveLength(8); expect([json.numTotalTests, json.numPassedTests, json.numFailedTests]).toEqual([8, 8, 0]);
  });

  it('shared over three machines, every unit and component part runs once, and the types run on the first', () => {
    const calls: string[] = [], reports: string[] = [];
    for (const n of [1, 2, 3]) { const { cwd, report, result } = executeReport({ TEST_PART: `${n}/3` }); expect(result.status).toBe(0); reports.push(report); calls.push(...readFileSync(join(cwd, 'calls.txt'), 'utf8').trim().split('\n')); }
    expect(calls.sort()).toEqual([...Array.from({ length: 8 }, (_, i) => `COMPONENT ${i + 1}/8`), 'UNIT 1/3', 'UNIT 2/3', 'UNIT 3/3']);
    expect(reports.map((r) => r.includes('| TypeScript |'))).toEqual([true, false, false]);
    expect(executeReport({ TEST_PART: '1/3', FAKE_TYPES_EXIT: '2' }).result.status).toBe(1);
  });

  describe('only the files a change affects (TEST_FILES=1)', () => {
    const some = (unit: string, component: string, more = {}) => { const r = executeReport({ TEST_FILES: '1', UNIT_FILES: unit, COMPONENT_FILES: component, ...more }), calls = join(r.cwd, 'calls.txt'); return { ...r, calls: existsSync(calls) ? readFileSync(calls, 'utf8').trim().split('\n').sort() : [] }; };
    it('runs exactly these files, each once, also shared over machines', () => {
      const one = some('t/a.test.ts t/b.test.ts', 't/c.test.tsx'); expect(one.result.status, one.report).toBe(0); expect(one.calls).toEqual(['COMPONENT t/c.test.tsx', 'UNIT t/a.test.ts,t/b.test.ts']);
      const files = [...'abcdefghij'].map(l => `t/${l}.test.tsx`), ran = [1, 2, 3].flatMap(n => some('t/u.test.ts t/v.test.ts t/w.test.ts', files.join(' '), { TEST_PART: `${n}/3` }).calls);
      expect(ran.filter(c => c.startsWith('COMPONENT')).flatMap(c => c.split(' ')[1]!.split(',')).sort()).toEqual(files); expect(ran.filter(c => c.startsWith('UNIT'))).toHaveLength(3);
    });
    it('an empty list leaves that suite out by name and still checks the types', () => {
      const none = some('', ''); expect(none.result.status, none.report).toBe(0); expect(none.calls).toEqual([]); expect(none.report).toContain('(none affected)'); expect(none.report).toMatch(/\| TypeScript \|/);
      expect(some('', '', { FAKE_TYPES_EXIT: '2' }).result.status).toBe(1);
    });
    it('a failing file, and a chosen file that did not run, fail the run', () => {
      expect(some('t/a.test.ts', '', { FAKE_UNIT_EXIT: '1' }).result.status).toBe(1);
      const lost = some('t/a.test.ts t/b.test.ts', '', { FAKE_LEFT_OUT: 't/b.test.ts' }); expect(lost.result.status).toBe(1); expect(lost.report).toContain('did not run:** t/b.test.ts');
    });
  });
  it.each(['4/3', '0/3', 'x', '1/9'])('a share that cannot be right (%s) stops the run instead of leaving tests out', (share) => {
    const sandbox = makeSandbox({ TEST_PART: share });
    expect(spawnSync(process.execPath, [runnerPath], { cwd: sandbox.cwd, env: sandbox.env, encoding: 'utf8', timeout: 30000 }).status).not.toBe(0);
  });

  it.each([
    ['writes no report', { FAKE_COMPONENT_WRITE: 'false', FAKE_COMPONENT_EXIT: '9' }, 'No fresh JSON report was produced'],
    ['exits non-zero', { FAKE_COMPONENT_EXIT: '17' }, 'process exited with code 17'],
    ['has a failed assertion', { FAKE_COMPONENT_ASSERTION_FAIL: 'true' }, 'assertion failed'],
  ])('fails when only the last part of the component suite %s', (_, how, why) => {
    const { result, report } = executeReport({ ...how, FAKE_COMPONENT_ONLY_SHARD: '8/8' });
    expect(result.status).toBe(1); expect(report).toContain('Overall: FAIL'); expect(report).toContain(why);
  });

  it('does not reuse a stale passing JSON report when the current runner fails before writing output', () => {
    const sandbox = makeSandbox({ FAKE_UNIT_WRITE: 'false', FAKE_UNIT_EXIT: '9' });
    writeFileSync(
      join(sandbox.cwd, 'reports', 'unit.json'),
      JSON.stringify({ numTotalTests: 1, numPassedTests: 1, numFailedTests: 0, testResults: [] }),
      'utf8',
    );
    const result = spawnSync(process.execPath, [runnerPath], {
      cwd: sandbox.cwd,
      env: sandbox.env,
      encoding: 'utf8',
      timeout: 30000,
    });
    const report = readFileSync(join(sandbox.cwd, 'reports', 'test-report.md'), 'utf8');

    expect(result.status).toBe(1);
    expect(report).toContain('No fresh JSON report was produced');
    expect(report).toContain('process exited with code 9');
    expect(report).toContain('Overall: FAIL');
  });

  it('fails when Vitest exits non-zero even if it writes a passing JSON summary', () => {
    const { result, report } = executeReport({ FAKE_UNIT_EXIT: '17' });
    expect(result.status).toBe(1);
    expect(report).toContain('process exited with code 17');
    expect(report).toContain('Runner | Exit code');
    expect(report).toContain('Overall: FAIL');
  });

  it('fails when the JSON summary contains failed assertions even if the process exits zero', () => {
    const { result, report } = executeReport({ FAKE_UNIT_ASSERTION_FAIL: 'true' });
    expect(result.status).toBe(1);
    expect(report).toContain('assertion failed');
    expect(report).toContain('Overall: FAIL');
  });

  it('runs the unit and component suites side by side, so the report stays inside the CI time limit', () => {
    const { result, report } = executeReport({ FAKE_NEED_OVERLAP: 'true' });
    expect(report).toContain('Overall: PASS');
    expect(result.status).toBe(0);
  });

  it('names an error that no test caught, although every test passed (vitest ends with 1 and its JSON says nothing)', () => {
    const { result, report } = executeReport({ FAKE_UNIT_EXIT: '1', FAKE_UNIT_LOST: 'TypeError: from a timer' });
    expect(result.status).toBe(1); expect(report).toContain('Overall: FAIL'); expect(report).toContain('Unit and in-memory database — Error outside the tests:** TypeError: from a timer'); expect(report).toContain('process exited with code 1');
  });

  it('checks the types beside the unit suite, not before it', () => {
    const { result, report } = executeReport({ FAKE_TYPES_WAIT: 'true' });
    expect(report).toContain('| TypeScript | 0 | 1 | 1 | 0 | 0 | PASS | 0 |'); expect(result.status).toBe(0);
  });

  it('fails when only the types fail, and still tells the result of every suite', () => {
    const { result, report } = executeReport({ FAKE_TYPES_EXIT: '2' });
    expect(result.status).toBe(1); expect(report).toContain('Overall: FAIL'); expect(report).toContain('TypeScript runner:** process exited with code 2');
    expect(report).toContain('| Component and journey | 8 | 8 | 8 | 0 | 0 | PASS | 0 |'); expect(report).toContain('| Unit and in-memory database | 1 | 1 | 1 | 0 | 0 | PASS | 0 |');
  });

  it('still fails when only the component suite fails', () => {
    const { result, report } = executeReport({ FAKE_COMPONENT_EXIT: '5' });
    expect(result.status).toBe(1);
    expect(report).toContain('process exited with code 5');
    expect(report).toContain('Overall: FAIL');
  });
});
