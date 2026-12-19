import fs from 'node:fs/promises';
import path from 'node:path';
import { collectHostedPlaywrightResults } from './hosted-playwright-report.mjs';

function parseCsv(input) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += char;
  }
  if (field.length || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  const headers = rows.shift() || [];
  return rows.filter(item => item.some(value => value !== '')).map(item =>
    Object.fromEntries(headers.map((header, index) => [header, item[index] ?? '']))
  );
}
function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}
function csvText(headers, rows) {
  return [headers.join(','), ...rows.map(row => headers.map(header => csvCell(row[header])).join(','))].join('\n') + '\n';
}
function htmlEscape(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function safeStatus(status) {
  if (status === 'passed') return 'PASS';
  if (status === 'failed' || status === 'timedOut' || status === 'interrupted') return 'FAIL';
  return 'NOT RUN';
}
function safeMessage(value) {
  return String(value ?? '').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/sb_(?:publishable|secret)_[A-Za-z0-9_-]+/g, '[redacted-key]')
    .replace(/\b[a-f0-9]{64}\b/gi, '[redacted-invite]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted-session]')
    .replace(/([?&](?:code|token|access_token|refresh_token|sb_flow_id)=)[^&\s]*/gi, '$1[redacted]')
    .slice(0, 1200);
}
async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
}
async function walkFiles(directory) {
  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    const result = [];
    for (const entry of entries) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) result.push(...await walkFiles(full));
      else result.push(full);
    }
    return result;
  } catch { return []; }
}
function collectTests(suites, out, canonicalIds) {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        const result = (test.results ?? []).slice(-1)[0] ?? {};
        const title = spec.title ?? test.title ?? '';
        const candidate = title.trim().split(/\s+/, 1)[0];
        out.push({
          title,
          scenarioId: canonicalIds.has(candidate) ? candidate : '',
          status: String(result.error?.message ?? result.errors?.[0]?.message ?? '').includes('Blocked by incomplete fixture prerequisite:') ? 'BLOCKED' : safeStatus(result.status),
          rawStatus: result.status ?? 'unknown',
          duration: result.duration ?? null,
          error: safeMessage(result.error?.message ?? result.errors?.[0]?.message ?? ''),
          attachments: result.attachments ?? []
        });
      }
    }
    collectTests(suite.suites, out, canonicalIds);
  }
}

const runId = (process.env.QA_RUN_ID || 'HEADLESS-MANUAL').replace(/[^A-Za-z0-9._-]/g, '-');
const reportDir = process.env.QA_REPORT_DIR || path.join('testing', 'results', new Date().toLocaleDateString('en-CA', {timeZone:'Asia/Kolkata'}), runId);
const sourceScreenshots = process.env.QA_SCREENSHOT_DIR || 'qa-results/headless-live/screenshots';
const sourceDiagnostics = path.join(path.dirname(sourceScreenshots), 'diagnostics');
const resultsFile = process.env.QA_RESULTS_FILE || 'qa-results/headless-live/results.json';
const hostedPlaywrightResultsFile = process.env.QA_E2E_RESULTS_FILE || 'qa-results/hosted-e2e/results.json';
const hostedPlaywrightOutputDir = process.env.QA_E2E_OUTPUT_DIR || 'qa-results/hosted-e2e/preview-test-results';
const deployedUrl = process.env.QA_DEPLOYMENT_URL || 'UNVERIFIED — no approved preview URL discovered';
const deployedCommit = process.env.QA_DEPLOYED_COMMIT || 'UNVERIFIED';
const immutablePreview = /^https:\/\/parent-plus-varcel-(?!git-)[a-z0-9]{6,20}-appsworld2027\.vercel\.app\/?$/.test(deployedUrl)
  && /^dpl_[A-Za-z0-9]+$/.test(process.env.QA_VERCEL_DEPLOYMENT_ID || '');
const readOnlyBranchAlias = /^https:\/\/parent-plus-varcel-git-mm-development-appsworld2027\.vercel\.app\/?$/.test(deployedUrl);
const deploymentVerified = (immutablePreview || readOnlyBranchAlias) && /^[a-f0-9]{40}$/.test(deployedCommit);
const fixtureSummary = process.env.QA_FIXTURE_SUMMARY_FILE
  ? await readJson(process.env.QA_FIXTURE_SUMMARY_FILE, null)
  : null;
const accountProvisioning = fixtureSummary?.account_provisioning ?? (deploymentVerified
  ? 'NOT PERFORMED by this hosted UI report. No credentials are stored in this report.'
  : 'NOT ATTEMPTED: the approved non-production preview gate did not pass; no Auth account was created and no password was generated.');
