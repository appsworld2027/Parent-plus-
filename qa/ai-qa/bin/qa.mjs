#!/usr/bin/env node
// AI-QA command line. Subcommands:
//   coverage [--write]   which PRD sub-features have no scenario trace in docs/product/*; --write drafts them into the existing per-feature format
//   gate   [--register testing/v4/REGISTER.csv] [--sha <commit>] [--json]   truthfulness check of recorded results
//   lint   [--dir testing/v4/scenarios]                                     scenario contract completeness
//   target --sha <commit> --deployments <file.json> [--backend <name> --expect-backend <name>]
//                                                                           which deployment QA may test (writes nothing)
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv, evaluateRegister } from '../lib/register.mjs';
import { lintScenario } from '../lib/scenario-lint.mjs';
import { resolveTarget } from '../lib/target.mjs';
import { parseFeatures, prdTitles, prdIdsIn, prdBullets, draftPrdScenarios, toCsv } from '../lib/coverage.mjs';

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
} else if (cmd === 'coverage') {
  // Reads the existing sources only (PRD.md, PRD_STATUS_MAP.md, docs/product/<slug>/*). Writes only with --write, and only the one trace slug.
  const SLUG = 'parent-prd-trace';
  const features = parseFeatures(readFileSync('docs/product/PRD_STATUS_MAP.md', 'utf8'));
  const prd = readFileSync('PRD.md', 'utf8');
  const titles = prdTitles(prd);
  const traced = new Set();
  for (const d of readdirSync('docs/product', { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== SLUG)) {
    for (const f of readdirSync(join('docs/product', d.name)).filter((x) => /\.(md|csv)$/.test(x))) {
      for (const id of prdIdsIn(readFileSync(join('docs/product', d.name, f), 'utf8'))) traced.add(id);
    }
  }
  const missing = features.filter((f) => !traced.has(f.id));
  console.log(`PRD sub-features: ${features.length}; traced to a feature folder: ${features.length - missing.length}; untraced: ${missing.length}`);
  console.log(`Untraced: ${missing.map((f) => f.id).join(' ') || 'none'}`);
  if (flag('write') && missing.length) {
    const { mkdirSync, writeFileSync } = await import('node:fs');
    const dir = join('docs/product', SLUG);
    mkdirSync(dir, { recursive: true });
    const bullets = prdBullets(prd, missing.map((f) => f.id));
    const { scen, data } = draftPrdScenarios({ slug: SLUG, features: missing, titles, bullets });
    writeFileSync(join(dir, 'SCENARIOS.csv'), toCsv(scen, ['test_id','feature_hierarchy','test_type','preconditions','steps','input','expected_result','actual_result','evidence','status','issue_id','environment','commit_sha','date']));
    writeFileSync(join(dir, 'TEST_DATA.csv'), toCsv(data, ['data_id','feature','category','field','input_value','how_to_build_value','expected_handling','persona','setup']));
    const rows = missing.map((f) => `| ${f.id} | ${titles.get(f.id) || ''} | ${f.status} |`).join('\n');
    writeFileSync(join(dir, 'ACCEPTANCE.md'), `# parent-prd-trace: scenarios for PRD sub-features that had no scenario trace\n\nAI-drafted, **not separately approved**. Oracle: the requirement bullets in PRD.md for each feature (quoted in \`expected_result\`), plus the PRD section 9 quality bar for the cross-cutting rows. A row whose requirement is not stated in the PRD must be recorded ORACLE-MISSING, never guessed. Generated by \`npm run qa:ai:coverage -- --write\`; every row is NOT RUN until executed with evidence.\n\n| PRD id | Title | Status in PRD_STATUS_MAP |\n|---|---|---|\n${rows}\n`);
    console.log(`wrote ${scen.length} scenarios and ${data.length} data rows to ${dir}`);
  }
  process.exit(0);
} else {
  console.log('usage: qa.mjs gate|lint|target|coverage (see header of this file)');
  process.exit(2);
}
