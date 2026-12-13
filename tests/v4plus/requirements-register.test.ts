// Enforces docs/product/coach-v4plus/REQUIREMENTS-REGISTER.csv (every V4+ requirement recorded with module, wave, status and paths).
// The checker is scripts/check-v4plus-register.mjs (npm run check:v4plus-register, part of npm run check).
// Each failure mode runs the script against a tiny fixture repository in a temp folder.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const script = join(repo, 'scripts', 'check-v4plus-register.mjs');

const HEADER = 'id,title,area,module_no,module_name,phase,wave,task,status,code_paths,test_paths,acceptance_ref,perf_or_scale_note';
const MASTER = [
  '| ID | Feature | Functionality |',
  '| ---- | ---- | ---- |',
  '| 1.01 | Coach identity profile | Name. |',
  '| 4.01 | Breathing room | Gaps. |',
].join('\n');
type Row = Record<string, string>;
const base = (): Row[] => [
  { id: '1.01', title: 'Coach identity profile', area: 'platform', module_no: '1', module_name: 'Coach Profile', phase: 'P0', wave: 'W0', task: 'W0.5', status: 'Done',
    code_paths: 'src/persona/derive.ts', test_paths: 'tests/v4plus/persona.test.ts', acceptance_ref: 'docs/product/coach-v4plus/03-MODULE-SPECS.md#1.01', perf_or_scale_note: '' },
  { id: '4.01', title: 'Breathing room', area: 'insights', module_no: '24', module_name: 'Insights Engine', phase: 'P3', wave: 'W4', task: 'W4', status: 'To do',
    code_paths: 'new:src/insights/replace.ts', test_paths: 'new:tests/v4plus/replace.test.ts', acceptance_ref: 'docs/product/coach-v4plus/03-MODULE-SPECS.md#4.01', perf_or_scale_note: '' },
];
const PLAN = '# Plan\n### W0 — Foundations\nIDs: 1.01\n### W4 — Long-term\nIDs: 4.01\n';

const roots: string[] = [];
afterEach(() => { for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true }); });

function csvCell(v: string) { return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }
const CONTRACTS = '#### 1. Coach Profile\n7. **Requirements · wave**: 1.01, 1.05–1.07 · W0.\n#### 24. Insights Engine\n7. **Requirements · wave**: 4.01–4.11 · W0.\n';
function fixture(rows: Row[] = base(), plan = PLAN, master = MASTER, header = HEADER, testText = "it('display name (1.01)')\n", contracts: string | null = CONTRACTS) {
  const root = mkdtempSync(join(tmpdir(), 'v4p-reg-'));
  roots.push(root);
  const put = (p: string, text: string) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), text); };
  put('docs/product/coach-v4plus/sources/01-feature-master-list.md', master);
  put('docs/engineering/coach-v4plus/BUILD-PLAN.md', plan);
  const cols = header.split(',');
  put('docs/product/coach-v4plus/REQUIREMENTS-REGISTER.csv', [header, ...rows.map(r => cols.map(c => csvCell(r[c] ?? '')).join(','))].join('\n') + '\n');
  put('src/persona/derive.ts', 'export {};\n');
  put('tests/v4plus/persona.test.ts', testText);
  if (contracts !== null) put('docs/engineering/coach-v4plus/MODULE-CONTRACTS.md', contracts);
  return root;
}
function run(root: string): { code: number; out: string } {
  try { return { code: 0, out: execFileSync(process.execPath, [script, '--root', root], { encoding: 'utf8', stdio: 'pipe' }) }; }
  catch (e) { const err = e as { status: number; stdout: string; stderr: string }; return { code: err.status, out: `${err.stdout}${err.stderr}` }; }
}
const edit = (i: number, patch: Row) => { const rows = base(); rows[i] = { ...rows[i], ...patch }; return rows; };

describe('check-v4plus-register: a valid register passes', () => {
  it('passes and prints counts by status and by wave', () => {
    const r = run(fixture());
    expect(r.out).toContain('OK');
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/Done\s+1/);
    expect(r.out).toMatch(/W4/);
  });
});

