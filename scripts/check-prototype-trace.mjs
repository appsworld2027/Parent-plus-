// Advisory: keeps docs/product/coach-plus/PROTOTYPE_TRACE.md and the Coach Plus prototype in step.
// 1) the built HTML equals a fresh build of prototype/src; 2) every journey step view is listed in the trace.
import { readFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = 'docs/product/coach-plus';
const problems = [];
const tmp = mkdtempSync(join(tmpdir(), 'proto-'));
try {
  cpSync(`${dir}/prototype`, tmp, { recursive: true });
  execSync('bash build.sh', { cwd: tmp, stdio: 'pipe' });
  if (readFileSync(join(tmp, 'coach-plus-prototype.html'), 'utf8') !== readFileSync(`${dir}/prototype/coach-plus-prototype.html`, 'utf8')) problems.push('coach-plus-prototype.html is not a fresh build of prototype/src (run bash build.sh)');
} catch (e) { problems.push('could not rebuild prototype: ' + e.message.split('\n')[0]); } finally { rmSync(tmp, { recursive: true, force: true }); }
const j = readFileSync(`${dir}/prototype/src/n4.journey.js`, 'utf8');
const block = j.slice(j.indexOf('const J=['), j.indexOf('V.journeys'));
const views = [...block.matchAll(/\['([^']+)','([a-z0-9]+)',(?:'[^']*'|"[^"]*"),'[^']*'/g)].map((m) => m[2]);
const trace = readFileSync(`${dir}/PROTOTYPE_TRACE.md`, 'utf8');
for (const v of new Set(views)) if (!trace.includes('(`' + v + '`)')) problems.push(`journey step view "${v}" is missing from PROTOTYPE_TRACE.md`);
const rows = (trace.match(/^\| \d+\. /gm) || []).length;
if (rows !== views.length) problems.push(`trace has ${rows} step rows, prototype has ${views.length} steps`);
console.log(`prototype steps: ${views.length}, trace rows: ${rows}, problems: ${problems.length}`);
for (const p of problems) console.log('PROBLEM ' + p);
process.exit(process.argv.includes('--strict') && problems.length ? 1 : 0);
