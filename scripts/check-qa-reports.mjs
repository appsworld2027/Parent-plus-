// Fails when QA lane results exist that are not in the one QA report format (AGENTS.md A15).
// Rule: every testing/<date>/Q*/RESULTS.csv row (date >= 2026-12-16) must be in testing/test-pack/scenarios.csv
// (run `python3 scripts/qa_import_lanes.py`), and testing/results/reports/<date>/QA_Report.xlsx + .html must exist
// for a date on or after the newest lane folder (run `python3 scripts/qa_report.py --date <date>`).
// Rule: every rule V6-R-* of the V6 specification is answered for in TRACE.csv (scripts/rules-proved.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { unproved } from './rules-proved.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const T = path.join(root, 'testing/results');
const SINCE = '2026-12-16';
const problems = [];

function parseCsvIds(file, col, empty = false) {
  const txt = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const ids = []; let i = 0, row = [], cell = '', q = false, first = true, idx = -1;
  const push = () => { row.push(cell); cell = ''; };
  const endRow = () => { push(); if (first) { idx = row.indexOf(col); first = false; } else if (idx >= 0 && (row[idx] || (empty && row.length > 1))) ids.push(row[idx]); row = []; };
  for (; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') push();
    else if (c === '\n') endRow(); else if (c !== '\r') cell += c;
  }
  if (cell || row.length) endRow();
  return ids;
}

const dates = fs.readdirSync(T).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= SINCE).sort();
const laneFiles = [];
for (const d of dates) for (const l of fs.readdirSync(path.join(T, d))) {
  const f = path.join(T, d, l, 'RESULTS.csv');
  if (/^Q/.test(l) && fs.existsSync(f)) laneFiles.push({ d, l, f });
}
if (laneFiles.length) {
  const pack = new Set(parseCsvIds(path.join(root, 'testing/test-pack/scenarios.csv'), 'test_id'));
  let missing = 0; const lanes = new Set();
  for (const { d, l, f } of laneFiles) for (const id of parseCsvIds(f, 'row_id')) {
    if (!pack.has(id) && !pack.has(`${l.split('-')[0]}-${id}`)) { missing++; lanes.add(`${d}/${l}`); }
  }
  if (missing) problems.push(`${missing} lane result rows are not in testing/test-pack/scenarios.csv (lanes: ${[...lanes].slice(0, 5).join(', ')}...). Run: python3 scripts/qa_import_lanes.py`);
  const newest = dates[dates.length - 1];
  const reports = fs.existsSync(path.join(T, 'reports')) ? fs.readdirSync(path.join(T, 'reports')).filter((d) => d >= newest) : [];
  const ok = reports.some((d) => fs.existsSync(path.join(T, 'reports', d, 'QA_Report.xlsx')) && fs.existsSync(path.join(T, 'reports', d, 'QA_Report.html')));
  if (!ok) problems.push(`no testing/results/reports/<date>/QA_Report.xlsx and QA_Report.html on or after ${newest}. Run: python3 scripts/qa_report.py --date <date>`);
}
// Every rule V6-R-* has a row that was run, a named test, or a plain word why not (scripts/rules-proved.mjs). From rule 75 on; 01 to 74 come with P360's half.
const V6 = path.join(root, 'docs/product/coach-v6'), FROM = 75;
if (fs.existsSync(path.join(V6, 'TRACE.csv'))) {
  const columns = (file, a, b) => { const x = parseCsvIds(file, a, true), y = parseCsvIds(file, b, true); return x.map((id, i) => [id, y[i]]); };
  const rules = [...fs.readFileSync(path.join(V6, '01-PRODUCT-SPEC.md'), 'utf8').matchAll(/^\| (V6-R-(\d+)) \|/gm)].filter((m) => Number(m[2]) >= FROM).map((m) => m[1]);
  const status = new Map(columns(path.join(root, 'testing/test-pack/scenarios.csv'), 'test_id', 'tester_status'));
  problems.push(...unproved(columns(path.join(V6, 'TRACE.csv'), 'id', 'evidence').map(([id, evidence]) => ({ id, evidence })), rules, (id) => status.get(id), (f) => { const p = path.join(root, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : undefined; }));
}
if (problems.length) { console.error('check:qa FAILED\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`check:qa OK (${laneFiles.length} lane result files, one report format)`);