describe('check-v4plus-register: each failure mode fails', () => {
  it('an ID in the master list is missing from the register', () => {
    const r = run(fixture(base().slice(0, 1), '# Plan\n### W0\nIDs: 1.01\n'));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: missing from the register/);
  });
  it('an ID appears twice', () => {
    const rows = base(); rows.push({ ...rows[1] });
    const r = run(fixture(rows));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: duplicate/);
  });
  it('an ID in the register is not in the master list', () => {
    const rows = base(); rows.push({ ...rows[1], id: '9.99', acceptance_ref: 'docs/product/coach-v4plus/03-MODULE-SPECS.md#9.99' });
    const r = run(fixture(rows, PLAN + 'IDs: 9.99\n'));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/9\.99: not in the master list/);
  });
  it.each(['title', 'area', 'module_no', 'module_name', 'phase', 'wave', 'task', 'status', 'code_paths', 'test_paths', 'acceptance_ref'])('required column %s is empty', col => {
    const r = run(fixture(edit(1, { [col]: '' })));
    expect(r.code).toBe(1);
    expect(r.out).toContain(`4.01: ${col} is empty`);
  });
  it('a required column is missing from the header', () => {
    const r = run(fixture(base(), PLAN, MASTER, HEADER.replace(',task', '')));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/column task missing/);
  });
  it.each(['0', '33', 'x', '2.5'])('module_no %s is not 1–32', n => {
    const r = run(fixture(edit(1, { module_no: n })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: module_no .* not 1–32/);
  });
  it.each(['W7', 'w4', 'P3', 'W'])('wave %s is invalid', w => {
    const r = run(fixture(edit(1, { wave: w })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: wave .* invalid/);
  });
  it.each(['done', 'Todo', 'PASS', 'In progress'])('status %s is invalid', s => {
    const r = run(fixture(edit(1, { status: s })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: status .* invalid/);
  });
  it('area outside the six areas plus platform is invalid', () => {
    const r = run(fixture(edit(1, { area: 'growth' })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: area .* invalid/);
  });
  it('a Done row whose code path does not exist', () => {
    const r = run(fixture(edit(0, { code_paths: 'src/persona/missing.ts' })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/1\.01: path src\/persona\/missing\.ts does not exist/);
  });
  it('a Done row whose test path does not exist', () => {
    const r = run(fixture(edit(0, { test_paths: 'tests/v4plus/missing.test.ts' })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/1\.01: path tests\/v4plus\/missing\.test\.ts does not exist/);
  });
  it('a Done row may not rely on a planned (new:) path', () => {
    const r = run(fixture(edit(0, { test_paths: 'new:tests/v4plus/later.test.ts' })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/1\.01: Done .* planned path/);
  });
  it('a Done row needs a code path under src/', () => {
    const r = run(fixture(edit(0, { code_paths: 'tests/v4plus/persona.test.ts' })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/1\.01: Done needs a code path under src\//);
  });
  it('a BUILD-PLAN wave does not name an ID assigned to it', () => {
    const r = run(fixture(base(), '# Plan\n### W0\nIDs: 1.01\n### W4\nIDs: none\n'));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: BUILD-PLAN wave W4 does not name it/);
  });
  it('a BUILD-PLAN wave names an ID the register puts in another wave', () => {
    const r = run(fixture(base(), '# Plan\n### W0\nIDs: 1.01, 4.01\n### W4\nIDs: 4.01\n'));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: BUILD-PLAN wave W0 names it but the register says W4/);
  });
  it('acceptance_ref must point at the ID in 03-MODULE-SPECS.md', () => {
    const r = run(fixture(edit(1, { acceptance_ref: 'docs/product/coach-v4plus/03-MODULE-SPECS.md#4.02' })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: acceptance_ref/);
  });
  it('title must match the master list', () => {
    const r = run(fixture(edit(1, { title: 'Something else' })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: title .* master list/);
  });
});

describe('check-v4plus-register: Done evidence and module ownership', () => {
  it('a Done row whose named tests never mention the ID fails', () => {
    const r = run(fixture(base(), PLAN, MASTER, HEADER, "it('display name')\n"));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/1\.01: Done but no named test file mentions 1\.01/);
  });
  it('the register module must list the ID in its MODULE-CONTRACTS field 7 (ranges expanded)', () => {
    const r = run(fixture(edit(1, { module_no: '1', module_name: 'Coach Profile' })));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: module 1 does not list it in MODULE-CONTRACTS field 7 \(listed under 24\)/);
  });
  it('an ID listed by no module in MODULE-CONTRACTS fails', () => {
    const r = run(fixture(base(), PLAN, MASTER, HEADER, undefined, '#### 1. Coach Profile\n7. **Requirements · wave**: 1.01 · W0.\n'));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/4\.01: module 24 does not list it in MODULE-CONTRACTS field 7 \(listed under none\)/);
  });
  it('without a MODULE-CONTRACTS file the ownership rule is skipped (fixtures only)', () => {
    expect(run(fixture(base(), PLAN, MASTER, HEADER, undefined, null)).code).toBe(0);
  });
});

describe('the real register', () => {
  it('covers all 173 master-list IDs and passes every rule', () => {
    const r = run(repo);
    expect(r.out).toContain('173 rows');
    expect(r.code).toBe(0);
  });
});
