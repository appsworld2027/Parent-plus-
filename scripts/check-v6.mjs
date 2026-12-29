#!/usr/bin/env node
// Keeps the build tied to the authorised Coach Plus V6 prototype (docs/product/coach-v6/04-BUILD-PLAN.md section 2, locks 1 to 3).
// Usage: node scripts/check-v6.mjs [--root <dir>]   (npm run check:v6, part of npm run check). Exits 1 on any problem.
// 1. The prototype file is byte-for-byte the locked one. 2. Every screen, action, stage and persona in it has one row in TRACE.csv.
// 3. A row is Done only when its code, test and evidence paths exist. 4. The list of what is still compared with the version before agrees with both.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const root = resolve(args.includes('--root') ? args[args.indexOf('--root') + 1] : '.');
const dir = join(root, 'docs/product/coach-v6');
const problems = [];
const need = (file) => { const full = join(dir, file); if (!existsSync(full)) { console.error(`V6 check: ${file} is missing`); process.exit(1); } return readFileSync(full); };

const lock = JSON.parse(need('prototype/LOCK.json'));
const proto = need('prototype/coach-plus-v6.html');
const sha = createHash('sha256').update(proto).digest('hex');
if (sha !== lock.sha256) problems.push(`the prototype changed (found ${sha.slice(0, 12)}, locked ${String(lock.sha256).slice(0, 12)}): a change needs founder approval and a new LOCK.json`);

function parseCsv(text) {
  const rows = []; let row = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some(Boolean));
}
const [head, ...body] = parseCsv(need('TRACE.csv').toString('utf8'));
const COLUMNS = ['id', 'kind', 'item', 'wave', 'status', 'start_from', 'code_paths', 'test_paths', 'evidence', 'reference', 'note'];
if (head.join() !== COLUMNS.join()) problems.push(`TRACE.csv columns must be ${COLUMNS.join(',')}`);
const rows = body.map((r) => Object.fromEntries(head.map((k, i) => [k, (r[i] ?? '').trim()])));