const limitations = deploymentVerified
  ? ['Automated deployment QA uses headless Chromium, not interactive Chrome.', 'Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.', 'Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.', 'Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.', 'No real messages or payments are sent; no production data is used.']
  : ['Approved non-production Vercel preview and exact deployed SHA were not verified; the Playwright browser suite was not started.', 'No production alias or older deployment was used as a fallback.', 'No Auth mutations or Supabase rows were changed.'];
const harnessCommit = process.env.GITHUB_SHA || 'unknown';
const branch = process.env.GITHUB_REF_NAME || 'unknown';
const startedAt = process.env.QA_STARTED_AT || new Date().toISOString();
const completedAt = new Date().toISOString();
const ist = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date(completedAt));
const scenariosText = await fs.readFile('testing/test-pack/scenarios.csv', 'utf8');
const dataText = await fs.readFile('testing/test-pack/test_data.csv', 'utf8');
const scenarios = parseCsv(scenariosText);
const dataRows = parseCsv(dataText);
const playwright = await readJson(resultsFile, { suites: [] });
const hostedPlaywright = await readJson(hostedPlaywrightResultsFile, { suites: [] });
const hostedPlaywrightReport = collectHostedPlaywrightResults(hostedPlaywright);
const tests = [];
const canonicalIds = new Set(scenarios.map(row => row.test_id));
collectTests(playwright.suites, tests, canonicalIds);
// Treat only real, nonempty PNGs with a valid image header and dimensions as evidence.
// A name alone, a broken image, or an empty placeholder must never certify a scenario.
const screenshotFiles = [];
const rejectedScreenshots = [];
for (const file of (await walkFiles(sourceScreenshots)).filter(file => file.toLowerCase().endsWith('.png'))) {
  try {
    const bytes = await fs.readFile(file);
    const valid = bytes.length >= 45 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
      && bytes.readUInt32BE(8) === 13 && bytes.toString('ascii', 12, 16) === 'IHDR'
      && bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0
      && bytes.toString('ascii', bytes.length - 8, bytes.length - 4) === 'IEND';
    if (valid) screenshotFiles.push(file); else rejectedScreenshots.push(path.basename(file));
  } catch { rejectedScreenshots.push(path.basename(file)); }
}
const screenshotNames = screenshotFiles.map(file => path.basename(file));
const screenshotFor = id => screenshotNames.filter(name => name.startsWith(id + '--') || (id === 'SUPPLEMENTAL' && name.startsWith('SUPPLEMENTAL--')));
const testByScenario = new Map();
const duplicateScenarioIds = new Set();
for (const result of tests) if (result.scenarioId) {
  if (testByScenario.has(result.scenarioId)) duplicateScenarioIds.add(result.scenarioId);
  testByScenario.set(result.scenarioId, result);
}

await fs.mkdir(path.join(reportDir, 'screenshots'), { recursive: true });
await fs.mkdir(path.join(reportDir, 'diagnostics'), { recursive: true });
for (const file of screenshotFiles) await fs.copyFile(file, path.join(reportDir, 'screenshots', path.basename(file)));
for (const file of await walkFiles(sourceDiagnostics)) await fs.copyFile(file, path.join(reportDir, 'diagnostics', path.basename(file)));

