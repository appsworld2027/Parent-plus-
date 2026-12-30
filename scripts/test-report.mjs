import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = (cmd, args, timeout = 600000) =>
  spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout });

// Same result shape as run(), without blocking, so independent suites can overlap.
const runAsync = (cmd, args, timeout, env = process.env) =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'], timeout, env });
    child.once('error', (error) => resolve({ error, status: null, signal: null }));
    child.once('close', (status, signal) => resolve({ status, signal }));
  });

const runnerFailure = (result) => {
  if (result.error) return `process could not start: ${result.error.message}`;
  if (result.signal) return `process terminated by signal ${result.signal}`;
  if (result.status !== 0) return `process exited with code ${result.status}`;
  return '';
};

// The job in .github/workflows/checks.yml stops at 15 minutes and then leaves no report. Setting up takes under a minute and what follows the suites a few seconds, so the
// suites share 13 minutes from here: a run that is too slow is stopped here and reported as a failure.
const endBy = Date.now() + 780000;

const reportsDir = 'reports';
mkdirSync(reportsDir, { recursive: true });

/** The types run beside the suites, on one core: alone they took 49 of 519 seconds while the other cores waited (26 Dec 2026). */
async function checkTypes() {
  const typeResult = await runAsync('npx', ['tsc', '--noEmit'], 180000);
  const typeFailure = runnerFailure(typeResult);
  return {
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
}

const lostReporter = fileURLToPath(new URL('./lost-errors-reporter.mjs', import.meta.url));
async function runSuite(name, args, outputFile) {
  // Remove prior output first: a failed process must never inherit a stale PASS report.
  const lostFile = `${outputFile}.lost`;
  rmSync(outputFile, { force: true }); rmSync(lostFile, { force: true });
  const result = await runAsync('npx', [...args, '--reporter=json', `--reporter=${lostReporter}`, `--outputFile=${outputFile}`], Math.max(1000, endBy - Date.now()), { ...process.env, REPORT_LOST_ERRORS: resolve(lostFile) });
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

  if (existsSync(lostFile)) {
    for (const message of JSON.parse(readFileSync(lostFile, 'utf8'))) failures.push({ name: 'Error outside the tests', message });
    rmSync(lostFile, { force: true });
  }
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
    json,
  };
}

/** The parts of one suite as one: every number added up, and a failure in any part is a failure of the suite. One report file for all, as if it had run in one piece. */
function joinParts(name, parts, outputFile) {
  const sum = (key) => parts.reduce((total, part) => total + part[key], 0), bad = parts.find((part) => part.runner_status !== 'PASS');
  if (parts.every((part) => part.json)) {
    const add = (key) => parts.reduce((total, part) => total + Number(part.json[key] || 0), 0);
    writeFileSync(outputFile, JSON.stringify({ ...parts[0].json, ...Object.fromEntries(Object.keys(parts[0].json).filter((key) => key.startsWith('num')).map((key) => [key, add(key)])),
      success: parts.every((part) => part.json.success !== false), startTime: Math.min(...parts.map((part) => part.json.startTime ?? Infinity)), testResults: parts.flatMap((part) => part.json.testResults) }));
  }
  return { name, files: parts.flatMap((part) => part.files), total: sum('total'), passed: sum('passed'), failed: sum('failed'), skipped: sum('skipped'),
    runner_status: bad ? 'FAIL' : 'PASS', exit_code: bad ? bad.exit_code : 0, failures: parts.flatMap((part) => part.failures) };
}

