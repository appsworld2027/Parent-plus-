#!/usr/bin/env node
// Re-derives testing/v4/REGISTER.csv and a run folder's results.csv from STRICT runs (owner: test-integrity lane).
// Method (P45 handover, SESSION_STATE 2d item 6): strict vitest JSON + the same with the component config + strict
// Playwright JSON -> per scenario and leg (browser, db, unit) count pass/red -> result:
//   no test ran -> not run; any red -> blocked if every red test carries [BLOCKED-BY Pn] (owners listed), else fail;
//   all green but a leg listed in register-required-legs.json has no test -> not run; otherwise pass.
// Usage:
//   node testing/v4/tools/derive-register.mjs --run [--run-dir testing/v4/runs/<date>-register] [--commit <sha>] [--date YYYY-MM-DD]
//   node testing/v4/tools/derive-register.mjs --vitest a.json --vitest b.json --playwright c.json [...same options]
// --run executes the three strict commands itself (red tests are expected; only a missing JSON report is an error).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const COMMAND = 'V4_STRICT=1 vitest run testing/v4 + V4_STRICT=1 vitest run -c vitest.component.config.mts testing/v4 + V4_STRICT=1 npx playwright test testing/v4/e2e (node testing/v4/tools/derive-register.mjs --run)';
const LEGS = ['browser', 'db', 'unit'];
/** RFC 4180 reader (same rules as scripts/check-v4-register.mjs, which runs its checks on import so is not imported). */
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
const TAG = /\[BLOCKED-BY ([^\]]+)\]/;