const partialCoverage = {
  'core-classes-attendance-X-030': 'A single Not marked chip contrast and text-enlargement diagnostic; broader Schedule accessibility checks are not covered.',
  'login-signup-password-rules-X-011': 'Reveal/hide was verified. Paste, autofill and third-party password-manager integration were not fully exercised.',
  'login-signup-password-rules-X-036': 'Keyboard navigation and validation were exercised. Visible-focus styling and dialog focus trapping/return were not fully verified.',
  'login-signup-password-rules-X-037': 'Automated axe scan was executed. Manual screen-reader announcement testing was not performed.',
  'login-signup-password-rules-X-039': 'Portrait widths 320, 390, 768 and 1440 were exercised. Landscape orientation was not tested.'
};
const runDate = ist.slice(0, 10);
const results = scenarios.map(scenario => {
  const diagnostic = scenario.test_id === 'core-classes-attendance-X-030' ? tests.find(t => t.title.startsWith('QA-SCH-CONTRAST-001 ')) : undefined;
  const found = testByScenario.get(scenario.test_id);
  let status = 'NOT RUN';
  let actual = '';
  let evidence = '';
  if (!deploymentVerified) {
    status = 'BLOCKED';
    actual = 'BLOCKED: the approved non-production preview URL and exact deployed SHA were not verified; the browser suite was not started. No production alias or older deployment was used.';
    evidence = 'Run ' + runId + '; preview gate did not pass; zero browser tests and zero Auth mutation requests.';
  } else if (found) {
    status = found.status;
    const shots = screenshotFor(scenario.test_id);
    if (duplicateScenarioIds.has(scenario.test_id)) {
      status = 'BLOCKED';
      actual = 'Multiple executable results use this canonical ID. Resolve the ambiguous mapping before certification.';
    } else if (status === 'BLOCKED') {
      actual = found.error || 'Blocked by incomplete fixture prerequisite.';
    } else if (['PASS', 'FAIL'].includes(status) && shots.length === 0) {
      // Retain the raw failure/pass in the explanation; no terminal result is certified without screenshot evidence.
      actual = 'BLOCKED: browser assertion result was ' + found.status + ', but no valid screenshot is linked to this exact scenario ID. '
        + (found.error ? 'Original error: ' + found.error : 'Test: ' + found.title);
      status = 'BLOCKED';
    } else if (status === 'PASS' && partialCoverage[scenario.test_id]) {
      status = 'BLOCKED';
      actual = 'Partial coverage only: ' + partialCoverage[scenario.test_id];
    } else if (status === 'PASS') {
      actual = 'Live hosted UI interaction passed: ' + found.title + '. No Auth mutation request was sent.';
    } else if (status === 'FAIL') {
      actual = 'Live hosted UI assertion failed: ' + (found.error || found.title);
    } else {
      actual = 'Test did not complete: ' + found.title;
    }
    evidence = 'Headless Chromium on ' + deployedUrl + (shots.length ? '; screenshots: ' + shots.join('; ') : '');
  } else if (diagnostic) {
    status = 'BLOCKED';
    actual = 'Partial coverage only: ' + partialCoverage[scenario.test_id] + ' Diagnostic outcome: ' + diagnostic.status + (diagnostic.error ? '; ' + diagnostic.error : '');
    evidence = 'Headless Chromium on ' + deployedUrl + '; supplemental diagnostic QA-SCH-CONTRAST-001; screenshots: ' + screenshotFor(scenario.test_id).join('; ');
  } else {
    const needsIdentity = /signed in|signed-in|verified (coach|parent|account)|test account|parent account|coach account|email link|real inbox|test database|authenticated/i.test((scenario.preconditions || '') + ' ' + (scenario.steps || ''));
    const identitiesAvailable = Number(fixtureSummary?.account_count || 0) > 0;
    if (needsIdentity && !identitiesAvailable) {
      status = 'BLOCKED';
      actual = fixtureSummary ? 'BLOCKED: this scenario requires an authenticated role fixture, but this run did not provision a verified fictional account. See FIXTURE-SUMMARY.json for provisioning status.' : 'BLOCKED: this scenario requires authentication or a test database; this read-only run deliberately did not provision identities. Run authenticated DEV or the appropriate disposable-backend test method.';
    } else {
      actual = 'NOT RUN: no executable Playwright result with this exact canonical scenario ID was produced in this run. Existing unit, component and legacy E2E checks are not mapped to this scenario and cannot certify it.';
    }
    evidence = 'Run ' + runId + '; no exact scenario-level execution evidence';
  }
  return {
    ...scenario,
    tester_status: status,
    actual_result: actual,
    tester_evidence: evidence,
    issue_id: '',
    environment: deploymentVerified
      ? 'Headless Chromium against verified MM/development preview; exact Vercel commit status matched; parentplus-dev source config verified; password sign-in used the run-owned confirmed QA identity; no signup, recovery or resend email requests'
      : 'UNVERIFIED: no approved preview or deployed SHA; browser suite not started; checked-out source config points to parentplus-dev but deployed backend is unverified; no Auth mutation requests',
    commit_sha: deployedCommit,
    date: runDate
  };
});

const headers = Object.keys(scenarios[0] ?? {});
await fs.writeFile(path.join(reportDir, 'SCENARIO-RESULTS.csv'), csvText(headers, results));
const screenshotCoverage = results.map(row => {
  const found = testByScenario.get(row.test_id) || (row.test_id === 'core-classes-attendance-X-030' ? tests.find(t => t.title.startsWith('QA-SCH-CONTRAST-001 ')) : undefined);
  const shots = screenshotFor(row.test_id);
  return {
    test_id: row.test_id, feature: row.feature, priority: row.priority,
    tester_status: row.tester_status, raw_browser_status: found?.status ?? 'NOT RUN',
    screenshot_count: shots.length, screenshot_paths: shots.map(name => 'screenshots/' + name).join('; '),
    evidence_status: shots.length && found && !duplicateScenarioIds.has(row.test_id)
      ? (['PASS','FAIL'].includes(row.tester_status) ? 'VERIFIED RESULT' : 'PARTIAL EVIDENCE')
      : 'NO VERIFIED SCENARIO SCREENSHOT',
    remaining_gap: ['PASS','FAIL'].includes(row.tester_status) && shots.length
      ? '' : row.actual_result,
    commit_sha: deployedCommit, date: runDate
  };
});
const coverageHeaders = Object.keys(screenshotCoverage[0] ?? {});
await fs.writeFile(path.join(reportDir, 'SCREENSHOT-COVERAGE.csv'), csvText(coverageHeaders, screenshotCoverage));

