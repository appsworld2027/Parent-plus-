// AI-QA module: deterministic guards that keep QA results honest.
// Written before the implementation (test-first). Fictional data only.
import { describe, it, expect } from 'vitest';
// @ts-ignore plain ESM modules without type declarations
import { parseCsv, normalizeStatus, evaluateRegister } from '../qa/ai-qa/lib/register.mjs';
// @ts-ignore plain ESM modules without type declarations
import { resolveTarget } from '../qa/ai-qa/lib/target.mjs';
// @ts-ignore plain ESM modules without type declarations
import { lintScenario } from '../qa/ai-qa/lib/scenario-lint.mjs';

const HEADER = 'id,kind,title,test_file,level,phase,last_run_date,result,evidence_path,spec_file,v4_test,blocked_by,notes';
const csv = (...rows: string[]) => [HEADER, ...rows].join('\n');

describe('QA-AI-01 status vocabulary', () => {
  it('maps register words to the five allowed statuses', () => {
    expect(normalizeStatus('passed')).toBe('PASS');
    expect(normalizeStatus('PASS')).toBe('PASS');
    expect(normalizeStatus('failed')).toBe('FAIL');
    expect(normalizeStatus('not run')).toBe('NOT RUN');
    expect(normalizeStatus('blocked')).toBe('BLOCKED');
    expect(normalizeStatus('n/a')).toBe('NOT APPLICABLE');
  });
  it('refuses unknown words instead of guessing (no blank = pass)', () => {
    expect(normalizeStatus('')).toBeNull();
    expect(normalizeStatus('green')).toBeNull();
    expect(normalizeStatus('skipped')).toBeNull();
  });
});

describe('QA-AI-02 csv parsing', () => {
  it('handles quoted commas and quotes', () => {
    const rows = parseCsv(csv('S-01,scenario,"Weak, leaked ""x""",a.ts,U,V1,,not run,,s.md,,,"n, o"'));
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe('Weak, leaked "x"');
    expect(rows[0].notes).toBe('n, o');
  });
});

describe('QA-AI-03 register truthfulness gate', () => {
  const none = () => [] as string[];
  it('NOT RUN with no evidence is honest and passes the gate', () => {
    const r = evaluateRegister(parseCsv(csv('S-01,scenario,T,a.ts,U,V1,,not run,,s.md,,,')), { listEvidence: none });
    expect(r.ok).toBe(true);
    expect(r.counts['NOT RUN']).toBe(1);
  });
  it('PASS without evidence path is rejected', () => {
    const r = evaluateRegister(parseCsv(csv('S-02,scenario,T,a.ts,U,V1,2026-12-05,passed,,s.md,,,')), { listEvidence: none });
    expect(r.ok).toBe(false);
    expect(r.findings.map((f: any) => f.code)).toContain('PASS_WITHOUT_EVIDENCE');
  });
  it('PASS without a run date is rejected (stale or invented result)', () => {
    const r = evaluateRegister(parseCsv(csv('S-02,scenario,T,a.ts,U,V1,,passed,testing/v4/runs/x,s.md,,,')), { listEvidence: () => ['log.txt'] });
    expect(r.findings.map((f: any) => f.code)).toContain('PASS_WITHOUT_RUN_DATE');
  });
  it('browser-level PASS needs a screenshot in the evidence folder', () => {
    const row = 'S-03,scenario,T,a.ts,B,V1,2026-12-05,passed,testing/v4/runs/x,s.md,,,';
    const bad = evaluateRegister(parseCsv(csv(row)), { listEvidence: () => ['log.txt'] });
    expect(bad.findings.map((f: any) => f.code)).toContain('UI_PASS_WITHOUT_SCREENSHOT');
    const good = evaluateRegister(parseCsv(csv(row)), { listEvidence: () => ['log.txt', 'S-03-after.png'] });
    expect(good.ok).toBe(true);
  });
  it('unit-only PASS does not need a screenshot but needs some evidence file', () => {
    const row = 'S-04,scenario,T,a.ts,U,V1,2026-12-05,passed,testing/v4/runs/x,s.md,,,';
    expect(evaluateRegister(parseCsv(csv(row)), { listEvidence: () => ['out.txt'] }).ok).toBe(true);
    expect(evaluateRegister(parseCsv(csv(row)), { listEvidence: none }).findings.map((f: any) => f.code)).toContain('EVIDENCE_PATH_EMPTY');
  });
  it('unknown result word is an error, not a pass', () => {
    const r = evaluateRegister(parseCsv(csv('S-05,scenario,T,a.ts,U,V1,,green,,s.md,,,')), { listEvidence: none });
    expect(r.ok).toBe(false);
    expect(r.findings.map((f: any) => f.code)).toContain('UNKNOWN_STATUS');
  });
  it('BLOCKED must name what blocks it', () => {
    const r = evaluateRegister(parseCsv(csv('S-06,scenario,T,a.ts,U,V1,,blocked,,s.md,,,')), { listEvidence: none });
    expect(r.findings.map((f: any) => f.code)).toContain('BLOCKED_WITHOUT_REASON');
  });
  it('a result recorded against a different commit than the target is stale', () => {
    const rows = parseCsv(csv('S-07,scenario,T,a.ts,U,V1,2026-12-05,passed,testing/v4/runs/x,s.md,,,'));
    const r = evaluateRegister(rows, { listEvidence: () => ['out.txt'], targetSha: 'bbb', runShaFor: () => 'aaa' });
    expect(r.findings.map((f: any) => f.code)).toContain('STALE_RESULT');
  });
});

