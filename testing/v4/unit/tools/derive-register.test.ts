// Tests for the committed REGISTER derivation (testing/v4/tools/derive-register.mjs). Fictional reports only.
import { describe, expect, it } from 'vitest';
import { collect, derive, scenarioOf } from '../../tools/derive-register.mjs';

const vitest = (files: Record<string, [string, string][]>) => ({ testResults: Object.entries(files).map(([name, tests]) => ({ name: `/repo/${name}`, assertionResults: tests.map(([title, status]) => ({ title, fullName: `S x ${title}`, status })) })) });
const pw = (specs: [string, string, string][]) => ({ suites: [{ file: 'testing/v4/e2e/x.spec.ts', specs: [], suites: [{ title: 'inner', specs: specs.map(([file, title, status]) => ({ title, file, tests: [{ status }] })) }] }] });
const reg = (id: string, over: Record<string, string> = {}) => ({ id, kind: 'scenario', title: 't', test_file: '', level: 'B', phase: 'V1', last_run_date: '', result: 'not run', evidence_path: '', spec_file: '', v4_test: '', blocked_by: '', notes: '', ...over });
const opts = { commit: 'abcdef1234', date: '2026-12-06', runDir: 'testing/v4/runs/2026-12-06-register', command: 'CMD', requiredLegs: {} };

describe('derive-register', () => {
  it('reads the scenario id from the title first, then from the file name', () => {
    expect(scenarioOf('S-07 T3 something', 'testing/v4/unit/x.test.ts')).toBe('S-07');
    expect(scenarioOf('no id here', 'testing/v4/db/hardening/S-45-data.test.ts')).toBe('S-45');
    expect(scenarioOf('V4-CON-01 contract', 'testing/v4/unit/contracts/c.test.ts')).toBeNull();
  });

  it('sorts results into legs by path: db folder, e2e (Playwright) as browser, everything else unit; skipped tests are not counted', () => {
    const legs = collect([vitest({ 'testing/v4/db/a.test.ts': [['S-01 T1', 'passed'], ['S-01 T2 [BLOCKED-BY P9]', 'failed']], 'testing/v4/unit/b.test.tsx': [['S-01 T3', 'passed'], ['S-01 T4', 'skipped']] })], pw([['blocked.ts', 'S-01 T5 [BLOCKED-BY P9]', 'unexpected'], ['x.spec.ts', 'S-01 T6', 'expected'], ['x.spec.ts', 'S-01 T7', 'skipped']]));
    const s = legs.get('S-01');
    expect({ db: s.db, unit: s.unit, browser: s.browser }).toEqual({ db: { pass: 1, red: 1 }, unit: { pass: 1, red: 0 }, browser: { pass: 1, red: 1 } });
    expect([...s.blockers]).toEqual(['P9']);
    expect(s.untagged).toBe(0);
  });

  it('all green gives pass with no blocked_by and the leg detail; a missing browser leg is named NOT RUN', () => {
    const legs = collect([vitest({ 'testing/v4/unit/a.test.ts': [['S-02 T1', 'passed']], 'testing/v4/db/a.test.ts': [['S-02 T2', 'passed']] })], pw([]));
    const { register, results } = derive([reg('S-02', { blocked_by: 'P1', result: 'blocked' })], legs, opts);
    expect(register[0]).toMatchObject({ result: 'pass', blocked_by: '', last_run_date: '2026-12-06', evidence_path: opts.runDir, notes: 'db 1 pass/0 red; unit 1 pass/0 red; browser leg NOT RUN (none written)' });
    expect(results[0]).toEqual({ id: 'S-02', result: 'pass', command: 'CMD', detail: 'db 1 pass/0 red; unit 1 pass/0 red; browser leg NOT RUN (none written)', date: '2026-12-06', commit: 'abcdef12' });
  });

  it('red tests all tagged give blocked with the owners; one untagged red gives fail', () => {
    const legs = collect([vitest({ 'testing/v4/unit/a.test.ts': [['S-03 T1 [BLOCKED-BY P42]', 'failed'], ['S-03 T2 [BLOCKED-BY P31]', 'failed'], ['S-04 T1', 'failed'], ['S-04 T2 [BLOCKED-BY P1]', 'failed']] })], pw([['x.spec.ts', 'S-03 T3', 'expected']]));
    const { register } = derive([reg('S-03'), reg('S-04')], legs, opts);
    expect(register[0]).toMatchObject({ result: 'blocked', blocked_by: 'P31; P42', notes: 'browser 1 pass/0 red; unit 0 pass/2 red' });
    expect(register[1]).toMatchObject({ result: 'fail', blocked_by: 'P1' });
  });

  it('no tests at all, or a required leg with none written, gives not run', () => {
    const legs = collect([vitest({ 'testing/v4/unit/a.test.ts': [['S-46 T1', 'passed']] })], pw([]));
    const { register } = derive([reg('S-05'), reg('S-46')], legs, { ...opts, requiredLegs: { 'S-46': { browser: 'draft lock not built' } } });
    expect(register[0]).toMatchObject({ result: 'not run', notes: 'no V4 test ran' });
    expect(register[1]).toMatchObject({ result: 'not run', notes: 'unit 1 pass/0 red; browser leg NOT RUN (draft lock not built)' });
  });

  it('keeps hand notes (hosted QA, reviews) but replaces the old leg counts; leaves contract rows untouched', () => {
    const legs = collect([vitest({ 'testing/v4/unit/a.test.ts': [['S-06 T1', 'passed']] })], pw([['x.spec.ts', 'S-06 T2', 'expected']]));
    const con = reg('V4-CON-01', { kind: 'contract', result: 'pass', notes: 'kept' });
    const { register, results } = derive([reg('S-06', { notes: 'browser 0 pass/1 red; unit 1 pass/0 red; Q8 hosted 2026-12-05: PASS' }), con], legs, opts);
    expect(register[0].notes).toBe('browser 1 pass/0 red; unit 1 pass/0 red; Q8 hosted 2026-12-05: PASS');
    expect(register[1]).toEqual(con);
    expect(results.map((r: { id: string }) => r.id)).toEqual(['S-06']);
  });

  it('a test with no id in title or file name counts for the one row whose v4_test lists its file; shared files and strays are reported as unmapped', () => {
    const owners = new Map([['testing/v4/unit/g1-privacy.test.ts', ['S-46']], ['testing/v4/unit/shared.test.ts', ['S-01', 'S-02']]]);
    const legs = collect([vitest({ 'testing/v4/unit/g1-privacy.test.ts': [['G1 drafts stay private', 'passed']], 'testing/v4/unit/shared.test.ts': [['shared thing', 'failed']], 'testing/v4/unit/stray.test.ts': [['stray', 'failed'], ['stray ok', 'passed']] })], pw([]), owners);
    expect(legs.get('S-46').unit).toEqual({ pass: 1, red: 0 });
    expect(legs.has('S-01')).toBe(false);
    expect((legs as unknown as { unmapped: unknown }).unmapped).toEqual({ pass: 1, red: 2 });
  });

  it('a flaky Playwright test (passed on retry) counts as red so the register never hides it', () => {
    const legs = collect([], pw([['x.spec.ts', 'S-08 T1', 'flaky']]));
    expect(legs.get('S-08').browser).toEqual({ pass: 0, red: 1 });
  });
});