// Keep the legacy hosted-browser suite distinct from canonical scenario certification.
// Preserve a complete, sanitized failure register in qa/reports and retain the
// actual screenshots/traces in the separate GitHub Actions artifact directories.
const hostedHeaders = ['file','suite','test_title','project','status','raw_status','duration_ms','retry_count','error','attachments'];
await fs.writeFile(path.join(reportDir, 'HOSTED-PLAYWRIGHT-RESULTS.csv'), csvText(hostedHeaders, hostedPlaywrightReport.rows));
const hostedFailures = hostedPlaywrightReport.rows.filter(row => row.status === 'FAIL' || row.status === 'FLAKY');
await fs.writeFile(path.join(reportDir, 'HOSTED-PLAYWRIGHT-FAILURES.csv'), csvText(hostedHeaders, hostedFailures));
const hostedPlaywrightSummary = [
  '# Hosted Playwright suite',
  '',
  '- Tests recorded: ' + hostedPlaywrightReport.counts.total,
  '- PASS: ' + hostedPlaywrightReport.counts.pass,
  '- FAIL: ' + hostedPlaywrightReport.counts.fail,
  '- FLAKY: ' + hostedPlaywrightReport.counts.flaky,
  '- SKIP: ' + hostedPlaywrightReport.counts.skipped,
  '- NOT RUN: ' + hostedPlaywrightReport.counts.notRun,
  '- Preview screenshot/trace directory in CI artifact: ' + hostedPlaywrightOutputDir,
  '- Complete results: HOSTED-PLAYWRIGHT-RESULTS.csv',
  '- Failures and flaky tests: HOSTED-PLAYWRIGHT-FAILURES.csv',
  '',
  'This suite uses the legacy mocked-backend E2E harness. Its feature-level results do not certify canonical scenario IDs unless an exact scenario crosswalk is independently recorded.',
  '',
  '## Repeated failure messages',
  ...(hostedPlaywrightReport.errorGroups.length
    ? hostedPlaywrightReport.errorGroups.map(group => '- ' + group.count + ' × ' + group.message)
    : ['- No failed or flaky tests recorded.'])
].join('\n') + '\n';
await fs.writeFile(path.join(reportDir, 'HOSTED-PLAYWRIGHT-SUMMARY.md'), hostedPlaywrightSummary);
const coverageMetrics = {
  canonical_total: scenarios.length,
  canonical_with_linked_screenshot: screenshotCoverage.filter(r => r.evidence_status !== 'NO VERIFIED SCENARIO SCREENSHOT').length,
  canonical_verified_result_with_screenshot: screenshotCoverage.filter(r => r.evidence_status === 'VERIFIED RESULT').length,
  canonical_partial_screenshot: screenshotCoverage.filter(r => r.evidence_status === 'PARTIAL EVIDENCE').length,
  canonical_without_verified_screenshot: screenshotCoverage.filter(r => r.evidence_status === 'NO VERIFIED SCENARIO SCREENSHOT').length,
  executed_canonical_without_verified_screenshot: screenshotCoverage.filter(r => r.raw_browser_status !== 'NOT RUN' && r.evidence_status === 'NO VERIFIED SCENARIO SCREENSHOT').length,
  rejected_screenshot_files: rejectedScreenshots,
  duplicated_scenario_ids: [...duplicateScenarioIds]
};
const screenshotAudit = [
  '# Scenario screenshot evidence audit', '',
  'Strict rule: each certified UI scenario has a real screenshot tied to its exact canonical ID; screenshots are not evidence of unexecuted or unrelated scenarios.',
  '',
  ...Object.entries(coverageMetrics).map(([k,v]) => '- ' + k + ': ' + (Array.isArray(v) ? (v.join(', ') || 'none') : v)),
  '', 'Full screenshot coverage: ' + (coverageMetrics.canonical_without_verified_screenshot === 0 && coverageMetrics.canonical_partial_screenshot === 0 ? 'COMPLETE' : 'INCOMPLETE'),
  '', 'See SCREENSHOT-COVERAGE.csv for every scenario. Unexecuted, partially executed and non-browser cases retain their real scope; no screenshots are fabricated.'
].join('\n') + '\n';
await fs.writeFile(path.join(reportDir, 'SCREENSHOT-AUDIT.md'), screenshotAudit);
const fixtureRows = fixtureSummary?.fixture_rows ?? [
  { role: 'Coach owner', email: 'qa-coach-owner-20261203@example.test', display_name: 'Fictional Coach Owner', academy: 'QA Academy 20261203', child: 'Test Aarav 01', age: '5', batch: 'Clay Juniors', class: 'QA Class 01', account_status: 'NOT CREATED', credential_status: 'NOT GENERATED', blocker: deploymentVerified ? 'Not provisioned in this report; no run-owned account manifest was supplied.' : 'Not provisioned because the approved preview gate did not pass; no Auth request was sent.' },
  { role: 'Second Coach / isolation', email: 'qa-coach-isolation-20261203@example.test', display_name: 'Fictional Second Coach', academy: 'QA Isolation Academy 20261203', child: 'Test Anaya 02', age: '6', batch: 'Art Juniors', class: 'QA Class 02', account_status: 'NOT CREATED', credential_status: 'NOT GENERATED', blocker: deploymentVerified ? 'Not provisioned in this report; no run-owned account manifest was supplied.' : 'Not provisioned because the approved preview gate did not pass; no Auth request was sent.' },
  { role: 'Parent', email: 'qa-parent-20261203@example.test', display_name: 'Fictional Parent', academy: 'QA Academy 20261203', child: 'Test Vivaan 03', age: '5', batch: 'Clay Juniors', class: 'QA Class 01', account_status: 'NOT CREATED', credential_status: 'NOT GENERATED', blocker: deploymentVerified ? 'Not provisioned in this report; no run-owned account manifest was supplied.' : 'Not provisioned because the approved preview gate did not pass; no Auth request was sent.' },
  { role: 'Staff / assistant', email: 'qa-staff-20261203@example.test', display_name: 'Fictional Staff', academy: 'QA Academy 20261203', child: 'N/A', age: 'N/A', batch: 'N/A', class: 'N/A', account_status: 'NOT CREATED', credential_status: 'NOT GENERATED', blocker: 'Provision only if the role is supported; requires secure Auth Admin provisioning.' }
];
const fixtureHeaders = Object.keys(fixtureRows[0] ?? {});
await fs.writeFile(path.join(reportDir, 'FIXTURE-PLAN.csv'), csvText(fixtureHeaders, fixtureRows));
const dependencyOrder = ['Academy','Student / Child','Batch','Enrollment','Class session','Attendance','Parent family','Parent family child','Parent connection request','Parent coach link','Fee invoice','Synthetic manual fee payment','Synthetic fee payment reversal','Staff invite','Staff academy assignment'];
const dependencyRows = fixtureRows.filter(row => row.entity_type).map(row => ({
  sequence: String(Math.max(0, dependencyOrder.indexOf(row.entity_type)) + 1),
  entity_type: row.entity_type,
  entity_id: row.entity_id || '',
  created_by_scenario: row.created_by_scenario || '',
  consumed_by_scenarios: row.consumed_by_scenarios || '',
  cleanup_status: row.cleanup_status || '',
  notes: row.notes || ''
}));
await fs.writeFile(path.join(reportDir, 'FIXTURE-DEPENDENCY-CHAIN.csv'), csvText(
  ['sequence','entity_type','entity_id','created_by_scenario','consumed_by_scenarios','cleanup_status','notes'],
  dependencyRows
));

