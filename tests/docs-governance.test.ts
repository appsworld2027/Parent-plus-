import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// DG: the documentation framework stays true (AGENTS.md A12). Scenario IDs DG-01 to DG-05.
describe('documentation governance', () => {
  it('DG-01 scripts/check-docs.mjs reports 0 problems on the repository', () => {
    const out = execFileSync('node', ['scripts/check-docs.mjs'], { encoding: 'utf8' });
    expect(out).toMatch(/ 0 problems/);
  });
  it('DG-02 the check fails on a missing mandatory file (run in an empty git repo)', () => {
    const r = spawnSync('bash', ['-c', 'd=$(mktemp -d) && cd "$d" && git init -q && node "$OLDPWD/scripts/check-docs.mjs"'], { encoding: 'utf8' });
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
  // DG-06 to DG-09: documentation governance of 19 Dec 2026 (AGENTS.md A16, docs/MASTER_INDEX.md, QA_MASTER.md section 4).
  it('DG-06 the check rejects ambiguous version names such as Product_Final.md (control: a clean name is accepted)', () => {
    const run = (name: string) => spawnSync('bash', ['-c', `d=$(mktemp -d) && cd "$d" && git init -q && mkdir docs && echo x > "docs/${name}" && git add -A && node "$OLDPWD/scripts/check-docs.mjs"`], { encoding: 'utf8' });
    expect(run('Product_Final.md').stdout).toContain('AMBIGUOUS NAME docs/Product_Final.md');
    expect(run('Product_Notes.md').stdout).not.toContain('AMBIGUOUS NAME');
  });
  it('DG-07 MASTER_INDEX statuses use only DRAFT, IN REVIEW, APPROVED, SUPERSEDED, ARCHIVED and the entry points name it', () => {
    const idx = readFileSync('docs/MASTER_INDEX.md', 'utf8');
    for (const l of idx.split('\n').filter(l => /^\| `/.test(l) && l.split('|').length >= 10)) {
      expect(l.split('|')[4].trim(), l).toMatch(/^(DRAFT|IN REVIEW|APPROVED|SUPERSEDED|ARCHIVED)/);
    }
    for (const f of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'START-HERE.md']) expect(readFileSync(f, 'utf8'), f).toContain('MASTER_INDEX.md');
    expect(readFileSync('AGENTS.md', 'utf8')).toMatch(/\| A16 \|/);
  });
  it('DG-08 the scenario-ID guard fails when a baseline ID is lost and passes when it is restored or retired (control pair)', () => {
    const run = (baseline: string, retired: string, rows: string) => spawnSync('bash', ['-c', `d=$(mktemp -d) && cd "$d" && mkdir -p docs/product/f docs/records && printf '%s' "${rows}" > docs/product/f/SCENARIOS.csv && printf '%s' "${baseline}" > docs/records/scenario-ids-baseline.txt && printf '%s' "${retired}" > docs/records/scenario-ids-retired.txt && node "$OLDPWD/scripts/check-scenario-ids.mjs"`], { encoding: 'utf8' });
    const base = 'feature\tF-001\nfeature\tF-002\n';
    const lost = run(base, '', 'test_id,x\nF-001,a\n');
    expect(lost.status).toBe(1);
    expect(lost.stdout).toContain('LOST ID feature F-002');
    expect(run(base, '', 'test_id,x\nF-001,a\nF-002,b\n').status).toBe(0);
    expect(run(base, 'F-002\tmerged into F-001\n', 'test_id,x\nF-001,a\n').status).toBe(0);
  });
  it('DG-09 PRODUCT_MASTER and QA_MASTER exist, are indexed, and the QA instructions path is the QA rulebook', () => {
    expect(existsSync('docs/product/PRODUCT_MASTER.md')).toBe(true);
    expect(existsSync('docs/quality/QA_MASTER.md')).toBe(true);
    expect(existsSync('qa/ai-qa/README.md')).toBe(true);
    const idx = readFileSync('docs/MASTER_INDEX.md', 'utf8');
    for (const k of ['PRODUCT_MASTER.md', 'QA_MASTER.md', 'qa/ai-qa/README.md']) expect(idx).toContain(k);
  });
  it('DG-10 the generated traceability matrix has one row for every feature folder and never marks a missing result PASS', () => {
    const csv = readFileSync('docs/quality/TRACEABILITY.csv', 'utf8').trim().split('\n').slice(1);
    const slugs = new Set(csv.map(l => l.split(',')[0]));
    const dirs = execFileSync('bash', ['-c', "ls -d docs/product/*/ | xargs -n1 basename"], { encoding: 'utf8' }).trim().split('\n');
    for (const d of dirs) expect(slugs.has(d), `TRACEABILITY.csv lacks ${d}; run python3 scripts/qa_traceability.py`).toBe(true);
    expect(readFileSync('testing/test-pack/ID_RECONCILIATION.csv', 'utf8')).toContain('FEATURE_ID_NOT_IN_PACK');
  });
  // Founder's Job 3 (29 Dec 2026): GitHub runs these tests on every push, so a lost core rule or a raw report is a red check.
  const check = (files: Record<string, string>) => {
    const dir = mkdtempSync(join(tmpdir(), 'docs-')), git = (...a: string[]) => execFileSync('git', a, { cwd: dir }); git('init', '-q');
    for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), text); }
    git('add', '-A'); return spawnSync('node', [resolve('scripts/check-docs.mjs')], { cwd: dir, encoding: 'utf8' }).stdout;
  };
  const rules = readFileSync('AGENTS.md', 'utf8'), DETAIL = 'docs/session-handover/RULES-DETAIL.md', detail = existsSync(DETAIL) ? readFileSync(DETAIL, 'utf8') : '';
  it('DG-10 each core rule taken out of AGENTS.md is reported, and so is a rule without its detail', () => {
    expect(check({ 'AGENTS.md': rules, [DETAIL]: detail })).not.toMatch(/CORE RULE|^RULE/m);
    for (const core of ['/approve', 'Never skip, delete or weaken a test', 'No real child', 'force-push', 'Build only what V6.6', 'Never pay for anything', 'delete a branch or data', 'close a pull request', 'No passwords, keys or model names', 'No scheduled tasks', 'prompt to paste', 'is done; anything else', 'child content only inside the app', 'coach approval, guardian identity and academy separation', '150,000', '350,000', 'success', 'phone-tested', 'Quality wins'])
      expect(check({ 'AGENTS.md': rules.replaceAll(core, '...'), [DETAIL]: detail }), core).toContain('CORE RULE MISSING');
    expect(rules).not.toMatch(/frozen/); // the founder lifted the freeze on 29 Dec 2026
    expect(check({ 'AGENTS.md': rules.replace('| A9 |', '| |'), [DETAIL]: detail })).toContain('RULE A9 is not in AGENTS.md');
    // The founder's efficiency rules (30 Dec 2026): each of the twelve is required, by its number and with its words.
    for (let n = 1; n <= 12; n++) {
      const rule = new RegExp(`^E${n}\\. [\\s\\S]*?(?=^E${n + 1}\\. |^$)`, 'm'); expect(rules, `E${n}`).toMatch(rule);
      for (const without of [rules.replace(rule, ''), rules.replace(rule, `E${n}.\n`)]) expect(check({ 'AGENTS.md': without, [DETAIL]: detail }), `E${n}`).toContain(`EFFICIENCY RULE E${n} is not in AGENTS.md`);
    }
    expect(check({ 'AGENTS.md': rules, [DETAIL]: detail.replace('| C10 |', '| |') })).toContain('RULE C10 is not in docs/session-handover/RULES-DETAIL.md');
  });
  it('DG-11 AGENTS.md is loaded into every session: more than 1,600 words is reported', () => {
    expect(check({ 'AGENTS.md': `${rules}\n${'word '.repeat(1600)}` })).toMatch(/AGENTS\.md has [\d,]+ words/);
  });
  it('DG-12 a raw test result or daily report after 29 Dec 2026 is reported; the one-page summary and the earlier ones are not', () => {
    for (const f of ['testing/results/2026-12-30/Q1-x/RESULTS.csv', 'testing/results/2027-01-02/Q1-x/evidence/a.png', 'testing/results/reports/2026-12-30/QA_Report.html']) expect(check({ [f]: 'x' }), f).toContain(`RAW REPORT ${f}`);
    for (const f of ['testing/results/2026-12-30/SUMMARY.md', 'testing/results/2026-12-28/Q1-x/RESULTS.csv', 'testing/results/reports/2026-12-28/QA_Report.html']) expect(check({ [f]: 'x' }), f).not.toContain('RAW REPORT');
  });
  it('DG-13 check:qa asks for no report for a day that has only its summary', () => {
    expect(readFileSync('scripts/check-qa-reports.mjs', 'utf8')).toContain('const newest = laneFiles.at(-1).d;');
  });
});
