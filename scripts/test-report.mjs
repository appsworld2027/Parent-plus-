import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';

const run = (cmd, args, timeout = 600000) =>
  spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout });

// Same result shape as run(), without blocking, so independent suites can overlap.
const runAsync = (cmd, args, timeout) =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'], timeout });
    child.once('error', (error) => resolve({ error, status: null, signal: null }));
    child.once('close', (status, signal) => resolve({ status, signal }));
  });

const runnerFailure = (result) => {
  if (result.error) return `process could not start: ${result.error.message}`;
  if (result.signal) return `process terminated by signal ${result.signal}`;
  if (result.status !== 0) return `process exited with code ${result.status}`;
  return '';
};

const reportsDir = 'reports';
mkdirSync(reportsDir, { recursive: true });

const typeResult = run('npx', ['tsc', '--noEmit'], 180000);
const typeFailure = runnerFailure(typeResult);
const types = {
  name: 'TypeScript',
  files: [],
  total: 1,
  passed: typeFailure ? 0 : 1,
  failed: typeFailure ? 1 : 0,
  skipped: 0,
  runner_status: typeFailure ? 'FAIL' : 'PASS',
  exit_code: typeResult.status,
  failures: typeFailure ? [{ name: 'TypeScript runner', message: typeFailure }] : [],
};

async function runSuite(name, args, outputFile) {
  // Remove prior output first: a failed process must never inherit a stale PASS report.
  rmSync(outputFile, { force: true });
  const result = await runAsync('npx', [...args, '--reporter=json', `--outputFile=${outputFile}`], 720000);
  const processFailure = runnerFailure(result);

  let json = null;
  let parseFailure = '';
  if (existsSync(outputFile)) {
    try {
      json = JSON.parse(readFileSync(outputFile, 'utf8'));
    } catch (error) {
      parseFailure = `JSON report could not be parsed: ${error.message}`;
    }
  } else {
    parseFailure = 'No fresh JSON report was produced; any prior report was removed before execution.';
  }

  const validJson =
    json &&
    Array.isArray(json.testResults) &&
    Number.isFinite(json.numTotalTests) &&
    Number.isFinite(json.numPassedTests) &&
    Number.isFinite(json.numFailedTests);

  if (!validJson) {
    const messages = [processFailure, parseFailure].filter(Boolean);
    return {
      name,
      files: [],
      total: 0,
      passed: 0,
      failed: 1,
      skipped: 0,
      runner_status: 'FAIL',
      exit_code: result.status,
      failures: [{ name: 'Runner output', message: messages.join('; ') || 'Invalid or incomplete Vitest JSON report.' }],
    };
  }

  const files = json.testResults.map((test) => test.name).filter(Boolean);
  const failures = json.testResults.flatMap((test) =>
    (test.assertionResults || [])
      .filter((assertion) => assertion.status === 'failed' || (assertion.failureMessages || []).length > 0)
      .map((assertion) => ({
        name: assertion.fullName || test.name,
        message: (assertion.failureMessages || []).join('\n') || 'Assertion reported as failed.',
      })),
  );

  if (processFailure) {
    failures.push({ name: 'Runner process', message: processFailure });
  }

  const total = Number(json.numTotalTests);
  const passed = Number(json.numPassedTests);
  const failed = Number(json.numFailedTests);
  const skipped = Number(json.numPendingTests || 0) + Number(json.numTodoTests || 0);
  const countFailure = total <= 0 ? 'Vitest completed without executing any tests.' : '';
  if (countFailure) failures.push({ name: 'Test count', message: countFailure });

  return {
    name,
    files,
    total,
    passed,
    failed,
    skipped,
    runner_status: processFailure || countFailure ? 'FAIL' : 'PASS',
    exit_code: result.status,
    failures,
  };
}

// The two suites are separate processes with separate output files. Most of the unit suite's time is starting each file, not
// testing, so its files share the spare cores (one is left for the component suite). Files are isolated: own temp folders, no ports.
// The limit per suite (12 minutes) and the steps around it (about 2) must stay under the 15 minutes of the job in .github/workflows/checks.yml.
const unitWorkers = Math.min(3, Math.max(1, availableParallelism() - 1));
const suites = await Promise.all([
  runSuite('Unit and in-memory database', ['vitest', 'run', '--fileParallelism', `--maxWorkers=${unitWorkers}`], 'reports/unit.json'),
  runSuite('Component and journey', ['vitest', 'run', '-c', 'vitest.component.config.mts'], 'reports/component.json'),
]);

let auditNote = 'Not run (local execution).';
if (process.env.CI === 'true') {
  const audit = run('npm', ['audit', '--json'], 120000);
  if (audit.stdout) {
    writeFileSync('reports/dependency-audit.json', audit.stdout);
    auditNote = `Captured (npm exit code ${audit.status ?? 'unavailable'}; vulnerability findings are tracked separately from test pass/fail).`;
  } else {
    auditNote = `Unavailable: ${audit.error?.message || audit.stderr || 'npm audit produced no JSON output'}`;
  }
}

const allSuites = [types, ...suites];
const total = allSuites.reduce((sum, suite) => sum + suite.total, 0);
const passed = allSuites.reduce((sum, suite) => sum + suite.passed, 0);
const failed = allSuites.reduce((sum, suite) => sum + suite.failed, 0);
const skipped = allSuites.reduce((sum, suite) => sum + suite.skipped, 0);
const runnerOk = allSuites.every((suite) => suite.runner_status === 'PASS');
const ok = runnerOk && failed === 0 && suites.every((suite) => suite.total > 0);

const lines = [
  '# Test report',
  '',
  `Generated: ${new Date().toISOString()}`,
  `Overall: ${ok ? 'PASS' : 'FAIL'}`,
  '',
  '| Suite | Files | Total | Passed | Failed | Skipped | Runner | Exit code |',
  '|---|---:|---:|---:|---:|---:|---|---:|',
  ...allSuites.map((suite) =>
    `| ${suite.name} | ${suite.files.length} | ${suite.total} | ${suite.passed} | ${suite.failed} | ${suite.skipped} | ${suite.runner_status} | ${suite.exit_code ?? 'n/a'} |`,
  ),
  `| **All** | | **${total}** | **${passed}** | **${failed}** | **${skipped}** | **${ok ? 'PASS' : 'FAIL'}** | |`,
  '',
  `Dependency audit: ${auditNote}`,
  '',
  '## Failures',
  '',
  ...allSuites.flatMap((suite) =>
    suite.failures.map((failure) => `- **${suite.name} — ${failure.name}:** ${failure.message}`),
  ),
];

if (lines[lines.length - 1] === '') lines.push('- None.');

writeFileSync('reports/test-report.md', lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import('node:fs');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
}

console.log(`Test report: ${ok ? 'PASS' : 'FAIL'} — ${passed}/${total} passed, ${failed} failed, ${skipped} skipped; runner checks ${runnerOk ? 'PASS' : 'FAIL'}.`);
process.exitCode = ok ? 0 : 1;