const html = proto.toString('utf8');
/** An action is handled as `case 'x'`, or as `k==='x'` inside a function named ...Act (V6.6). Such a function goes on until a line that is not indented. */
const all = (text, re) => [...text.matchAll(re)].map((m) => m[1]);
const handlers = html.match(/^(?:async )?function \w*[aA]ct\(.*(?:\n[ \t].*)*/gm) ?? [];
const inPrototype = {
  screen: new Set(all(html, /\bSC\.(\w+)\s*=/g)),
  action: new Set([...all(html, /case '(\w+)'/g), ...handlers.flatMap((h) => all(h, /\bk==='(\w+)'/g))]),
};
// What the buttons send: a third way of handling it would otherwise go unseen.
for (const sent of new Set([...all(html, /data-a="(\w+)/g), ...all(html, /\bbtn\('[^']*','(\w+)[:']/g), ...all(html, /\bact\('(\w+)/g)])) if (!inPrototype.action.has(sent)) problems.push(`button "${sent}" is in the prototype, but the check does not find what handles it`);
for (const [kind, names] of Object.entries(inPrototype)) {
  const listed = rows.filter((r) => r.kind === kind).map((r) => r.item.split(':')[0]);
  for (const n of names) if (listed.filter((x) => x === n).length !== 1) problems.push(`${kind} "${n}" is in the prototype but has ${listed.filter((x) => x === n).length} rows in TRACE.csv`);
  for (const n of listed) if (!names.has(n)) problems.push(`${kind} "${n}" is in TRACE.csv but not in the prototype`);
}
for (const [kind, count] of Object.entries(lock.counts)) {
  const have = rows.filter((r) => r.kind === kind).length;
  if (have !== count) problems.push(`TRACE.csv has ${have} ${kind} rows, the lock says ${count}`);
}

const STATUSES = ['To do', 'In progress', 'Done', 'Blocked', 'Prototype only'];
const seen = new Set();
const paths = (v) => v.split(';').map((p) => p.trim()).filter(Boolean);
for (const r of rows) {
  if (seen.has(r.id)) problems.push(`${r.id}: used twice`); seen.add(r.id);
  if (!STATUSES.includes(r.status)) problems.push(`${r.id}: status "${r.status}" is not one of ${STATUSES.join(', ')}`);
  if (r.status === 'Blocked' && !r.note) problems.push(`${r.id}: Blocked needs a reason in note`);
  if (r.reference && !existsSync(join(dir, r.reference))) problems.push(`${r.id}: reference ${r.reference} is missing`);
  if (r.status !== 'Done') continue;
  for (const col of ['code_paths', 'test_paths', 'evidence']) {
    if (!paths(r[col]).length) problems.push(`${r.id}: Done without ${col}`);
    for (const p of paths(r[col]).filter((p) => col !== 'evidence' || !/^(row|test|FAIL|NOT RUN):/.test(p))) if (!existsSync(join(root, p))) problems.push(`${r.id}: ${col} ${p} does not exist`); // row:, test:, FAIL:, NOT RUN: are answers for a rule, read by check:qa (scripts/rules-proved.mjs)
  }
}
// The app moves to a new version screen by screen. What is not built yet stands on one list and is compared with the version before (testing/v6/notYet.ts); the list, TRACE.csv and the lock agree, and nothing of the old version stays when it is empty.
const LIST = 'testing/v6/not-yet-v66.json', list = existsSync(join(root, LIST)) ? JSON.parse(readFileSync(join(root, LIST), 'utf8')) : [], names = new Set();
for (const line of list) {
  const name = line.route ?? line.part, row = rows.find((r) => r.id === line.trace);
  if (names.has(name)) problems.push(`${LIST}: "${name}" stands on it twice`); names.add(name);
  if (lock.before && !(lock.before.listAtTheLock ?? []).includes(name)) problems.push(`${LIST}: "${name}" was not on it when the lock moved: the list only gets shorter`);
  if (!name || !line.not_yet) problems.push(`${LIST}: ${JSON.stringify(line)} needs a route or a part, and not_yet`);
  if (!line.changes?.length) problems.push(`${LIST}: "${name}" names no change of V6.6`);
  for (const id of line.changes ?? []) {
    const change = rows.find((r) => r.id === id);
    if (change?.kind !== 'change') problems.push(`${LIST}: ${id} is not a change in TRACE.csv`); else if (change.status === 'Done' && id !== line.trace) problems.push(`${LIST}: ${id} is Done, but "${name}" is still on the list`);
  }
  if (!row) problems.push(`${LIST}: ${line.trace} is not in TRACE.csv`);
  else if (line.route && !(row.kind === 'screen' && row.item.split(':')[0] === line.route)) problems.push(`${LIST}: ${line.trace} is not the row of the screen "${line.route}"`);
  else if (row.status === 'Done') problems.push(`${LIST}: ${line.trace} is Done, but "${name}" is still on the list`);
}
const before = lock.before ? join(dir, 'prototype', lock.before.file) : '', kept = before && existsSync(before);
if (list.length && !kept) problems.push(`${lock.before?.file ?? 'the version before'} is missing, and ${list.length} line${list.length > 1 ? 's' : ''} on the list need${list.length > 1 ? '' : 's'} it`);
if (kept && createHash('sha256').update(readFileSync(before)).digest('hex') !== lock.before.sha256) problems.push(`${lock.before.file} changed: until the last screen is built it stays as it was locked`);
if (!list.length && lock.before) problems.push(`the list is empty: take ${lock.before.file} and "before" in LOCK.json away`);

const tally = STATUSES.map((s) => `${s} ${rows.filter((r) => r.status === s).length}`).join(' · ');
console.log(`V6 ${lock.version}: ${rows.length} rows · ${tally} · ${list.length ? `${list.length} still compared with ${lock.before?.version} · ` : ''}${problems.length} problems`);
for (const p of problems) console.error(`- ${p}`);
process.exitCode = problems.length ? 1 : 0; // not process.exit: it cuts a long list off while it is still being written
