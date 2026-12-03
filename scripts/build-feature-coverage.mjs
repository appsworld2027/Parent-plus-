import fs from 'node:fs';
import path from 'node:path';

const reportDir = process.env.QA_REPORT_DIR || 'testing/qa-report';
const scenarioFile = 'testing/test-pack/scenarios.csv';
const unitFile = process.env.QA_UNIT_RESULTS_FILE || 'reports/unit.json';
const componentFile = process.env.QA_COMPONENT_RESULTS_FILE || 'reports/component.json';
const testReportFile = process.env.QA_TEST_REPORT_FILE || 'reports/test-report.md';
const e2eFile = process.env.QA_E2E_RESULTS_FILE || 'qa-results/hosted-e2e/results.json';
const e2eOutputDir = process.env.QA_E2E_OUTPUT_DIR || 'qa-results/hosted-e2e/test-results';
const writeFile = process.env.QA_RESULTS_FILE || 'qa-results/write-journeys/results.json';

function readText(file) { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } }
function readJson(file) { try { return JSON.parse(readText(file)); } catch { return null; } }
function parseCsv(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field.replace(/\r$/, '')); if (row.some(v => v !== '')) rows.push(row); row = []; field = ''; }
    else field += ch;
  }
  if (field !== '' || row.length) { row.push(field.replace(/\r$/, '')); if (row.some(v => v !== '')) rows.push(row); }
  if (!rows.length) return [];
  const headers = rows.shift().map(h => h.trim());
  return rows.map(values => Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ''])));
}
function csvCell(value) {
  const s = value == null ? '' : Array.isArray(value) ? value.join('; ') : String(value);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function writeCsv(file, headers, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, [headers.join(','), ...rows.map(row => headers.map(h => csvCell(row[h])).join(','))].join('\n') + '\n');
}
function norm(value) { return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
function relative(file) {
  if (!file) return '';
  const p = path.isAbsolute(file) ? path.relative(process.cwd(), file) : file;
  return p.replace(/\\/g, '/').replace(/^\.\//, '');
}
function statusName(value) {
  const s = String(value || '').toLowerCase();
  if (['passed', 'pass', 'expected'].includes(s)) return 'PASS';
  if (['failed', 'failure', 'timedout', 'timed_out', 'interrupted'].includes(s)) return 'FAIL';
  if (['skipped', 'pending', 'todo', 'disabled'].includes(s)) return 'SKIPPED';
  return 'UNKNOWN';
}
function exactScenarioId(text, scenarioIds) {
  const matches = String(text || '').match(/[a-z0-9]+(?:-[a-z0-9]+)*-X-\d{3}/gi) || [];
  return matches.find(id => scenarioIds.has(id.toLowerCase())) || '';
}
function escapeHtml(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const scenarios = parseCsv(readText(scenarioFile));
const scenarioResults = parseCsv(readText(path.join(reportDir, 'SCENARIO-RESULTS.csv')));
if (!scenarios.length) throw new Error('Canonical scenarios.csv could not be read; feature coverage cannot be generated.');
const featureSet = new Set(scenarios.map(s => s.feature || s.Feature).filter(Boolean));
const features = [...featureSet].sort();
const scenarioIds = new Set(scenarios.map(s => String(s.scenario_id || s['Test ID'] || s.test_id || '').toLowerCase()).filter(Boolean));
const featureByScenario = new Map(scenarios.map(s => [String(s.scenario_id || s['Test ID'] || s.test_id || '').toLowerCase(), s.feature || s.Feature]));
const scenarioCounts = new Map(features.map(f => [f, { total: 0, PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT RUN': 0, 'NOT APPLICABLE': 0 }]));
for (const s of scenarios) {
  const f = s.feature || s.Feature;
  if (scenarioCounts.has(f)) scenarioCounts.get(f).total++;
}
for (const r of scenarioResults) {
  const f = r.Feature || r.feature;
  const status = String(r.Status || r.status || '').toUpperCase();
  if (scenarioCounts.has(f) && Object.prototype.hasOwnProperty.call(scenarioCounts.get(f), status)) scenarioCounts.get(f)[status]++;
}

// Explicit feature aliases. Non-exact associations are feature-level only and never certify canonical scenario IDs.
const aliases = {
  'attendance-patterns': ['attendance-patterns', 'attendance-pattern'],
  'attendance-correction': ['attendance-correction'],
  'cancel-reason': ['cancel-reason'],
  'child-progress-timeline': ['child-progress-timeline', 'child-progress', 'progress-timeline'],
  'class-announcements': ['class-announcements', 'announcements'],
  'class-instructor': ['class-instructor', 'instructor'],
  'class-reminders': ['class-reminders', 'class-reminder'],
  'coach-needs-you': ['coach-needs-you', 'needs-you'],
  'coach-plus-child-card': ['coach-plus-child-card', 'child-card'],
  'coach-plus-class-share': ['coach-plus-class-share', 'class-share'],
  'coach-plus-coach-page': ['coach-plus-coach-page', 'coach-page'],
  'coach-plus-trial-waitlist': ['coach-plus-trial-waitlist', 'trial-waitlist', 'visitor-requests', 'trial-enrolment', 'trial-guards', 'trial-requests'],
  'coach-plus-week-fees-unwell': ['coach-plus-week-fees-unwell', 'week-fees-unwell'],
  'coach-spotlight': ['coach-spotlight', 'spotlight'],
  'core-academy-onboarding': ['core-academy-onboarding', 'academy-onboarding'],
  'core-class-media': ['core-class-media', 'class-media'],
  'core-classes-attendance': ['core-classes-attendance', 'classes-attendance', 'class-attendance'],
  'core-feedback-observations': ['core-feedback-observations', 'feedback-observations', 'observations'],
  'core-fees': ['core-fees', 'fee-management', 'coach-fees'],
  'core-parent-identity': ['core-parent-identity', 'parent-identity', 'parent-connection'],
  'core-parent-workspace': ['core-parent-workspace', 'parent-workspace'],
  'core-profile-photos': ['core-profile-photos', 'profile-photos', 'coach-photos', 'student-photo', 'observation-photo', 'photos-test'],
  'core-roster': ['core-roster', 'roster'],
  'core-roster-scan': ['core-roster-scan', 'roster-scan'],
  'core-shell-diagnostics': ['core-shell-diagnostics', 'shell-diagnostics', 'diagnostics'],
  'core-whatsapp-share': ['core-whatsapp-share', 'whatsapp-share', 'whatsapp'],
  'end-of-day-queue': ['end-of-day-queue', 'end-of-day'],
  'excused-attendance': ['excused-attendance', 'attendance-excused', 'excused-status', 'excused'],
  'fee-receipts': ['fee-receipts', 'fee-receipt'],
  'fee-reminders': ['fee-reminders', 'fee-reminder'],
  'holiday-calendar': ['holiday-calendar', 'holidays'],
  'leave-one-batch': ['leave-one-batch', 'leave-batch'],
  'login-academy-isolation': ['login-academy-isolation', 'academy-isolation'],
  'login-recovery': ['login-recovery', 'login-recovery', 'password-recovery'],
  'login-session-stability': ['login-session-stability', 'session-stability'],
  'login-signin-verification': ['login-signin-verification', 'signin-verification', 'sign-in-verification'],
  'login-signout-change-password': ['login-signout-change-password', 'signout-change-password'],
  'login-signup-password-rules': ['login-signup-password-rules', 'signup-password-rules'],
  'monthly-progress-report': ['monthly-progress-report', 'progress-report', 'monthly-report'],
  'needs-you-fees-overdue': ['needs-you-fees-overdue', 'fees-overdue'],
  'parent-attendance': ['parent-attendance'],
  'parent-notification-badge': ['parent-notification-badge', 'notification-badge'],
  'parent-quick-signals': ['parent-quick-signals', 'quick-signals'],
  'parent-reactions': ['parent-reactions'],
  'provider-listing-publish': ['provider-listing-publish', 'listing-publish'],
  'provider-profile-verification': ['provider-profile-verification', 'profile-verification'],
  'quick-start-safety-card': ['quick-start-safety-card', 'quick-start-safety', 'quick-start'],
  'restore-archived': ['restore-archived', 'archive-restore', 'roster-lifecycle', 'restored'],
  'safety-notes': ['safety-notes'],
  'schedule-changes': ['schedule-changes'],
  'signal-attendance': ['signal-attendance'],
  'smart-attendance-defaults': ['smart-attendance-defaults', 'smart-attendance'],
  'teaching-path': ['teaching-path'],
  'trial-requests': ['trial-requests'],
  'web-push': ['web-push']
};
function matchFeatures(text) {
  const value = norm(text);
  return features.filter(feature => {
    const list = aliases[feature] || [feature];
    return list.some(alias => {
      const a = norm(alias);
      return a.length >= 5 && ('-' + value + '-').includes('-' + a + '-');
    });
  });
}

const crosswalk = [];
const featureEvidence = new Map(features.map(f => [f, {
  unit: { total: 0, pass: 0, fail: 0, skipped: 0, files: new Set() },
  component: { total: 0, pass: 0, fail: 0, skipped: 0, files: new Set() },
  e2e: { total: 0, pass: 0, fail: 0, skipped: 0, files: new Set() },
  write: { total: 0, pass: 0, fail: 0, skipped: 0, files: new Set() }
}]));
const suiteStats = new Map();
function addSuiteTest(suite, file, title, status, attachments = []) {
  const scenarioId = exactScenarioId(title + ' ' + file, scenarioIds);
  const exactFeature = scenarioId ? featureByScenario.get(scenarioId.toLowerCase()) : '';
  const matched = exactFeature ? [exactFeature] : matchFeatures(file + ' ' + title);
  const mapping = scenarioId ? 'EXACT_CANONICAL_SCENARIO_ID' : matched.length ? 'FEATURE_FILE_TITLE_ALIAS' : 'UNMAPPED';
  const testKey = suite + '|' + file + '|' + title;
  const record = { suite, test_id: scenarioId || '', title, file, status, features: matched, mapping, screenshots: attachments };
  crosswalk.push(record);
  if (!suiteStats.has(suite)) suiteStats.set(suite, { total: 0, pass: 0, fail: 0, skipped: 0, mapped: 0, unmapped: 0, scenarioIds: new Set() });
  const stats = suiteStats.get(suite);
  stats.total++;
  if (status === 'PASS') stats.pass++;
  else if (status === 'FAIL') stats.fail++;
  else if (status === 'SKIPPED') stats.skipped++;
  if (matched.length) stats.mapped++; else stats.unmapped++;
  if (scenarioId) stats.scenarioIds.add(scenarioId);
  const key = suite.includes('Component') ? 'component' : suite.includes('Unit') ? 'unit' : suite.includes('Hosted Playwright') ? 'e2e' : suite.includes('Hosted DEV') ? 'write' : '';
  if (key) for (const f of matched) {
    const target = featureEvidence.get(f)[key];
    target.total++;
    if (status === 'PASS') target.pass++;
    else if (status === 'FAIL') target.fail++;
    else if (status === 'SKIPPED') target.skipped++;
    target.files.add(file);
  }
}

function collectVitest(file, suiteName) {
  const json = readJson(file);
  if (!json) return;
  for (const f of json.testResults || []) {
    const fileName = relative(f.name);
    for (const test of f.assertionResults || []) {
      const title = [...(test.ancestorTitles || []), test.title || test.fullName || 'untitled'].join(' › ');
      addSuiteTest(suiteName, fileName, title, statusName(test.status), []);
    }
  }
}
function collectPlaywright(jsonFile, suiteName) {
  const json = readJson(jsonFile);
  if (!json) return;
  function visit(suite, parentFile = '') {
    const fileName = relative(suite.file || parentFile);
    for (const spec of suite.specs || []) {
      const specTitle = spec.title || '';
      for (const test of spec.tests || []) {
        const result = (test.results || []).slice(-1)[0] || {};
        const status = statusName(result.status || test.status || test.expectedStatus);
        const title = [specTitle, test.title].filter(Boolean).join(' › ');
        const attachments = (result.attachments || []).filter(a => a.path).map(a => ({ name: a.name || 'attachment', path: a.path }));
        addSuiteTest(suiteName, fileName, title, status, attachments);
      }
    }
    for (const child of suite.suites || []) visit(child, fileName);
  }
  for (const suite of json.suites || []) visit(suite, '');
}

collectVitest(unitFile, 'Browserless Unit and in-memory DB');
collectVitest(componentFile, 'Browserless Component render');
collectPlaywright(e2eFile, 'Hosted Playwright (mocked backend)');
collectPlaywright(writeFile, 'Hosted DEV write journeys');

const testReport = readText(testReportFile);
const typeLine = testReport.split('\n').find(line => /\|\s*Type check\s*\|/.test(line)) || '';
const typeMatch = typeLine.match(/\|\s*Type check\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|/);
const typeTotal = typeMatch ? Number(typeMatch[1]) : 0;
const typePass = typeMatch ? Number(typeMatch[2]) : 0;
const typeFail = typeMatch ? Number(typeMatch[3]) : 0;
const typeSkip = typeMatch ? Number(typeMatch[4]) : 0;
if (typeTotal) {
  suiteStats.set('Browserless TypeScript check', { total: typeTotal, pass: typePass, fail: typeFail, skipped: typeSkip, mapped: 0, unmapped: typeTotal, scenarioIds: new Set() });
  crosswalk.push({ suite: 'Browserless TypeScript check', test_id: '', title: 'tsc --noEmit', file: 'TypeScript project check', status: typeFail ? 'FAIL' : 'PASS', features: [], mapping: 'PROJECT_WIDE_NOT_FEATURE_MAPPED', screenshots: [] });
}

const suiteRows = [...suiteStats.entries()].map(([suite, s]) => ({
  suite, total: s.total, passed: s.pass, failed: s.fail, skipped: s.skipped,
  feature_mapped_tests: s.mapped, feature_unmapped_tests: s.unmapped,
  exact_canonical_scenario_ids: s.scenarioIds.size,
  execution_scope: suite.includes('Hosted DEV') ? 'Hosted Vercel UI + real parentplus-dev Auth/RLS writes' :
    suite.includes('Hosted Playwright') ? 'Hosted Vercel UI + fictional mocked transport; no DEV data writes' :
    suite.includes('TypeScript') ? 'Static type check; no runtime journey' :
    'Local browserless unit/in-memory DB/component execution',
  notes: 'Feature alias mapping is not canonical scenario certification.'
}));
const totals = {
  features: features.length,
  featuresWithAnyEvidence: features.filter(f => {
    const e = featureEvidence.get(f);
    return e.unit.pass + e.unit.fail + e.component.pass + e.component.fail + e.e2e.pass + e.e2e.fail + e.write.pass + e.write.fail > 0 ||
      (scenarioCounts.get(f)?.PASS || 0) + (scenarioCounts.get(f)?.FAIL || 0) > 0;
  }).length,
  featuresWithHostedUi: features.filter(f => featureEvidence.get(f).e2e.pass + featureEvidence.get(f).e2e.fail + featureEvidence.get(f).write.pass + featureEvidence.get(f).write.fail > 0).length,
  featuresWithDevRls: features.filter(f => featureEvidence.get(f).write.pass + featureEvidence.get(f).write.fail > 0 || (scenarioCounts.get(f)?.PASS || 0) + (scenarioCounts.get(f)?.FAIL || 0) > 0).length,
  featuresWithoutEvidence: features.filter(f => {
    const e = featureEvidence.get(f);
    return e.unit.pass + e.unit.fail + e.component.pass + e.component.fail + e.e2e.pass + e.e2e.fail + e.write.pass + e.write.fail === 0 && (scenarioCounts.get(f)?.PASS || 0) + (scenarioCounts.get(f)?.FAIL || 0) === 0;
  })
};

const featureRows = features.map(feature => {
  const s = scenarioCounts.get(feature);
  const e = featureEvidence.get(feature);
  const suites = ['unit', 'component', 'e2e', 'write'].filter(k => e[k].total > 0);
  let level = 'NO_EXECUTION_EVIDENCE';
  if (e.unit.fail + e.component.fail + e.e2e.fail + e.write.fail > 0 || s.FAIL > 0) level = 'ATTENTION_FAILURES';
  else if (s.PASS > 0 || e.write.pass > 0) level = 'HOSTED_DEV_RLS';
  else if (e.e2e.pass > 0) level = 'HOSTED_UI_MOCKED';
  else if (e.unit.pass + e.component.pass > 0) level = 'BROWSERLESS_ONLY';
  return {
    feature, canonical_scenarios: s.total, canonical_pass: s.PASS, canonical_fail: s.FAIL,
    canonical_blocked: s.BLOCKED, canonical_not_run: s['NOT RUN'],
    hosted_playwright_tests: e.e2e.total, hosted_playwright_pass: e.e2e.pass, hosted_playwright_fail: e.e2e.fail, hosted_playwright_skipped: e.e2e.skipped,
    browserless_unit_tests: e.unit.total, browserless_unit_pass: e.unit.pass, browserless_unit_fail: e.unit.fail,
    browserless_component_tests: e.component.total, browserless_component_pass: e.component.pass, browserless_component_fail: e.component.fail,
    hosted_dev_write_tests: e.write.total, hosted_dev_write_pass: e.write.pass, hosted_dev_write_fail: e.write.fail,
    evidence_level: level, suites_with_evidence: suites.join('; '),
    source_files: [...new Set([...e.unit.files, ...e.component.files, ...e.e2e.files, ...e.write.files])].sort().join('; '),
    notes: 'Non-exact suite mappings are file/title alias associations only; they do not certify individual canonical scenarios.'
  };
});

const duplicateRows = [];
for (const feature of features) {
  const e = featureEvidence.get(feature);
  const suites = [
    ['Browserless Unit', e.unit.total], ['Browserless Component', e.component.total],
    ['Hosted Playwright', e.e2e.total], ['Hosted DEV write', e.write.total]
  ].filter(([, count]) => count > 0);
  if (suites.length > 1) duplicateRows.push({
    feature, overlapping_suites: suites.map(([name]) => name).join('; '),
    tests_by_suite: suites.map(([name, count]) => name + '=' + count).join('; '),
    note: 'Suite overlap at feature level; this is not proof of duplicate test cases.'
  });
}
const scenarioSuiteMap = new Map();
for (const item of crosswalk.filter(t => t.test_id)) {
  if (!scenarioSuiteMap.has(item.test_id)) scenarioSuiteMap.set(item.test_id, new Set());
  scenarioSuiteMap.get(item.test_id).add(item.suite);
}
for (const [scenarioId, suites] of scenarioSuiteMap) if (suites.size > 1) duplicateRows.push({
  feature: featureByScenario.get(scenarioId.toLowerCase()) || '',
  overlapping_suites: [...suites].join('; '), tests_by_suite: scenarioId,
  note: 'Exact canonical scenario ID appears in more than one suite; inspect the crosswalk for duplicate certification risk.'
});

const crosswalkRows = crosswalk.map(t => ({
  suite: t.suite, test_id: t.test_id, title: t.title, file: t.file,
  status: t.status, feature_matches: t.features.join('; '), mapping_basis: t.mapping,
  screenshot_attachments: t.screenshots.map(a => a.path).join('; ')
}));
writeCsv(path.join(reportDir, 'FEATURE-COVERAGE.csv'), Object.keys(featureRows[0] || {}), featureRows);
writeCsv(path.join(reportDir, 'TEST-CROSSWALK.csv'), ['suite','test_id','title','file','status','feature_matches','mapping_basis','screenshot_attachments'], crosswalkRows);
writeCsv(path.join(reportDir, 'SUITE-RECONCILIATION.csv'), Object.keys(suiteRows[0] || {}), suiteRows);
writeCsv(path.join(reportDir, 'DUPLICATE-COVERAGE.csv'), ['feature','overlapping_suites','tests_by_suite','note'], duplicateRows);

fs.mkdirSync(path.join(reportDir, 'raw'), { recursive: true });
for (const [source, name] of [[unitFile,'unit.json'],[componentFile,'component.json'],[e2eFile,'hosted-playwright.json'],[writeFile,'hosted-write-journeys.json'],[testReportFile,'browserless-summary.md']]) {
  if (fs.existsSync(source)) fs.copyFileSync(source, path.join(reportDir, 'raw', name));
}

// Copy one successful hosted Playwright screenshot per feature for the report; full raw evidence remains in the workflow artifact.
const copiedShots = new Map();
for (const item of crosswalk.filter(t => t.suite === 'Hosted Playwright (mocked backend)' && t.status === 'PASS')) {
  for (const feature of item.features) {
    if (copiedShots.has(feature)) continue;
    const attachment = item.screenshots.find(a => /screenshot/i.test(a.name)) || item.screenshots[0];
    if (!attachment?.path) continue;
    const candidates = [attachment.path, path.resolve(process.cwd(), attachment.path), path.resolve(e2eOutputDir, attachment.path)];
    const source = candidates.find(p => fs.existsSync(p));
    if (!source) continue;
    const destDir = path.join(reportDir, 'screenshots');
    fs.mkdirSync(destDir, { recursive: true });
    const dest = path.join(destDir, 'feature-' + norm(feature) + '-hosted-playwright.png');
    fs.copyFileSync(source, dest);
    copiedShots.set(feature, path.relative(reportDir, dest).replace(/\\/g, '/'));
  }
}

const suiteSummary = name => {
  const s = suiteStats.get(name);
  return s ? { total: s.total, passed: s.pass, failed: s.fail, skipped: s.skipped, feature_mapped_tests: s.mapped, feature_unmapped_tests: s.unmapped, exact_canonical_scenario_ids: [...s.scenarioIds] } : null;
};
const summary = {
  generated_at: new Date().toISOString(),
  run_id: process.env.QA_RUN_ID || '',
  request_id: process.env.QA_REQUEST_ID || '',
  features: totals.features,
  features_with_any_evidence: totals.featuresWithAnyEvidence,
  features_with_hosted_ui_evidence: totals.featuresWithHostedUi,
  features_with_dev_rls_evidence: totals.featuresWithDevRls,
  features_without_evidence: totals.featuresWithoutEvidence,
  hosted_playwright: suiteSummary('Hosted Playwright (mocked backend)'),
  browserless_unit: suiteSummary('Browserless Unit and in-memory DB'),
  browserless_component: suiteSummary('Browserless Component render'),
  hosted_write: suiteSummary('Hosted DEV write journeys'),
  feature_screenshot_count: copiedShots.size,
  mapping_rule: 'Exact canonical scenario IDs are kept separate. Other tests map to features only through explicit file/title aliases.'
};
fs.writeFileSync(path.join(reportDir, 'FEATURE-COVERAGE.json'), JSON.stringify(summary, null, 2) + '\n');

const md = [
  '# Feature coverage across the 55 canonical features',
  '',
  '- Features with any mapped execution evidence: ' + totals.featuresWithAnyEvidence + '/' + totals.features,
  '- Features with hosted UI evidence: ' + totals.featuresWithHostedUi + '/' + totals.features,
  '- Features with direct hosted DEV/RLS evidence: ' + totals.featuresWithDevRls + '/' + totals.features,
  '- Features with no mapped execution evidence: ' + totals.featuresWithoutEvidence.length,
  '',
  '## Features without mapped execution evidence',
  '',
  ...(totals.featuresWithoutEvidence.length ? totals.featuresWithoutEvidence.map(f => '- ' + f) : ['- None']),
  '',
  '## Interpretation',
  '',
  'Feature-level matches for legacy Playwright and browserless suites are based on explicit file/title aliases. They indicate related test activity, not proof that every canonical scenario in the feature passed.',
  'Only an exact canonical scenario ID with verified scenario-level evidence can change that scenario to PASS. Unit/component tests and mocked-backend browser tests are not counted as hosted DEV/RLS journeys.',
  'Overlapping suites are listed as coverage overlap in DUPLICATE-COVERAGE.csv; they are not automatically treated as duplicate tests.',
  ''
].join('\n');
fs.writeFileSync(path.join(reportDir, 'FEATURE-COVERAGE.md'), md);

const htmlPath = path.join(reportDir, 'index.html');
if (fs.existsSync(htmlPath)) {
  const html = readText(htmlPath);
  const tableRows = featureRows.map(r => {
    const shot = copiedShots.get(r.feature);
    return '<tr><td>' + escapeHtml(r.feature) + '</td><td>' + r.canonical_scenarios + '</td><td>' + r.canonical_pass + '/' + r.canonical_fail + '/' + r.canonical_blocked + '/' + r.canonical_not_run +
      '</td><td>' + r.hosted_playwright_pass + '/' + r.hosted_playwright_tests + '</td><td>' + r.browserless_unit_pass + '/' + r.browserless_unit_tests +
      '</td><td>' + r.browserless_component_pass + '/' + r.browserless_component_tests + '</td><td>' + escapeHtml(r.evidence_level) +
      '</td><td>' + (shot ? '<a href="' + escapeHtml(shot) + '">Screenshot</a>' : '—') + '</td></tr>';
  }).join('');
  const section = '<section class="panel"><h2>Feature coverage across all ' + totals.features + ' canonical features</h2>' +
    '<p class="muted">' + totals.featuresWithAnyEvidence + '/' + totals.features + ' features have mapped test evidence; ' +
    totals.featuresWithHostedUi + ' have hosted UI evidence; ' + totals.featuresWithDevRls + ' have direct hosted DEV/RLS evidence. ' +
    totals.featuresWithoutEvidence.length + ' have no mapped evidence. Feature aliases do not certify canonical scenarios.</p>' +
    '<p><a href="FEATURE-COVERAGE.csv">Feature coverage CSV</a> · <a href="TEST-CROSSWALK.csv">Test crosswalk</a> · ' +
    '<a href="SUITE-RECONCILIATION.csv">Suite reconciliation</a> · <a href="DUPLICATE-COVERAGE.csv">Overlap audit</a> · ' +
    '<a href="FEATURE-COVERAGE.md">Interpretation and gaps</a></p>' +
    '<div class="table-wrap"><table><thead><tr><th>Feature</th><th>Scenarios</th><th>Canonical P/F/B/NR</th><th>Hosted E2E pass/total</th><th>Unit pass/total</th><th>Component pass/total</th><th>Evidence level</th><th>Sample</th></tr></thead><tbody>' +
    tableRows + '</tbody></table></div></section>';
  if (!html.includes('Feature coverage across all')) {
    fs.writeFileSync(htmlPath, html.replace('</body>', section + '</body>'));
  }
}

console.log('Feature coverage generated: ' + totals.featuresWithAnyEvidence + '/' + totals.features + ' features have mapped evidence; ' + crosswalk.length + ' tests reconciled.');