export function scenarioOf(title, file) {
  const t = /^S-\d{2}\b/.exec(title ?? ''); if (t) return t[0];
  const f = /(?:^|\/)(S-\d{2})[-_.]/.exec(file ?? ''); return f ? f[1] : null;
}
const legOf = (file) => (/(^|\/)testing\/v4\/db\//.test(file) ? 'db' : 'unit');

/** Builds Map<scenario, { browser, db, unit: {pass, red}, blockers:Set, untagged }> from vitest and Playwright JSON reports. */
export function collect(vitestReports, playwrightReport, fileOwners = new Map()) {
  const out = new Map();
  out.unmapped = { pass: 0, red: 0 };
  const rel = (f) => { const i = (f ?? '').indexOf('testing/v4/'); return i >= 0 ? f.slice(i) : f; };
  const idOf = (title, file) => { const id = scenarioOf(title, file); if (id) return id; const o = fileOwners.get(rel(file)); return o && o.length === 1 ? o[0] : null; };
  const add = (id, leg, ok, title) => {
    if (!id) { out.unmapped[ok ? 'pass' : 'red']++; return; }
    const s = out.get(id) ?? { browser: { pass: 0, red: 0 }, db: { pass: 0, red: 0 }, unit: { pass: 0, red: 0 }, blockers: new Set(), untagged: 0 };
    out.set(id, s);
    if (ok) { s[leg].pass++; return; }
    s[leg].red++;
    const m = TAG.exec(title);
    if (m) m[1].split(/[;,]\s*/).filter(Boolean).forEach((b) => s.blockers.add(b.trim())); else s.untagged++;
  };
  for (const r of vitestReports) for (const f of r.testResults ?? []) for (const a of f.assertionResults ?? []) {
    if (a.status !== 'passed' && a.status !== 'failed') continue; // skipped/todo are not runs (and the register check refuses them)
    add(idOf(a.title, f.name), legOf(f.name), a.status === 'passed', a.title);
  }
  const walk = (suite, file) => {
    const fileHere = suite.file ?? file;
    for (const sp of suite.specs ?? []) for (const t of sp.tests ?? []) {
      if (t.status === 'skipped') continue;
      add(idOf(sp.title, sp.file ?? fileHere), 'browser', t.status === 'expected', sp.title); // flaky counts as red
    }
    for (const c of suite.suites ?? []) walk(c, fileHere);
  };
  for (const s of playwrightReport?.suites ?? []) walk(s, s.file);
  return out;
}

const AUTO = /^(?:(?:browser|db|unit) (?:\d+ pass\/\d+ red|leg NOT RUN)|no V4 test ran)/;
const keepNotes = (old) => (old ?? '').split(/; | \| /).map((x) => x.trim()).filter((x) => x && !AUTO.test(x));

/** Returns { register: rows (scenario rows updated, others untouched), results: results.csv rows for scenario rows }. */
export function derive(rows, legs, { commit, date, runDir, command = COMMAND, requiredLegs = {} }) {
  const results = [];
  const register = rows.map((r) => {
    if (r.kind !== 'scenario') return r;
    const s = legs.get(r.id);
    const ran = s ? LEGS.filter((l) => s[l].pass + s[l].red > 0) : [];
    const need = requiredLegs[r.id] ?? {};
    const missing = [...new Set(['browser', ...Object.keys(need)])].filter((l) => !ran.includes(l));
    const parts = ran.map((l) => `${l} ${s[l].pass} pass/${s[l].red} red`);
    for (const l of missing) if (ran.length) parts.push(`${l} leg NOT RUN (${need[l] ?? 'none written'})`);
    const detail = parts.length ? parts.join('; ') : 'no V4 test ran';
    const red = ran.reduce((n, l) => n + s[l].red, 0);
    let result; let blockedBy = '';
    if (!ran.length) result = 'not run';
    else if (red) { blockedBy = [...s.blockers].sort().join('; '); result = s.untagged ? 'fail' : 'blocked'; }
    else result = Object.keys(need).some((l) => missing.includes(l)) ? 'not run' : 'pass';
    results.push({ id: r.id, result, command, detail, date, commit: String(commit).slice(0, 8) });
    return { ...r, result, last_run_date: date, evidence_path: runDir, blocked_by: blockedBy, notes: [detail, ...keepNotes(r.notes)].join('; ') };
  });
  return { register, results };
}

const cell = (v) => (/[",\n]/.test(v ?? '') ? `"${String(v).replace(/"/g, '""')}"` : (v ?? ''));
export const toCsv = (header, rows) => [header.join(','), ...rows.map((r) => header.map((h) => cell(r[h])).join(','))].join('\n') + '\n';

function main(argv) {
  const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const many = (k) => argv.flatMap((a, i) => (a === k ? [argv[i + 1]] : []));
  const root = resolve(opt('--root') ?? '.');
  const date = opt('--date') ?? new Date().toISOString().slice(0, 10);
  const commit = opt('--commit') ?? execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const runDir = opt('--run-dir') ?? `testing/v4/runs/${date}-register`;
  let vit = many('--vitest'); let pwf = opt('--playwright');
  if (argv.includes('--run')) {
    const tmp = mkdtempSync(join(tmpdir(), 'v4-register-'));
    const env = { ...process.env, V4_STRICT: '1' };
    vit = [join(tmp, 'vitest.json'), join(tmp, 'component.json')]; pwf = join(tmp, 'playwright.json');
    spawnSync('npx', ['vitest', 'run', 'testing/v4', '--reporter=json', `--outputFile=${vit[0]}`], { cwd: root, env, stdio: 'inherit' });
    spawnSync('npx', ['vitest', 'run', '-c', 'vitest.component.config.mts', 'testing/v4', '--reporter=json', `--outputFile=${vit[1]}`], { cwd: root, env, stdio: 'inherit' });
    spawnSync('npx', ['playwright', 'test', 'testing/v4/e2e', '--reporter=json', '--trace', 'off'], { cwd: root, env: { ...env, PLAYWRIGHT_JSON_OUTPUT_NAME: pwf }, stdio: ['ignore', 'ignore', 'inherit'] });
  }
  for (const f of [...vit, pwf]) if (!f || !existsSync(f)) { console.error(`missing report ${f ?? '(--playwright)'}; give --vitest x2 and --playwright, or --run`); process.exit(1); }
  const load = (f) => JSON.parse(readFileSync(f, 'utf8'));
  const regPath = join(root, 'testing/v4/REGISTER.csv');
  const [header, ...raw] = parseCsv(readFileSync(regPath, 'utf8'));
  const rows = raw.map((x) => Object.fromEntries(header.map((h, i) => [h, x[i] ?? ''])));
  const owners = new Map();
  for (const r of rows) for (const t of r.v4_test.split(';').map((x) => x.trim()).filter(Boolean)) owners.set(t, [...(owners.get(t) ?? []), r.id]);
  const legs = collect(vit.map(load), load(pwf), owners);
  const reqPath = join(root, 'testing/v4/tools/register-required-legs.json');
  const requiredLegs = existsSync(reqPath) ? JSON.parse(readFileSync(reqPath, 'utf8')).legs : {};
  const { register, results } = derive(rows, legs, { commit, date, runDir, requiredLegs });
  writeFileSync(regPath, toCsv(header, register));
  mkdirSync(join(root, runDir), { recursive: true });
  writeFileSync(join(root, runDir, 'results.csv'), toCsv(['id', 'result', 'command', 'detail', 'date', 'commit'], results));
  const count = (st) => results.filter((r) => r.result === st).length;
  console.log(`tests with no scenario (not counted in any row): ${legs.unmapped.pass} pass, ${legs.unmapped.red} red${legs.unmapped.red ? '  <- look at these' : ''}`);
  console.log(`V4 register derived at ${String(commit).slice(0, 8)}: pass ${count('pass')}, blocked ${count('blocked')}, fail ${count('fail')}, not run ${count('not run')} -> ${runDir}/results.csv`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
