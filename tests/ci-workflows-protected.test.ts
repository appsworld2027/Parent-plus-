// CI: the Git workflows keep checking the development branch and the Coach Plus baseline.
import { describe, expect, it, vi } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import earlier from '../playwright.config';
import v6 from '../playwright.v6.config';

const checks = readFileSync('.github/workflows/checks.yml', 'utf8');
describe('CI keeps the integrated branch and the product baseline checked', () => {
  it('CI-01 a push to an integration branch is always looked at, including documentation-only changes', () => {
    const push = checks.slice(checks.indexOf('  push:'), checks.indexOf('  pull_request:'));
    for (const branch of ['main', 'MM/development', 'pilot/development']) expect(/branches: \[(.*)\]/.exec(push)![1]!.split(', '), branch).toContain(branch);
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
  // Founder, 26 Dec 2026: the checks must not hold up fast work. Since 30 Dec 2026 a pull request gets what it affects and the release into main everything, on many machines at the same time.
  const job = (name: string) => checks.split(new RegExp(`^  ${name}:$`, 'm'))[1]!.split(/^  [a-z][\w-]*:$/m)[0]!;
  const minutes = (text: string) => Number(/timeout-minutes: (\d+)/.exec(text)![1]);
  const parts = (text: string) => { const list = JSON.parse(/part: (\[[\d, ]+\])/.exec(text)![1]!) as number[]; expect(list).toEqual(list.map((_, i) => i + 1)); return list.length; };
  it('CI-05 every part of every suite runs, no failing part hides another, and each has time to spare', () => {
    const suites: [string, (n: number) => string, number][] = [
      ['v6-screens', n => `npm run test:v6 -- --shard=\${{ matrix.part }}/${n} --reporter=list`, 20], // about 10 minutes
      ['earlier-screens', n => `npx playwright test --shard=\${{ matrix.part }}/${n} --reporter=list`, 20], // about 9
      ['fast-tests', n => `TEST_PART: \${{ matrix.part }}/${n}`, 15]]; // about 5
    for (const [name, command, atLeast] of suites) {
      const text = job(name);
      expect(text, name).toContain(command(parts(text)));
      expect(text, name).toContain('fail-fast: false');
      expect(minutes(text), name).toBeGreaterThanOrEqual(atLeast);
    }
    expect(checks).not.toMatch(/continue-on-error|--retries|--pass-with-no-tests/);
  });
  it('CI-07 a draft never looks ready: the checks a merge needs are skipped on it, and fail when any part did not pass', () => {
    for (const name of ['foundation', 'ready-to-merge']) {
      expect(job(name), name).toContain("if: always() && needs.plan.outputs.mode != 'quick'");
      expect(job(name), name).toContain('node .github/workflows/ci-verdict.mjs');
    }
    expect(job('browserless-report')).toContain('if: ${{ !cancelled() }}'); // a run that a newer push replaced is cancelled, not red
    expect(job('browserless-report')).toContain('node .github/workflows/ci-verdict.mjs');
    const needs = /needs: \[([^\]]+)\]/.exec(job('ready-to-merge'))![1]!.split(', ').sort();
    expect(needs).toEqual(['affected-tests', 'app-builds', 'earlier-screens', 'fast-tests', 'plan', 'touched-screens', 'v6-screens', 'workspace-concurrency']);
    expect(checks).toContain('types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]');
  });
  it('CI-08 the verdict: a job may be missing only when the plan left out exactly that job, and an unknown plan is refused', () => {
    const say = (needs: object) => spawnSync('node', ['.github/workflows/ci-verdict.mjs'], { env: { ...process.env, NEEDS: JSON.stringify(needs), GITHUB_STEP_SUMMARY: '' } }).status;
    const ok = { result: 'success' }, skipped = { result: 'skipped' }, plan = (mode: string, tests: string, browsers: string, count = '0') => ({ result: 'success', outputs: { mode, tests, browsers, count } });
    const FULL = ['workspace-concurrency', 'fast-tests', 'v6-screens', 'earlier-screens', 'app-builds'], every = [...FULL, 'affected-tests', 'touched-screens'];
    const run = (p: object, ran: string[], more = {}) => say({ plan: p, ...Object.fromEntries(every.map(n => [n, ran.includes(n) ? ok : skipped])), ...more });
    // Each kind of run, what has to have run in it, and that it is refused as soon as one of these is missing, cancelled or failed.
    const kinds: [object, string[]][] = [[plan('full', 'all', 'true'), FULL], [plan('affected', 'some', 'false', '2'), ['affected-tests', 'touched-screens']], [plan('affected', 'some', 'false'), ['affected-tests']], [plan('quick', 'all', 'false', '1'), ['workspace-concurrency', 'fast-tests', 'touched-screens']], [plan('done', 'none', 'false'), []]];
    for (const [p, ran] of kinds) {
      expect(run(p, ran), JSON.stringify(p)).toBe(0);
      for (const name of ran) for (const result of ['skipped', 'cancelled', 'failure']) expect(run(p, ran, { [name]: { result } }), `${JSON.stringify(p)} ${name} ${result}`).toBe(1);
    }
    expect(run(kinds[2]![0], ['affected-tests'], { 'v6-screens': { result: 'failure' } })).toBe(1); // left out, and yet it failed
    // A plan that is unknown, incomplete or contradicts itself, and one that failed
    for (const p of [plan('affected', 'none', 'false'), plan('affected', 'some', 'true'), plan('full', 'some', 'false'), plan('full', 'all', 'false'), plan('done', 'none', 'false', '1'), plan('new', 'all', 'true'), plan('full', 'all', 'true', ''), plan('constructor', 'all', 'true'), { result: 'success', outputs: {} }, { result: 'failure', outputs: {} }]) expect(run(p, every), JSON.stringify(p)).toBe(1);
    expect(run(kinds[0]![0], FULL, { 'some-new-job': skipped })).toBe(1); expect(say({})).toBe(1);
  }, 60_000);
  it('CI-13 the affected tests: the same documents and registers as npm run check, the files the plan chose, and no job of the full run beside them', () => {
    const text = job('affected-tests'), scripts = (JSON.parse(readFileSync('package.json', 'utf8')).scripts.check as string).split(' && ').filter(c => c.startsWith('npm run check:'));
    for (const c of [...scripts, 'node scripts/check-coach-baseline.mjs', 'node scripts/check-prototype-trace.mjs --strict', 'npm run test:report', "TEST_FILES: '1'", 'UNIT_FILES: ${{ needs.plan.outputs.unit }}', 'COMPONENT_FILES: ${{ needs.plan.outputs.component }}', 'TEST_PART: ${{ matrix.part }}/${{ needs.plan.outputs.machine_count }}', 'part: ${{ fromJSON(needs.plan.outputs.machines) }}', 'fail-fast: false']) expect(text, c).toContain(c);
    expect(text).toContain("if: needs.plan.outputs.tests == 'some'"); expect(job('touched-screens')).toContain('if: needs.plan.outputs.count > 0');
    for (const name of ['fast-tests', 'workspace-concurrency']) expect(job(name), name).toContain("if: needs.plan.outputs.tests == 'all'");
    for (const name of ['v6-screens', 'earlier-screens', 'app-builds']) expect(job(name), name).toContain("if: needs.plan.outputs.browsers == 'true'");
    expect(job('browserless-report')).toContain('needs: [plan, fast-tests, affected-tests]');
    // Every value the jobs read is one the plan hands on.
    for (const [, name] of checks.matchAll(/needs\.plan\.outputs\.(\w+)/g)) expect(job('plan'), name).toContain(`${name}: \${{ steps.plan.outputs.${name} }}`);
  });
  it('CI-09 the lab asks Vercel only about branches that always have a deployment, and never leaves its own tests out for another', () => {
    const lab = readFileSync('.github/workflows/qa-lab.yml', 'utf8'), hosted = `contains(fromJSON('["main", "MM/development"]'), github.event.pull_request.base.ref)`;
    expect(lab).toContain(`if: github.event_name == 'pull_request' && ${hosted}\n`);
    expect(lab).toContain(`if: github.event_name == 'pull_request' && !${hosted}\n`);
  });
  it('CI-10 a pull request pointed at another branch is checked again from the start', () => {
    const again = readFileSync('.github/workflows/base-changed.yml', 'utf8');
    expect(again).toContain('types: [edited]'); expect(again).toContain("github.event.changes.base.ref.from != ''"); expect(again).toContain('gh workflow run checks.yml');
    expect(checks).toContain('workflow_dispatch:');
  });
  it('CI-11 the app is built before the first test of either browser suite, so no test pays for it out of its own time', () => {
    // TP-14 on #909: the first page took 27.5 of its 30 seconds. With more machines more tests are the first one.
    for (const config of [earlier, v6]) expect(config.globalSetup).toMatch(/testing\/v6\/firstBuild\.ts$/);
  });
  it('CI-12 the offline tests also run with the sign-in shared over tabs, as on the preview, and a merge waits for them (QA-DEF-14609)', async () => {
    const text = job('app-builds'), step = text.slice(text.indexOf('npm run test:v6 -- offline'));
    expect(step).toMatch(/^npm run test:v6 -- offline --reporter=list\n\s+env:\n\s+V6_SHARED_SIGN_IN: '1'\n/);
    expect(text).toContain('npx playwright install --with-deps chromium'); expect(minutes(text)).toBe(15);
    expect(job('ready-to-merge')).toContain('app-builds');
    // "offline" on purpose names every offline test, also those with the same words in both modes. A test that learns the switch and has another name has to be added to the job.
    const reads = readdirSync('testing/v6').filter(f => f.endsWith('.spec.ts') && readFileSync(`testing/v6/${f}`, 'utf8').includes('V6_SHARED_SIGN_IN'));
    expect(reads).toEqual(expect.arrayContaining(['offline-work.spec.ts', 'offline.spec.ts'])); expect(reads.filter(f => !f.includes('offline'))).toEqual([]);
    // The switch reaches the app that is built for the tests: without it they would only expect other words of the same app.
    const built = async (shared: string) => { vi.resetModules(); vi.stubEnv('V6_SHARED_SIGN_IN', shared); vi.stubEnv('PLAYWRIGHT_BASE_URL', undefined); const c = (await import('../playwright.v6.config')).default; vi.unstubAllEnvs(); return (c.webServer as { env: Record<string, string> }).env.EXPO_PUBLIC_WEB_PERSIST_SESSION; };
    expect([await built('1'), await built('')]).toEqual(['on', undefined]);
  });
});
