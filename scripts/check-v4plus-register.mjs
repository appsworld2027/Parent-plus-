#!/usr/bin/env node
// Enforces the Coach Plus V4+ requirements register (owner: engineering lead, V4+ lane L9).
// Usage: node scripts/check-v4plus-register.mjs [--root <dir>]   (npm run check:v4plus-register, part of npm run check)
// Every requirement ID in the founder's master list must have exactly one register row with a module (1-32), wave (W0-W6),
// status (Done, Partial, To do, Later) and paths; Done rows must point at real src/ code and a real test; BUILD-PLAN must
// name every ID in the wave the register assigns it to. Prints counts by status and wave; exits 1 on any problem.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const root = resolve(args.includes('--root') ? args[args.indexOf('--root') + 1] : '.');
const MASTER = 'docs/product/coach-v4plus/sources/01-feature-master-list.md';
const REGISTER = 'docs/product/coach-v4plus/REQUIREMENTS-REGISTER.csv';
const PLAN = 'docs/engineering/coach-v4plus/BUILD-PLAN.md';
const SPECS = 'docs/product/coach-v4plus/03-MODULE-SPECS.md';
const CONTRACTS = 'docs/engineering/coach-v4plus/MODULE-CONTRACTS.md';

export const COLUMNS = ['id', 'title', 'area', 'module_no', 'module_name', 'phase', 'wave', 'task', 'status', 'code_paths', 'test_paths', 'acceptance_ref', 'perf_or_scale_note'];
const OPTIONAL = new Set(['perf_or_scale_note']);
export const AREAS = ['identity', 'teaching', 'insights', 'possibilities', 'connections', 'everyday', 'platform'];
export const WAVES = ['W0', 'W1', 'W2', 'W3', 'W4', 'W5', 'W6'];
export const STATUSES = ['Done', 'Partial', 'To do', 'Later'];
const ID_RE = /\b\d{1,2}\.\d{2}\b/g;

const problems = [];
const bad = (m) => problems.push(m);