const counts = results.reduce((acc, row) => { acc[row.tester_status] = (acc[row.tester_status] || 0) + 1; return acc; }, {});
const supplemental = tests.filter(result => !result.scenarioId);
const diagnosticFiles = await Promise.all((await walkFiles(sourceDiagnostics)).map(async file => readJson(file, {})));
const totalAuthMutationRequests = diagnosticFiles.reduce((sum, item) => sum + (item.auth_mutation_requests?.length ?? 0), 0);
const totalAuthLoginRequests = diagnosticFiles.reduce((sum, item) => sum + (item.auth_login_requests?.length ?? 0), 0);
const metadata = {
  run_id: runId,
  date_ist: runDate,
  completed_at_ist: ist,
  started_at: startedAt,
  completed_at: completedAt,
  repository: 'appsworld2027/Parent-plus-',
  branch,
  harness_commit: harnessCommit,
  deployed_url: deployedUrl,
  deployed_commit: deployedCommit,
  vercel_deployment_id: process.env.QA_VERCEL_DEPLOYMENT_ID || null,
  qa_request_id: process.env.QA_REQUEST_ID || null,
  workflow_trigger_commit: process.env.GITHUB_SHA || null,
  preview_kind: immutablePreview ? 'immutable-deployment-url' : readOnlyBranchAlias ? 'verified-branch-alias-read-only' : 'unverified',
  backend_target: deploymentVerified
    ? 'parentplus-dev (zcgcnycnanqkbdlwojln), verified from the exact checked-out commit whose Vercel status succeeded'
    : 'UNVERIFIED: checked-out config points to parentplus-dev, but no exact Vercel deployment was verified',
  browser: deploymentVerified ? 'Playwright Chromium headless' : 'NOT STARTED: preview verification gate blocked before Playwright',
  canonical_scenario_count: scenarios.length,
  feature_count: new Set(scenarios.map(row => row.feature)).size,
  test_data_rows_available: dataRows.length,
  executed_playwright_tests: tests.length,
  supplemental_tests: supplemental.length,
  screenshot_count: screenshotFiles.length,
  screenshot_coverage: coverageMetrics,
  auth_mutation_requests: totalAuthMutationRequests,
  auth_signup_recovery_resend_requests: totalAuthMutationRequests,
  auth_login_requests: totalAuthLoginRequests,
  scenario_status_counts: counts,
  hosted_playwright: hostedPlaywrightReport.counts,
  hosted_playwright_output_dir: hostedPlaywrightOutputDir,
  account_provisioning: accountProvisioning,
  data_mutation: fixtureSummary?.data_mutation ?? 'NONE in this run. No Auth mutation requests or Supabase row writes were made by the hosted browser suite.',
  fixture_cleanup_status: fixtureSummary?.cleanup_status ?? 'NOT RUN',
  session_revocation: fixtureSummary?.session_revocation ?? 'NOT RUN',
  auth_user_cleanup: fixtureSummary?.auth_user_cleanup ?? 'NOT RUN',
  fixture_ids: fixtureSummary?.fixture_ids ?? {},
  limitations
};
await fs.writeFile(path.join(reportDir, 'RUN-METADATA.json'), JSON.stringify(metadata, null, 2) + '\n');

