import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// QI: scripts/qa_import_lanes.py takes the kind of test from the column `surface` (P314, 28 Dec 2026), and never loosens it for a browser row.
const COLS = 'test_id,area,feature,test_type,priority,source,expected_basis,preconditions,steps,expected_result,tester_status,actual_result,tester_evidence,issue_id,environment,commit_sha,date,remark,remark_category,remark_by';
const LANE = 'row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha';
const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
const row = (id: string, surface: string, evidence = 'evidence/x.txt', status = 'PASS') => [id, '12', 'Coach', 'x', surface, 'e', 's', 'a', status, '', evidence, '', 'abc'].map(q).join(',');

function withPack(run: (dir: string, imp: (...a: string[]) => void, lane: (date: string, rows: string[]) => void, pack: () => Record<string, string>[]) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'qi-'));
  try {
    mkdirSync(join(dir, 'scripts')); mkdirSync(join(dir, 'testing/test-pack'), { recursive: true });
    cpSync('scripts/qa_import_lanes.py', join(dir, 'scripts/qa_import_lanes.py'));
    writeFileSync(join(dir, 'testing/test-pack/scenarios.csv'), COLS + '\n');
    const lane = (date: string, rows: string[]) => { const d = join(dir, `testing/results/${date}/Q1-x`); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'RESULTS.csv'), [LANE, ...rows].join('\n') + '\n'); };
    const imp = (...a: string[]) => { execFileSync('python3', [join(dir, 'scripts/qa_import_lanes.py'), ...a]); };
    const pack = () => JSON.parse(execFileSync('python3', ['-c', 'import csv,json,sys;print(json.dumps(list(csv.DictReader(open(sys.argv[1])))))', join(dir, 'testing/test-pack/scenarios.csv')], { encoding: 'utf8' }));
    run(dir, imp, lane, pack);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const kinds = (surfaces: string[]) => { let out: string[] = []; withPack((_d, imp, lane, pack) => { lane('2026-12-28', surfaces.map((s, i) => row(`R${i}`, s))); imp(); out = pack().map(r => r.test_type); }); return out; };

describe('import of QA lanes', () => {
  it('QI-01 rows of the database, the rules and the server functions are not browser tests', () => {
    expect(kinds([
      'Database files of the joined state, disposable database in memory; not the screen',
      'Disposable local database',
      'The V6.6 SQL, a real PostgreSQL 16, two phones at once',
      'Rules (src/v6/memory); not the screen',
      'Safety words; not the screen',
      'Edge Function code with a stand-in service',
    ])).toEqual(['Database', 'Database', 'Database', 'Unit', 'Unit', 'Integration']);
  });
  it('QI-02 whatever names a browser, an app or a screen, or says nothing clear, stays a browser test', () => {
    const s = [
      'The built app in Chromium on real local sign-in, API and database; AI switched off',
      'Local services (Postgres, sign-in, REST), Chromium 390x812',
      'Module in a real browser',
      'App of main, local services with V6.6 SQL',
      'Record sheet, 20 pairs of theme and palette',
      'Rule in app and database',
      'Home and database at 390 wide',
      'Database screen',
      'Parent phone and database',
      'Preview 390px',
      'http://127.0.0.1:18092 (real)',
      'Class rules',
      'Safety words cut off in "You’ll need"',
      'Rules of the class',
      'Today',
      '',
    ];
    expect(kinds(s)).toEqual(s.map(() => 'Browser E2E'));
  });
  it('QI-03 a browser row without a picture is still not proved in the report, a database row is', () => {
    const out = execFileSync('python3', ['-c', `
import sys; sys.path.insert(0,'scripts')
from qa_import_lanes import kind_of
from qa_report import is_ui
print([is_ui({'test_type': kind_of(s)}) for s in ('Class review sheet in Chromium, answers from fixtures', 'Disposable local database', 'Rules; not the screen', 'Edge Function code with a stand-in service')])`], { encoding: 'utf8' });
    expect(out.trim()).toBe('[True, False, False, False]');
  });
  it('QI-05 a JPG named in the evidence counts as the picture of a browser row; a file that is not there does not', () => {
    const out = execFileSync('python3', ['-c', `
import sys, tempfile; from pathlib import Path
sys.path.insert(0,'scripts')
from qa_report import index_screenshots, scenario_screenshots
root = Path(tempfile.mkdtemp()); d = root / 'testing/results/2026-12-28/Q1-x/evidence'; d.mkdir(parents=True)
(d / 'A--one.jpg').write_bytes(b'x'); (d / 'B--two.jpeg').write_bytes(b'x')
shots, _ = index_screenshots(root)
at = 'testing/results/2026-12-28/Q1-x/evidence/'
print([len(scenario_screenshots({'sources': [], 'test_id': i, 'tester_evidence': at + f}, root, shots)) for i, f in (('A', 'A--one.jpg'), ('B', 'B--two.jpeg'), ('C', 'C--gone.jpg'))])`], { encoding: 'utf8' });
    expect(out.trim()).toBe('[1, 1, 0]');
  });
  it('QI-04 --refresh takes the rows of one day again from their lane, and leaves older days and a plain import alone', () => {
    withPack((_d, imp, lane, pack) => {
      lane('2026-12-27', [row('OLD', 'Today')]); lane('2026-12-28', [row('A', 'Today', 'evidence/a.txt', 'FAIL'), row('B', 'Today')]);
      imp();
      lane('2026-12-27', [row('OLD', 'Today', 'evidence/new.png')]); lane('2026-12-28', [row('A', 'Today', 'evidence/a.png'), row('B', 'Today')]);
      imp();
      expect(pack().map(r => r.tester_status)).toEqual(['PASS', 'FAIL', 'PASS']);
      imp('--refresh', '2026-12-28');
      const p = pack();
      expect(p.map(r => r.test_id)).toEqual(['OLD', 'A', 'B']);
      expect(p[0].tester_evidence).toMatch(/x\.txt$/);
      expect(p[1]).toMatchObject({ tester_status: 'PASS', tester_evidence: 'testing/results/2026-12-28/Q1-x/evidence/a.png' });
    });
  });
});
