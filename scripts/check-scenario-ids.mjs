#!/usr/bin/env node
// Test-ID governance (docs/quality/QA_MASTER.md section 4): a scenario, test, register or requirement ID is permanent.
// Fails (exit 1) when an ID that was in the committed baseline is no longer present in any current source and is not listed as retired.
// Usage: node scripts/check-scenario-ids.mjs            check against the baseline
//        node scripts/check-scenario-ids.mjs --write-baseline   (only when adding IDs; never to hide a loss)
//        node scripts/check-scenario-ids.mjs --summary          print counts and reconciliation numbers
//        node scripts/check-scenario-ids.mjs --reconcile        write testing/test-pack/ID_RECONCILIATION.csv (feature IDs missing from the pack, pack-only IDs, repeats)
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const BASELINE = 'docs/records/scenario-ids-baseline.txt';
const RETIRED = 'docs/records/scenario-ids-retired.txt';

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
  return rows;
}

function ids(file, column) {
  if (!existsSync(file)) return [];
  const rows = parseCsv(readFileSync(file, 'utf8'));
  if (!rows.length) return [];
  const col = rows[0].indexOf(column);
  if (col < 0) return [];
  return rows.slice(1).map(r => (r[col] || '').trim()).filter(Boolean);
}

// kind -> Set of IDs
export function collect() {
  const out = { feature: new Set(), pack: new Set(), matrix: new Set(), qa: new Set(), v4: new Set(), v4plus: new Set() };
  const featureRepeats = [];
  for (const d of readdirSync('docs/product', { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const f = join('docs/product', d.name, 'SCENARIOS.csv');
    const list = ids(f, 'test_id');
    const seen = new Set();
    for (const i of list) { if (seen.has(i)) featureRepeats.push(`${f}: ${i}`); seen.add(i); out.feature.add(i); }
  }
  for (const i of ids('testing/test-pack/scenarios.csv', 'test_id')) out.pack.add(i);
  for (const i of ids('testing/test-matrix.csv', 'test_id')) out.matrix.add(i);
  for (const i of ids('testing/qa-scenarios.csv', 'id')) out.qa.add(i);
  for (const i of ids('testing/v4/REGISTER.csv', 'id')) out.v4.add(i);
  for (const i of ids('docs/product/coach-v4plus/REQUIREMENTS-REGISTER.csv', 'id')) out.v4plus.add(i);
  return { out, featureRepeats };
}

const { out, featureRepeats } = collect();
const lines = [];
for (const [kind, set] of Object.entries(out)) for (const i of [...set].sort()) lines.push(`${kind}\t${i}`);

if (process.argv.includes('--write-baseline')) {
  writeFileSync(BASELINE, lines.join('\n') + '\n');
  console.log(`baseline written: ${lines.length} IDs`);
  process.exit(0);
}

if (process.argv.includes('--reconcile')) {
  const q = v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const where = new Map();
  for (const d of readdirSync('docs/product', { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const f = join('docs/product', d.name, 'SCENARIOS.csv');
    for (const i of ids(f, 'test_id')) if (!where.has(i)) where.set(i, f);
  }
  const rows = [['test_id', 'finding', 'source', 'action']];
  for (const i of [...out.feature].sort()) if (!out.pack.has(i)) rows.push([i, 'FEATURE_ID_NOT_IN_PACK', where.get(i), 'Add to testing/test-pack/scenarios.csv with status NOT RUN, or record why not applicable']);
  for (const i of [...out.pack].sort()) if (!out.feature.has(i)) rows.push([i, 'PACK_ID_NOT_IN_FEATURE_FILES', 'testing/test-pack/scenarios.csv', 'Pack-level or generated scenario; link it to a feature acceptance criterion when one exists']);
  for (const r of featureRepeats) { const [f, i] = r.split(': '); rows.push([i, 'REPEATED_IN_ONE_FEATURE_FILE', f, 'Give each row a unique ID (rename the later row; never reuse an ID)']); }
  writeFileSync('testing/test-pack/ID_RECONCILIATION.csv', rows.map(r => r.map(q).join(',')).join('\n') + '\n');
  console.log(`reconciliation written: ${rows.length - 1} findings`);
  process.exit(0);
}

if (process.argv.includes('--summary')) {
  for (const [k, s] of Object.entries(out)) console.log(`${k}: ${s.size} distinct IDs`);
  const f = out.feature, p = out.pack;
  console.log(`feature IDs not in pack: ${[...f].filter(i => !p.has(i)).length}`);
  console.log(`pack IDs not in feature files: ${[...p].filter(i => !f.has(i)).length}`);
  console.log(`IDs repeated inside one feature file: ${featureRepeats.length}`);
  process.exit(0);
}

const problems = [];
const retired = new Set(existsSync(RETIRED) ? readFileSync(RETIRED, 'utf8').split('\n').map(l => l.split('\t')[0].trim()).filter(l => l && !l.startsWith('#')) : []);
if (!existsSync(BASELINE)) problems.push(`MISSING ${BASELINE}`);
else {
  const current = new Set(lines);
  let base = 0;
  for (const l of readFileSync(BASELINE, 'utf8').split('\n').filter(Boolean)) {
    base++;
    const id = l.split('\t')[1];
    if (!current.has(l) && !retired.has(id)) problems.push(`LOST ID ${l.replace('\t', ' ')} (restore it, or add it to ${RETIRED} with a reason)`);
  }
  console.log(`${base} baseline IDs, ${lines.length} current IDs, ${retired.size} retired, ${problems.length} problems`);
}
for (const p of problems.slice(0, 50)) console.log(p);
process.exit(problems.length ? 1 : 0);