const screenshotGallery = screenshotNames.map(name =>
  '<a class="shot" href="screenshots/' + encodeURIComponent(name) + '"><img loading="lazy" src="screenshots/' + encodeURIComponent(name) + '" alt="' + htmlEscape(name) + '"><span>' + htmlEscape(name) + '</span></a>'
).join('');
const tableRows = results.map(row => {
  const shots = screenshotFor(row.test_id);
  const shotHtml = shots.length ? shots.map(name => '<a href="screenshots/' + encodeURIComponent(name) + '"><img class="thumb" loading="lazy" src="screenshots/' + encodeURIComponent(name) + '" alt="' + htmlEscape(name) + '"></a>').join(' ') : '—';
  return '<tr data-status="' + htmlEscape(row.tester_status) + '" data-feature="' + htmlEscape(row.feature) + '">' +
    '<td><code>' + htmlEscape(row.test_id) + '</code></td>' +
    '<td>' + htmlEscape(row.feature) + '</td>' +
    '<td>' + htmlEscape(row.priority || 'P1 (blank per test-pack README)') + '</td>' +
    '<td><span class="status ' + htmlEscape(row.tester_status.toLowerCase().replace(/\s+/g, '-')) + '">' + htmlEscape(row.tester_status) + '</span></td>' +
    '<td>' + htmlEscape(row.test_type) + '</td>' +
    '<td>' + htmlEscape(row.expected_result) + '</td>' +
    '<td>' + htmlEscape(row.actual_result) + '<div class="evidence">' + htmlEscape(row.tester_evidence) + '</div></td>' +
    '<td class="screens">' + shotHtml + '</td></tr>';
}).join('\n');
const supplementalRows = supplemental.map(item => {
  const token = item.title.trim().split(/\s+/, 1)[0];
  const prefix = token || 'SUPPLEMENTAL';
  const shots = screenshotFor(prefix);
  const status = ['PASS','FAIL'].includes(item.status) && !shots.length ? 'BLOCKED' : item.status;
  const evidence = shots.map(name => '<a href="screenshots/' + htmlEscape(name) + '">' + htmlEscape(name) + '</a>').join('<br>');
  return '<tr><td>' + htmlEscape(item.title) + '</td><td>' + htmlEscape(status) + '</td><td>' + htmlEscape(shots.length ? (item.error || 'Completed with linked screenshots.') : 'No valid scenario-linked screenshot; raw result: ' + item.status + (item.error ? '. ' + item.error : '')) + '</td><td>' + (evidence || 'No screenshot') + '</td></tr>';
}).join('\n');
const summaryCards = ['PASS','FAIL','BLOCKED','NOT RUN'].map(status =>
  '<div class="card"><b>' + (counts[status] || 0) + '</b><span>' + status + '</span></div>'
).join('');
const features = [...new Set(results.map(row => row.feature))].sort();
const featureOptions = features.map(feature => '<option value="' + htmlEscape(feature) + '">' + htmlEscape(feature) + '</option>').join('');
const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Parent Plus Headless QA ' + htmlEscape(runId) + '</title>' +
'<style>body{font:14px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;margin:0;background:#f6f7f9;color:#17202a}header{background:#17202a;color:#fff;padding:28px 4vw}header h1{margin:0 0 8px;font-size:24px}header p{margin:4px 0;color:#dbe3eb}.wrap{padding:24px 4vw}.cards{display:grid;grid-template-columns:repeat(4,minmax(110px,1fr));gap:12px;margin:18px 0}.card{background:#fff;border:1px solid #dce2e8;border-radius:10px;padding:14px}.card b{display:block;font-size:26px}.card span{color:#56616e}.panel{background:#fff;border:1px solid #dce2e8;border-radius:10px;padding:18px;margin:16px 0}.warn{border-left:4px solid #d69e2e}.filters{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}input,select{padding:9px;border:1px solid #b9c2cc;border-radius:7px;min-width:180px}table{border-collapse:collapse;width:100%;background:#fff}th,td{padding:10px;border-bottom:1px solid #e2e6eb;text-align:left;vertical-align:top}th{background:#eef1f4;position:sticky;top:0}td{max-width:460px}.status{font-weight:700}.pass{color:#18794e}.fail{color:#b42318}.blocked{color:#9a6700}.not-run{color:#667085}.evidence{font-size:12px;color:#667085;margin-top:6px;word-break:break-word}.thumb{width:110px;max-height:160px;object-fit:cover;border:1px solid #dce2e8;border-radius:5px;margin:3px}.screens{min-width:125px}.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}.shot{display:flex;flex-direction:column;gap:5px;color:#344054;text-decoration:none;font-size:11px;word-break:break-word}.shot img{width:100%;height:160px;object-fit:contain;background:#e9edf2;border:1px solid #dce2e8;border-radius:6px}.muted{color:#667085}code{font-size:12px;word-break:break-word}@media(max-width:760px){.cards{grid-template-columns:repeat(2,1fr)}table{font-size:12px}.wrap{padding:16px}.panel{overflow-x:auto}}</style></head><body>' +
'<header><h1>Parent Plus — Hosted Headless QA</h1><p>Run: ' + htmlEscape(runId) + ' · Completed: ' + htmlEscape(ist) + ' IST</p><p>Environment: ' + htmlEscape(deployedUrl) + ' · Preview verified: ' + (deploymentVerified ? 'YES' : 'NO') + ' · Browser: ' + htmlEscape(metadata.browser) + '</p><p>Backend: ' + htmlEscape(metadata.backend_target) + '</p><p>Deployed commit: ' + htmlEscape(deployedCommit) + ' · Harness commit: ' + htmlEscape(harnessCommit) + '</p></header><main class="wrap">' +
'<section class="cards">' + summaryCards + '</section>' +
'<section class="panel"><h2>Execution summary</h2><p>Preview gate verified: <b>' + (deploymentVerified ? 'YES' : 'NO') + '</b>. Canonical scenarios: <b>' + scenarios.length + '</b> across <b>' + metadata.feature_count + '</b> features. Test-data rows available: <b>' + dataRows.length + '</b>. Headless Playwright tests executed: <b>' + tests.length + '</b>. Screenshots captured: <b>' + screenshotFiles.length + '</b>. Password sign-in requests: <b>' + totalAuthLoginRequests + '</b> · signup/recovery/resend requests: <b>' + totalAuthMutationRequests + '</b>.</p><p><b>Scenario screenshot coverage:</b> ' + coverageMetrics.canonical_with_linked_screenshot + ' / ' + coverageMetrics.canonical_total + ' with linked screenshots; ' + coverageMetrics.canonical_verified_result_with_screenshot + ' certified result(s); ' + coverageMetrics.canonical_partial_screenshot + ' partial; ' + coverageMetrics.canonical_without_verified_screenshot + ' without verified screenshot evidence. <a href="SCREENSHOT-COVERAGE.csv">Per-scenario screenshot audit</a> · <a href="SCREENSHOT-AUDIT.md">Coverage summary</a>.</p><p>Scenario-level outcomes are recorded in <a href="SCENARIO-RESULTS.csv">SCENARIO-RESULTS.csv</a>. Synthetic role and data fixture plan: <a href="FIXTURE-PLAN.csv">FIXTURE-PLAN.csv</a> · <a href="FIXTURE-DEPENDENCY-CHAIN.csv">Academy-to-fees dependency chain</a>. Run metadata: <a href="RUN-METADATA.json">RUN-METADATA.json</a>.</p></section>' +
'<section class="panel warn"><h2>Important limitations</h2><ul>' + limitations.map(item => '<li>' + htmlEscape(item) + '</li>').join('') + '</ul><p>This report does not certify launch readiness.</p></section>' +
'<section class="panel"><h2>All canonical test cases (' + scenarios.length + ')</h2><div class="filters"><input id="search" placeholder="Search ID, feature, expected result…"><select id="status"><option value="">All statuses</option><option>PASS</option><option>FAIL</option><option>BLOCKED</option><option>NOT RUN</option></select><select id="feature"><option value="">All features</option>' + featureOptions + '</select></div><div class="muted" id="visibleCount"></div><table id="cases"><thead><tr><th>Test ID</th><th>Feature</th><th>Priority</th><th>Status</th><th>Type</th><th>Expected result</th><th>Actual result / evidence</th><th>Screenshots</th></tr></thead><tbody>' + tableRows + '</tbody></table></section>' +
'<section class="panel"><h2>Supplemental browser tests</h2><p class="muted">These are additional role-specific and legacy browser checks. They are not canonical scenario IDs unless an explicit scenario crosswalk is recorded.</p><table><thead><tr><th>Test</th><th>Status</th><th>Result</th><th>Screenshots</th></tr></thead><tbody>' + supplementalRows + '</tbody></table></section>' +
'<section class="panel"><h2>Hosted legacy Playwright suite</h2><p>Recorded: <b>' + hostedPlaywrightReport.counts.total + '</b> · PASS: <b>' + hostedPlaywrightReport.counts.pass + '</b> · FAIL: <b>' + hostedPlaywrightReport.counts.fail + '</b> · FLAKY: <b>' + hostedPlaywrightReport.counts.flaky + '</b> · SKIP: <b>' + hostedPlaywrightReport.counts.skipped + '</b>.</p><p><a href="HOSTED-PLAYWRIGHT-SUMMARY.md">Suite summary</a> · <a href="HOSTED-PLAYWRIGHT-RESULTS.csv">All results</a> · <a href="HOSTED-PLAYWRIGHT-FAILURES.csv">Failure register</a>. Full screenshots and traces are retained in the CI artifact under ' + htmlEscape(hostedPlaywrightOutputDir) + '.</p><p class="muted">Legacy mocked-backend results are not canonical scenario certification.</p></section>' +
'<section class="panel"><h2>Screen interaction screenshots (' + screenshotFiles.length + ')</h2><div class="gallery">' + screenshotGallery + '</div></section>' +
'<section class="panel"><h2>Fictional account provisioning</h2><p>' + htmlEscape(accountProvisioning) + ' Passwords and tokens are never stored in repository reports.</p></section>' +
'<p class="muted">Generated from the repository test pack and Playwright JSON results. No canonical expected results were modified.</p></main>' +
'<script>const rows=[...document.querySelectorAll("#cases tbody tr")];function filter(){const q=document.querySelector("#search").value.toLowerCase();const s=document.querySelector("#status").value;const f=document.querySelector("#feature").value;let n=0;for(const r of rows){const ok=(!q||r.innerText.toLowerCase().includes(q))&&(!s||r.dataset.status===s)&&(!f||r.dataset.feature===f);r.hidden=!ok;if(ok)n++;}document.querySelector("#visibleCount").textContent=n+" of "+rows.length+" scenarios shown";}for(const id of ["search","status","feature"])document.getElementById(id).addEventListener("input",filter);filter();</script></body></html>';
await fs.writeFile(path.join(reportDir, 'index.html'), html);
const summary = [
  '# Hosted headless QA — ' + runId,
  '',
  '- Completed: ' + ist + ' IST',
  '- Deployed URL: ' + deployedUrl,
  '- Deployed commit: ' + deployedCommit,
  '- Harness commit: ' + harnessCommit,
  '- Canonical scenarios: ' + scenarios.length,
  '- Features: ' + metadata.feature_count,
  '- Test-data rows: ' + dataRows.length,
  '- Executed Playwright tests: ' + tests.length,
  '- Screenshots: ' + screenshotFiles.length,
  '- Hosted legacy Playwright: ' + hostedPlaywrightReport.counts.pass + ' PASS, ' + hostedPlaywrightReport.counts.fail + ' FAIL, ' + hostedPlaywrightReport.counts.flaky + ' FLAKY, ' + hostedPlaywrightReport.counts.skipped + ' SKIP',
  '- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv',
  '- Password sign-in requests: ' + totalAuthLoginRequests,
  '- Signup/recovery/resend requests: ' + totalAuthMutationRequests,
  '',
  '## Screenshot coverage',
  '- Canonical with actual linked screenshots: ' + coverageMetrics.canonical_with_linked_screenshot + ' / ' + coverageMetrics.canonical_total,
  '- Certified result with screenshot: ' + coverageMetrics.canonical_verified_result_with_screenshot,
  '- Partial screenshot evidence: ' + coverageMetrics.canonical_partial_screenshot,
  '- No verified screenshot: ' + coverageMetrics.canonical_without_verified_screenshot,
  '- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md', '',
  '## Scenario status counts',
  ...Object.entries(counts).map(([key, value]) => '- ' + key + ': ' + value),
  '',
  '## Limitations',
  ...metadata.limitations.map(item => '- ' + item),
  '',
  'Report: index.html'
].join('\n');
await fs.writeFile(path.join(reportDir, 'SUMMARY.md'), summary + '\n');
// The preview-wait step can fail before Playwright creates its results directory.
// The always-run report builder must still emit a failure report without ENOENT.
await fs.mkdir(path.dirname(resultsFile), { recursive: true });
await fs.writeFile(path.join(path.dirname(resultsFile), 'summary.md'), summary + '\n');
process.stdout.write(summary + '\n');