// The two suites are separate processes with separate output files. Most of their time is starting each file, not testing, so every core is kept busy: the unit files share
// all cores but one, the types and then the component suite run beside them, the latter in parts, and the parts still waiting when the unit suite is done share its cores.
// Files are isolated: own temp folders, no ports. The parts are Vitest's own shards: together they are every file, once.
const cores = Math.max(2, availableParallelism());
const unitWorkers = Math.min(3, cores - 1);
const PARTS = 8;
// GitHub shares the suites over several machines (TEST_PART=2/3: the second of three). Each takes its share of the unit files and of the eight component parts; the first also takes the types.
const [machine, machines] = (process.env.TEST_PART || '1/1').split('/').map(Number);
if (!(Number.isInteger(machine) && Number.isInteger(machines) && machine >= 1 && machine <= machines && machines <= PARTS)) throw new Error(`TEST_PART must be like 2/3, at most ${PARTS} machines: ${process.env.TEST_PART}`);
const mine = Array.from({ length: PARTS }, (_, i) => i + 1).filter((n) => n % machines === machine % machines);
const takesTypes = machine === 1;
// Only the files a change affects (TEST_FILES=1 with UNIT_FILES and COMPONENT_FILES, chosen by .github/workflows/affected.mjs). Either list may be empty: that suite is then named as not asked for. Dealt out by
// hand and not with --shard, which is an error with fewer files than shards. The lists are taken out of the environment: the tests of this script start it again.
const chosen = process.env.TEST_FILES === '1' ? [process.env.UNIT_FILES, process.env.COMPONENT_FILES].map((list) => (list || '').split(' ').filter(Boolean).filter((_, i) => i % machines === machine - 1)) : null;
for (const name of ['TEST_FILES', 'UNIT_FILES', 'COMPONENT_FILES']) delete process.env[name];
const notAsked = (name) => ({ name: `${name} (none affected)`, files: [], total: 0, passed: 0, failed: 0, skipped: 0, runner_status: 'PASS', exit_code: 0, failures: [], notAsked: true });
/** What each part of the component suite is told to run: its share of the chosen files, or its shard of all. */
const componentParts = chosen ? mine.map((_, at) => chosen[1].filter((_, i) => i % mine.length === at)).filter((files) => files.length) : mine.map((n) => [`--shard=${n}/${PARTS}`]);
const componentReport = 'reports/component.json';
rmSync(componentReport, { force: true });
const parts = [];
let free = cores - unitWorkers - (takesTypes ? 1 : 0), next = 0, partsDone; // one core for the types first
const allParts = new Promise((resolve) => { partsDone = resolve; });
function startParts() {
  while (free > 0 && next < componentParts.length) {
    const at = next++, n = at + 1; free--;
    void runSuite('Component and journey', ['vitest', 'run', '-c', 'vitest.component.config.mts', ...componentParts[at]], `reports/component-${n}.json`).then((part) => {
      rmSync(`reports/component-${n}.json`, { force: true }); parts[at] = part; free++;
      if (parts.filter(Boolean).length === componentParts.length) partsDone(); else startParts();
    });
  }
}
if (componentParts.length) startParts(); else partsDone();
const typesDone = takesTypes ? checkTypes().then((result) => { free++; startParts(); return result; }) : null;
const UNIT = 'Unit and in-memory database', COMPONENT = 'Component and journey';
const unit = chosen && !chosen[0].length ? notAsked(UNIT) : await runSuite(UNIT, ['vitest', 'run', '--fileParallelism', `--maxWorkers=${unitWorkers}`, ...(chosen ? chosen[0] : machines > 1 ? [`--shard=${machine}/${machines}`] : [])], 'reports/unit.json');
free += unitWorkers; startParts();
await allParts;
const types = await typesDone;
const suites = [unit, componentParts.length ? joinParts(COMPONENT, parts, componentReport) : notAsked(COMPONENT)];

// A chosen file that did not run is a fault, not a saving.
if (chosen) suites.forEach((suite, i) => {
  const ran = new Set(suite.files.map((file) => relative(realpathSync('.'), file).replaceAll('\\', '/'))), missing = chosen[i].filter((file) => !ran.has(file) && !suite.files.includes(file));
  if (missing.length) { suite.runner_status = 'FAIL'; suite.failures.push({ name: 'Chosen files that did not run', message: missing.join(', ') }); }
});

let auditNote = 'Not run (local execution).';
if (!takesTypes) auditNote = 'On the first machine.';
else if (process.env.CI === 'true') {
  const audit = run('npm', ['audit', '--json'], 40000);
  if (audit.stdout) {
    writeFileSync('reports/dependency-audit.json', audit.stdout);
    auditNote = `Captured (npm exit code ${audit.status ?? 'unavailable'}; vulnerability findings are tracked separately from test pass/fail).`;
  } else {
    auditNote = `Unavailable: ${audit.error?.message || audit.stderr || 'npm audit produced no JSON output'}`;
  }
}

const allSuites = types ? [types, ...suites] : suites;
const total = allSuites.reduce((sum, suite) => sum + suite.total, 0);
const passed = allSuites.reduce((sum, suite) => sum + suite.passed, 0);
const failed = allSuites.reduce((sum, suite) => sum + suite.failed, 0);
const skipped = allSuites.reduce((sum, suite) => sum + suite.skipped, 0);
const runnerOk = allSuites.every((suite) => suite.runner_status === 'PASS');
const ok = runnerOk && failed === 0 && suites.every((suite) => suite.notAsked || suite.total > 0);

const lines = [
  machines > 1 ? `# Test report, machine ${machine} of ${machines}` : '# Test report',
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