function parseCsv(text) {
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
const read = (p) => { const full = join(root, p); if (!existsSync(full)) { console.error(`${p} not found under ${root}`); process.exit(1); } return readFileSync(full, 'utf8'); };

// 1. Master list: "| 1.01 | Coach identity profile | ... |"
const master = new Map();
for (const line of read(MASTER).split('\n')) {
  const m = line.match(/^\|\s*(\d{1,2}\.\d{2})\s*\|\s*([^|]*?)\s*\|/);
  if (m) master.set(m[1], m[2].replace(/\*\*/g, '').trim());
}

// 2. Register rows.
const [header = [], ...body] = parseCsv(read(REGISTER));
const head = header.map((h) => h.trim());
const missingCols = COLUMNS.filter((c) => !head.includes(c));
for (const c of missingCols) bad(`header: column ${c} missing (expected ${COLUMNS.join(',')})`);
const rows = body.map((r) => Object.fromEntries(head.map((k, i) => [k, (r[i] ?? '').trim()])));

// 3. BUILD-PLAN: "### W<n> ..." sections, each with one or more "IDs:" lines.
const planIds = new Map(); // wave -> Set of IDs named in its IDs: lines
let wave = null;
for (const line of read(PLAN).split('\n')) {
  const h = line.match(/^###\s+(W\d)\b/);
  if (h) { wave = h[1]; if (!planIds.has(wave)) planIds.set(wave, new Set()); continue; }
  if (/^#{1,2}\s/.test(line)) { wave = null; continue; }
  if (wave && /^IDs:/.test(line.trim())) for (const id of line.match(ID_RE) ?? []) planIds.get(wave).add(id);
}

// 4. MODULE-CONTRACTS field 7 ("7. **Requirements · wave**: 1.01, 1.05–1.07 · W0 ..."): which modules list each ID.
// An ID may be listed by several modules (owner and contributors); the register's module_no is the owner and must be one of them.
const listedBy = new Map(); // id -> Set of module numbers
const contractsPath = join(root, CONTRACTS);
const haveContracts = existsSync(contractsPath);
if (haveContracts) {
  let mod = null;
  for (const line of readFileSync(contractsPath, 'utf8').split('\n')) {
    const h = line.match(/^####\s+(\d+)\.\s/);
    if (h) { mod = +h[1]; continue; }
    if (mod === null || !/^7\.\s+\*\*Requirements/.test(line)) continue;
    const field = line.replace(/^7\.\s+\*\*[^*]*\*\*:?/, '').split(' · ')[0];
    for (const [, a, b] of field.matchAll(/(\d{1,2}\.\d{2})(?:\s*[–-]\s*(\d{1,2}\.\d{2}))?/g)) {
      const [major, from] = a.split('.');
      const to = b && b.split('.')[0] === major ? +b.split('.')[1] : +from;
      for (let k = +from; k <= to; k++) { const id = `${major}.${String(k).padStart(2, '0')}`; if (!listedBy.has(id)) listedBy.set(id, new Set()); listedBy.get(id).add(mod); }
    }
  }
}

const seen = new Map();
const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
const byWave = {};
for (const r of rows) {
  const id = r.id || '(no id)';
  if (seen.has(id)) bad(`${id}: duplicate row`);
  seen.set(id, r);
  if (!master.has(id)) bad(`${id}: not in the master list (${MASTER})`);
  if (!missingCols.length) for (const c of COLUMNS) if (!OPTIONAL.has(c) && c !== 'id' && !r[c]) bad(`${id}: ${c} is empty`);
  if (r.title && master.has(id) && r.title !== master.get(id)) bad(`${id}: title "${r.title}" differs from the master list "${master.get(id)}"`);
  if (r.area && !AREAS.includes(r.area)) bad(`${id}: area "${r.area}" invalid (one of ${AREAS.join(', ')})`);
  if (r.module_no && !(/^\d+$/.test(r.module_no) && +r.module_no >= 1 && +r.module_no <= 32)) bad(`${id}: module_no "${r.module_no}" is not 1–32`);
  if (r.wave && !WAVES.includes(r.wave)) bad(`${id}: wave "${r.wave}" invalid (one of ${WAVES.join(', ')})`);
  if (r.status && !STATUSES.includes(r.status)) bad(`${id}: status "${r.status}" invalid (one of ${STATUSES.join(', ')})`);
  if (r.acceptance_ref && r.acceptance_ref !== `${SPECS}#${id}`) bad(`${id}: acceptance_ref must be ${SPECS}#${id}`);
  const paths = (v) => (v ?? '').split(';').map((x) => x.trim()).filter(Boolean);
  const code = paths(r.code_paths); const tests = paths(r.test_paths);
  for (const p of [...code, ...tests]) if (!p.startsWith('new:') && !existsSync(join(root, p))) bad(`${id}: path ${p} does not exist (mark planned paths "new:")`);
  if (r.status === 'Done') {
    if ([...code, ...tests].some((p) => p.startsWith('new:'))) bad(`${id}: Done but lists a planned path (new:); Done needs existing code and tests only`);
    if (!code.some((p) => p.startsWith('src/'))) bad(`${id}: Done needs a code path under src/`);
    if (!tests.some((p) => p.startsWith('tests/') || p.startsWith('testing/'))) bad(`${id}: Done needs a test path under tests/ or testing/`);
  }
  if (r.status === 'Done' && tests.length && tests.every((p) => !p.startsWith('new:') && existsSync(join(root, p)))) {
    const idRe = new RegExp(`(^|[^0-9.])${id.replace('.', '\\.')}(?![0-9])`);
    if (!tests.some((p) => idRe.test(readFileSync(join(root, p), 'utf8')))) bad(`${id}: Done but no named test file mentions ${id} (name the ID in the test that proves it)`);
  }
  if (haveContracts && /^\d+$/.test(r.module_no)) {
    const owners = listedBy.get(id);
    if (!owners?.has(+r.module_no)) bad(`${id}: module ${r.module_no} does not list it in MODULE-CONTRACTS field 7 (listed under ${owners ? [...owners].sort((a, b) => a - b).join(', ') : 'none'})`);
  }
  if (STATUSES.includes(r.status)) counts[r.status]++;
  if (WAVES.includes(r.wave)) { byWave[r.wave] ??= Object.fromEntries(STATUSES.map((s) => [s, 0])); if (STATUSES.includes(r.status)) byWave[r.wave][r.status]++; }
  if (WAVES.includes(r.wave) && !(planIds.get(r.wave)?.has(id))) bad(`${id}: BUILD-PLAN wave ${r.wave} does not name it (add it to that wave's "IDs:" line in ${PLAN})`);
}
for (const id of master.keys()) if (!seen.has(id)) bad(`${id}: missing from the register`);
for (const [w, ids] of planIds) for (const id of ids) {
  const r = seen.get(id);
  if (r && r.wave && r.wave !== w) bad(`${id}: BUILD-PLAN wave ${w} names it but the register says ${r.wave}`);
}

console.log(`V4+ requirements register: ${rows.length} rows (master list ${master.size} IDs)`);
for (const s of STATUSES) console.log('  ' + s.padEnd(8) + counts[s]);
console.log('By wave: ' + Object.keys(byWave).sort().map((w) => `${w} ${Object.values(byWave[w]).reduce((a, b) => a + b, 0)} (${STATUSES.filter((s) => byWave[w][s]).map((s) => `${s} ${byWave[w][s]}`).join(', ')})`).join(' · '));
if (problems.length) { console.error(`\n${problems.length} problem(s):`); for (const p of problems) console.error('  - ' + p); process.exit(1); }
console.log('OK: every master-list ID has one valid row; Done rows have real code and tests; BUILD-PLAN names every ID in its wave.');
