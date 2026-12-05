#!/usr/bin/env node
// One-command honesty report for the independent V4 tests (owner: test-integrity lane, P45).
// Usage: node scripts/check-v4-register.mjs [--root <dir>]   (npm run check:v4-register)
// Prints counts per status and per phase; exits 1 if any rule below is broken.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const root = resolve(args.includes('--root') ? args[args.indexOf('--root') + 1] : '.');
const reg = join(root, 'testing/v4/REGISTER.csv');
const problems = [];
const bad = (m) => problems.push(m);

export function parseCsv(text) {
  const rows = []; let row = []; let f = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f.length || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x !== ''));
}
const table = (path) => { const [h, ...r] = parseCsv(readFileSync(path, 'utf8')); return r.map((x) => Object.fromEntries(h.map((k, i) => [k, (x[i] ?? '').trim()]))); };

if (!existsSync(reg)) { console.error('REGISTER.csv not found at ' + reg); process.exit(1); }
const rows = table(reg);
const STATUSES = ['pass', 'fail', 'blocked', 'not run', 'not applicable'];
const norm = (r) => { const v = r.toLowerCase(); return STATUSES.find((s) => v === s || v.startsWith(s + ' (')) ?? null; };

const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
const byPhase = {};
const ids = new Set();
for (const r of rows) {
  if (ids.has(r.id)) bad(`${r.id}: duplicate id`);
  ids.add(r.id);
  const st = norm(r.result);
  if (!st) { bad(`${r.id}: result "${r.result}" is not one of ${STATUSES.join(', ')} (optionally "pass (unit)")`); continue; }
  counts[st]++;
  (byPhase[r.phase || '?'] ??= Object.fromEntries(STATUSES.map((s) => [s, 0])))[st]++;
  if (r.spec_file && !existsSync(join(root, r.spec_file))) bad(`${r.id}: spec_file ${r.spec_file} does not exist`);
  for (const t of r.v4_test.split(';').map((x) => x.trim()).filter(Boolean)) if (!existsSync(join(root, t))) bad(`${r.id}: v4_test ${t} does not exist`);
  if (st === 'pass') {
    if (!r.evidence_path) { bad(`${r.id}: PASS without evidence_path (a run folder testing/v4/runs/<date>-<phase>/ with results.csv)`); continue; }
    if (!r.evidence_path.startsWith('testing/v4/runs/')) bad(`${r.id}: evidence_path must be under testing/v4/runs/`);
    const dir = join(root, r.evidence_path);
    const csv = join(dir, 'results.csv');
    if (!existsSync(dir) || !statSync(dir).isDirectory()) { bad(`${r.id}: evidence folder ${r.evidence_path} does not exist`); continue; }
    if (!existsSync(csv)) { bad(`${r.id}: ${r.evidence_path}/results.csv missing`); continue; }
    const hit = table(csv).find((x) => x.id === r.id);
    if (!hit) bad(`${r.id}: no row for this id in ${r.evidence_path}/results.csv`);
    else if (!/^pass/i.test(hit.result)) bad(`${r.id}: REGISTER says pass but ${r.evidence_path}/results.csv says "${hit.result}"`);
    else if (!hit.command) bad(`${r.id}: results.csv row has no command`);
  }
  if (st === 'blocked' && !r.blocked_by) bad(`${r.id}: blocked without blocked_by`);
  if (st === 'pass' && r.blocked_by) bad(`${r.id}: pass but still has blocked_by ${r.blocked_by}`);
}

// Every blocked() call must name an owner that the register knows, and a blocked() whose owner is not in the register is hidden red.
const owners = new Set(rows.flatMap((r) => r.blocked_by.split(/[\s;/]+/).filter(Boolean)));
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === 'node_modules' || n === 'runs' ? [] : walk(p)) : [p]; });
const v4 = join(root, 'testing/v4');
let blockedCalls = 0;
for (const f of existsSync(v4) ? walk(v4) : []) {
  if (!/\.test\.tsx?$|\.spec\.ts$/.test(f) || f.endsWith('helpers.ts') || f.endsWith('blocked.ts') || f.includes('/unit/register/')) continue;
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\b(?:blocked|blockedTest)\(\s*['"]([^'"]+)['"]/g)) {
    blockedCalls++;
    if (!owners.has(m[1])) bad(`${f.slice(root.length + 1)}: blocked('${m[1]}') but no REGISTER row lists ${m[1]} in blocked_by`);
  }
  if (/\bit\.fails\(|\.skip\(|\bxit\(|\bit\.todo\(|test\.fixme\(|test\.fail\(|\btest\.skip\(/.test(src)) bad(`${f.slice(root.length + 1)}: it.fails / skip / todo / fixme is not allowed (use blocked())`);
}

// Boilerplate specs (the generic placeholder lines) do not count as written.
const gatesFile = join(root, 'testing/v4/gates.json');
const specsRequired = existsSync(gatesFile) && JSON.parse(readFileSync(gatesFile, 'utf8')).specsRequired === true;
const boiler = rows.filter((r) => r.kind === 'scenario' && r.spec_file && existsSync(join(root, r.spec_file)) &&
  /apply to this scenario \(see negatives above\)|written by the lane that builds/.test(readFileSync(join(root, r.spec_file), 'utf8')));
const noTest = rows.filter((r) => r.kind === 'scenario' && !r.v4_test);
for (const r of boiler) (specsRequired ? bad : (m) => console.warn('WARN ' + m))(`${r.id}: spec is still boilerplate`);
if (specsRequired) for (const r of noTest) bad(`${r.id}: no V4 test (v4_test empty)`);
for (const r of noTest) if (norm(r.result) === 'pass') bad(`${r.id}: pass but no v4_test`);

const pad = (s, n) => String(s).padEnd(n);
console.log('V4 register: ' + rows.length + ' rows (' + rows.filter((r) => r.kind === 'scenario').length + ' scenarios)');
for (const s of STATUSES) console.log('  ' + pad(s, 15) + counts[s]);
console.log('By phase: ' + Object.entries(byPhase).sort().map(([p, c]) => `${p} pass ${c.pass}/${Object.values(c).reduce((a, b) => a + b, 0)}`).join(' · '));
console.log(`Scenarios without a V4 test: ${noTest.length} · boilerplate specs: ${boiler.length} · blocked() calls: ${blockedCalls}`);
if (problems.length) { console.error(`\n${problems.length} problem(s):`); for (const p of problems) console.error('  - ' + p); process.exit(1); }
console.log('OK: every PASS row has evidence; no hidden skips.');
