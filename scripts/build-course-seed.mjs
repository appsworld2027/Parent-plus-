#!/usr/bin/env node
// Writes supabase/course-seed/<course>.sql: the load of every course (src/curriculum/packs) and coach type (src/library/data/coach-types) into the course library
// (supabase/candidates/202612233000_v6_course_library.sql). One small file per course, plain ASCII. The same content always gives the same file, and running a file twice changes nothing.
// It also writes public/admin/course-seed.json, the same courses for the button "Load the newest courses" on the admin Courses page. Anyone can open that file, so a held course is only named in it.
// Run after changing a course: node scripts/build-course-seed.mjs. A course that fails its checks is not written and the script stops.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const OUT = 'supabase/course-seed';
export const PAGE = 'public/admin/course-seed.json';
export const COACH_TYPES = 'src/library/data/coach-types';
const COURSE_LISTS = ['sessionTemplates', 'activities', 'roadmaps', 'feedbackWords', 'parentQuestions', 'tips', 'growthIdeas'];
const COACH_LISTS = ['nextActions', 'tips', 'growthIdeas', 'emptyStates'];

const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => [k, sorted(v[k])])) : v;
const without = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
const itemsOf = (o, lists) => lists.flatMap(list => (o[list] ?? []).map(body => ({ list, body })));
// JavaScript and Postgres write a word edge differently; everything else in these patterns means the same in both.
export function pattern(re) {
  if (re.flags !== 'i' || /\(\?[=!<]|\\[BpPu]/.test(re.source)) throw new Error(`This safety rule cannot be checked in the database: ${re}`);
  return re.source.replace(/\\b/g, '\\y');
}
/** @param {any} pack @param {any} rules @param {any} words @param {readonly any[]} dangers @param {any} companions kit that never stands alone @param {number} rulesVersion */
export function courseRow(pack, rules = {}, words = {}, dangers = [], companions = {}, rulesVersion = 1) {
  const rows = (list, specialisation) => list.map((r, n) => ({ specialisation, n, pattern: pattern(r.match), label: r.label, minAge: r.minAge, needs: r.requires.map(x => words[x] ?? [x]), ...(r.unless ? { unless: pattern(r.unless) } : {}) })), of = (key, specialisation) => rows(rules[key] ?? [], specialisation);
  const all = dangers.filter(d => pack.physical || !d.movement);
  return { id: `course:${pack.code}`, label: pack.label, physical: pack.physical, version: pack.version, rulesVersion, body: without(pack, ['code', 'label', 'physical', 'version', ...COURSE_LISTS]), items: itemsOf(pack, COURSE_LISTS),
    rules: [...rows(all.filter(d => !d.stepsOnly), '*'), ...rows(all.filter(d => d.stepsOnly), '-'),
      ...Object.entries(companions).map(([item, beside], n) => ({ specialisation: '+', n, pattern: '', label: item, minAge: 0, needs: [item, ...beside].map(x => words[x] ?? [x]) })), ...(pack.physical ? [...of(`pack:${pack.code}`, ''), ...Object.keys(pack.specialisations).flatMap(s => of(s.toLowerCase(), s))] : [])] };
}
/** @param {any} entry @param {readonly any[]} dangers @param {number} rulesVersion */
export function coachRow(entry, dangers = [], rulesVersion = 1) {
  return { id: `coach:${entry.coachType}`, label: entry.label, physical: false, version: entry.version, rulesVersion, body: without(entry, ['coachType', 'label', 'version', ...COACH_LISTS]), items: itemsOf(entry, COACH_LISTS),
    rules: dangers.filter(d => !d.stepsOnly).map((r, n) => ({ specialisation: '*', n, pattern: pattern(r.match), label: r.label, minAge: r.minAge, needs: [], ...(r.unless ? { unless: pattern(r.unless) } : {}) })) };
}
export function sqlOf(row) {
  const json = JSON.stringify(sorted(row)).replace(/[\u007f-\uffff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`).replace(/\},\{"body":/g, '},\n{"body":');
  if (json.includes('$course$')) throw new Error('The content holds the marker of this file');
  return `-- ${row.id}: written by scripts/build-course-seed.mjs. Do not edit. Loads the draft only. An admin then reads it (library_course_review) and publishes it under their name.\nselect coach_private.library_course_load($course$${json}$course$::jsonb) as changed;\n`;
}
/** The course in a load file. */
export const seedRow = sql => JSON.parse(sql.split('$course$')[1]);
/** The file of the Courses page, one course a line. */
export function pageOf(rows) {
  const line = r => JSON.stringify(sorted(r)), held = rows.filter(r => r.body.held);
  return `{"held":${JSON.stringify(held.map(r => ({ id: r.id, label: r.label })))},\n"courses":[\n${rows.filter(r => !r.body.held).map(line).join(',\n')}\n]}\n`;
}
export const fileOf = row => `${row.id.replace(':', '-')}.sql`;

/** Every course and coach type, checked. */
export function seedRows({ packs, entries, courseErrors, coachTypeErrors, rules, words, dangers, companions, rulesVersion }) {
  const bad = [...packs.flatMap(p => courseErrors(p).map(e => `${p.code}: ${e}`)), ...entries.flatMap(e => coachTypeErrors(e).map(x => `${e?.coachType}: ${x}`))];
  if (bad.length) throw new Error(bad.join('\n'));
  return [...packs.map(p => courseRow(p, rules, words, dangers, companions, rulesVersion)), ...entries.map(e => coachRow(e, dangers, rulesVersion))];
}
/** Every load file: { name: text }. */
export function seedFiles(content) {
  const rows = seedRows(content);
  return Object.fromEntries(rows.map(r => [fileOf(r), sqlOf(r)]).sort(([a], [b]) => (a < b ? -1 : 1)));
}
export const readEntries = (dir = COACH_TYPES) => (existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(join(dir, f), 'utf8'))) : []);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // The app's files leave ".ts" out of their imports; Node wants it.
  process.removeAllListeners('warning');
  registerHooks({ resolve(name, context, next) { try { return next(name, context); } catch (e) { if (!name.startsWith('.')) throw e; for (const end of ['.ts', '/index.ts']) try { return next(name + end, context); } catch { /* try the next */ } throw e; } } });
  const at = p => new URL(`../src/curriculum/${p}.ts`, import.meta.url).href;
  const [{ PACK_LOADERS, ALL_PACK_CODES }, { HELD_LOADERS }, { courseErrors, coachTypeErrors }, { SAFETY_RULES, SATISFIES, COMPANION_KIT }, { DANGERS, RULES_VERSION }] = await Promise.all([import(at('registry')), import(at('packs/held')), import(at('check')), import(at('packs/safety')), import(at('danger'))]);
  const content = { packs: await Promise.all(ALL_PACK_CODES.map(c => (PACK_LOADERS[c] ?? HELD_LOADERS[c])())), entries: readEntries(), courseErrors, coachTypeErrors, rules: SAFETY_RULES, words: SATISFIES, dangers: DANGERS, companions: COMPANION_KIT, rulesVersion: RULES_VERSION }, files = seedFiles(content);
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (f.endsWith('.sql') && !files[f]) rmSync(join(OUT, f));
  for (const [f, text] of Object.entries(files)) writeFileSync(join(OUT, f), text);
  writeFileSync(PAGE, pageOf(seedRows(content)));
  console.log(`${Object.keys(files).length} files in ${OUT}, largest ${Math.max(...Object.values(files).map(t => t.length))} characters`);
}
