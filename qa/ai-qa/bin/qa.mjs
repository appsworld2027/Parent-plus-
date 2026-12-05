#!/usr/bin/env node
// AI-QA command line. Subcommands:
//   gate   [--register testing/v4/REGISTER.csv] [--sha <commit>] [--json]   truthfulness check of recorded results
//   lint   [--dir testing/v4/scenarios]                                     scenario contract completeness
//   target --sha <commit> --deployments <file.json> [--backend <name> --expect-backend <name>]
//                                                                           which deployment QA may test (writes nothing)
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv, evaluateRegister } from '../lib/register.mjs';
import { lintScenario } from '../lib/scenario-lint.mjs';
import { resolveTarget } from '../lib/target.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const arg = (n, d) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : d; };
const flag = (n) => rest.includes(`--${n}`);

function listEvidence(p) {
  if (!existsSync(p)) return [];
  if (statSync(p).isFile()) return [p];
  return readdirSync(p, { recursive: true }).map(String).filter((f) => statSync(join(p, f)).isFile());
}

if (cmd === 'gate') {
  const rows = parseCsv(readFileSync(arg('register', 'testing/v4/REGISTER.csv'), 'utf8'));
  const r = evaluateRegister(rows, { listEvidence });
  if (flag('json')) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`Register: ${r.total} rows`, r.counts);
    for (const f of r.findings) console.log(`  ${f.severity.toUpperCase()} ${f.id} ${f.code}: ${f.message}`);
    console.log(r.ok ? 'GATE OK: every recorded result has its evidence' : 'GATE FAIL: results without evidence must not be reported as passed');
  }
  process.exit(r.ok ? 0 : 1);
} else if (cmd === 'lint') {
  // Lints the spec each REGISTER row points at (those are the contracts testers run from).
  // Files in the folder that no row points at are reported as orphans, never deleted here.
  const reg = arg('register', 'testing/v4/REGISTER.csv');
  const dir = arg('dir', 'testing/v4/scenarios');
  const rows = parseCsv(readFileSync(reg, 'utf8'));
  const specs = new Set(rows.map((r) => r.spec_file).filter(Boolean));
  let bad = 0;
  for (const spec of specs) {
    if (!existsSync(spec)) { bad++; console.log(`  ${spec}: FILE MISSING`); continue; }
    const r = lintScenario(readFileSync(spec, 'utf8'));
    if (!r.ok) { bad++; console.log(`  ${spec}: missing ${r.missing.join(', ')}`); }
  }
  const orphans = readdirSync(dir).filter((x) => x.endsWith('.md') && !specs.has(join(dir, x)));
  if (orphans.length) console.log(`  info: ${orphans.length} file(s) not referenced by the register (kept, owner to reconcile): ${orphans.join(', ')}`);
  console.log(bad ? `LINT FAIL: ${bad} referenced scenario spec(s) incomplete` : `LINT OK: ${specs.size} referenced specs complete`);
  process.exit(bad ? 1 : 0);
} else if (cmd === 'target') {
  const deployments = JSON.parse(readFileSync(arg('deployments'), 'utf8'));
  const r = resolveTarget({ expectedSha: arg('sha'), deployments, expectedBackend: arg('expect-backend'), backend: arg('backend') });
  console.log(JSON.stringify(r, null, 2));
  process.exit(r.ok ? 0 : 1);
} else {
  console.log('usage: qa.mjs gate|lint|target (see header of this file)');
  process.exit(2);
}