describe('QA-AI-04 target resolver (right build, no confusion)', () => {
  const dep = (o: any) => ({ url: 'https://pp-abc123.vercel.app', id: 'dpl_1', sha: 'aaa', state: 'READY', target: 'preview', ...o });
  it('picks the READY preview for the exact commit', () => {
    const r = resolveTarget({ expectedSha: 'aaa', deployments: [dep({}), dep({ id: 'dpl_0', sha: 'old' })] });
    expect(r.ok).toBe(true);
    expect(r.deploymentId).toBe('dpl_1');
  });
  it('refuses a preview built from another commit', () => {
    const r = resolveTarget({ expectedSha: 'bbb', deployments: [dep({})] });
    expect(r).toMatchObject({ ok: false, reason: 'STALE_DEPLOYMENT' });
  });
  it('never tests production', () => {
    const r = resolveTarget({ expectedSha: 'aaa', deployments: [dep({ target: 'production' })] });
    expect(r).toMatchObject({ ok: false, reason: 'PRODUCTION_ONLY' });
  });
  it('reports a build that is still running or failed instead of using it', () => {
    expect(resolveTarget({ expectedSha: 'aaa', deployments: [dep({ state: 'BUILDING' })] })).toMatchObject({ ok: false, reason: 'NOT_READY' });
    expect(resolveTarget({ expectedSha: 'aaa', deployments: [dep({ state: 'ERROR' })] })).toMatchObject({ ok: false, reason: 'NOT_READY' });
  });
  it('says so when no preview exists for the commit', () => {
    expect(resolveTarget({ expectedSha: 'aaa', deployments: [] })).toMatchObject({ ok: false, reason: 'NO_PREVIEW' });
  });
  it('requires a backend identity match when one is expected', () => {
    const r = resolveTarget({ expectedSha: 'aaa', expectedBackend: 'parentplus-dev', backend: 'parentplus-prod', deployments: [dep({})] });
    expect(r).toMatchObject({ ok: false, reason: 'WRONG_BACKEND' });
  });
});

describe('QA-AI-05 scenario contract lint', () => {
  const full = `# S-99 Example
Status: **NOT RUN**
## Given / When / Then
- **Given** a
## Fixtures (fictional only)
x
## Expected screens (prototype v4 view)
today
## Negative and boundary cases
- none
## X1 to X10 notes
- X3
`;
  it('accepts a complete contract', () => {
    expect(lintScenario(full)).toEqual({ ok: true, missing: [] });
  });
  it('lists every missing section', () => {
    const r = lintScenario('# S-98 Thin\n## Given / When / Then\n');
    expect(r.ok).toBe(false);
    expect(r.missing).toEqual(expect.arrayContaining(['Fixtures', 'Expected screens', 'Negative and boundary cases', 'X1 to X10']));
  });
});

// @ts-ignore plain ESM
import { parseFeatures, prdTitles, prdIdsIn, prdBullets, draftPrdScenarios } from '../qa/ai-qa/lib/coverage.mjs';

describe('PRD trace and drafted scenarios', () => {
  const prd = '#### P9.9 Sample feature\n\nIntro.\n\n- Enforce code expiry and attempt limits.\n- Show the approved result.\n\n#### P9.10 Other\n- x\n';
  const map = '| P9.9 | Partial | gap |\n| P9.9 | Partial | dup |\n| C1.1 | Built | ok |';
  it('parses unique feature ids, titles and requirement bullets', () => {
    expect(parseFeatures(map).map((f: any) => f.id)).toEqual(['P9.9', 'C1.1']);
    expect(prdTitles(prd).get('P9.9')).toBe('Sample feature');
    expect(prdBullets(prd, ['P9.9']).get('P9.9')).toHaveLength(2);
  });
  it('finds PRD ids mentioned in a contract', () => {
    expect([...prdIdsIn('covers P1.2 and C4.1b, not P12 or 3.4')].sort()).toEqual(['C4.1b', 'P1.2']);
  });
  it('drafts NOT RUN rows with unique ids, a data row each, and the requirement as the oracle', () => {
    const f = parseFeatures(map).slice(0, 1);
    const { scen, data } = draftPrdScenarios({ slug: 's', features: f, titles: prdTitles(prd), bullets: prdBullets(prd, ['P9.9']) });
    expect(scen.length).toBe(2 + 5);
    expect(new Set(scen.map((r: any) => r.test_id)).size).toBe(scen.length);
    expect(data.length).toBe(scen.length);
    expect(scen.every((r: any) => r.status === 'NOT RUN')).toBe(true);
    expect(scen[0].expected_result).toBe('Enforce code expiry and attempt limits');
    expect(scen[0].test_type).toBe('Validation');
  });
});
