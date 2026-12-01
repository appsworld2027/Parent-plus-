// Coach Plus product baseline check. Reads docs/product/coach-plus/BASELINE.json and fails when the
// approved prototype, the documents agents rely on, or the trace totals drift from it.
// Usage: node scripts/check-coach-baseline.mjs [repoRoot]
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = process.argv[2] || '.';
const manifestPath = 'docs/product/coach-plus/BASELINE.json';
const problems = [];
const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null);

const raw = read(manifestPath);
if (raw === null) problems.push(`${manifestPath} is missing`);
else {
  const m = JSON.parse(raw);
  const proto = read(m.prototype.path);
  if (proto === null) problems.push(`approved prototype ${m.prototype.path} is missing`);
  else {
    const sha = createHash('sha256').update(proto.replace(/\r\n/g, '\n')).digest('hex');
    if (sha !== m.prototype.sha256) problems.push(`prototype changed: sha256 is ${sha}. Run the impact assessment in ${manifestPath} "onChange", then update the manifest`);
  }
  // The top tier must be the approved prototype together with explicit founder decisions.
  const top = String(m.precedence?.[0] ?? '');
  if (!/approved Coach Plus prototype/i.test(top) || !/explicit founder decisions/i.test(top))
    problems.push('authority order: the first tier must be the approved Coach Plus prototype and explicit founder decisions');
  if (!m.authorityStatement || !(m.authorityDocs?.length)) problems.push('authority order: manifest has no authorityStatement or authorityDocs');
  else for (const p of m.authorityDocs) if (!(read(p) ?? '').includes(m.authorityStatement)) problems.push(`${p} does not state the authority order`);
  for (const p of [...m.readInOrder, ...m.evidence]) if (read(p) === null) problems.push(`listed document ${p} is missing`);
  for (const p of m.agentEntryPoints) if (!(read(p) ?? '').includes('BASELINE.json')) problems.push(`agent entry point ${p} does not point to BASELINE.json`);
  for (const h of m.historyForCoach) {
    const head = (read(h) ?? '').split('\n').slice(0, 12).join('\n');
    if (!/Coach Plus/.test(head) || !/histor|supersed|earlier/i.test(head)) problems.push(`${h} has no "history for Coach Plus" notice in its first 12 lines`);
  }
  const trace = read(m.trace) ?? '';
  const count = { built: 0, partly: 0, notBuilt: 0 };
  for (const line of trace.split('\n')) {
    if (!/^\| \d+\. /.test(line)) continue;
    const status = line.match(/\*\*(.*?)\*\*/)?.[1] ?? '';
    if (status === 'Built') count.built++; else if (status.startsWith('Partly')) count.partly++; else if (status.startsWith('Not built')) count.notBuilt++;
    else problems.push(`trace row has an unknown status "${status}"`);
  }
  const t = trace.match(/\*\*Totals \((\d+) steps\): Built (\d+), Partly built (\d+), Not built (\d+)\.\*\*/);
  if (!t) problems.push('trace has no totals line');
  else if (+t[1] !== count.built + count.partly + count.notBuilt || +t[2] !== count.built || +t[3] !== count.partly || +t[4] !== count.notBuilt)
    problems.push(`trace totals say ${t[2]}/${t[3]}/${t[4]}; its rows give ${count.built}/${count.partly}/${count.notBuilt}`);
}
for (const p of problems) console.log('PROBLEM ' + p);
console.log(`coach baseline problems: ${problems.length}`);
process.exit(problems.length ? 1 : 0);
