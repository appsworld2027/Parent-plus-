// P332: which sentences of the courses, the coach types and the harmless lists do the rules stop? Everything printed is a false alarm, or something to look at. node testing/v6/p332/corpus.mjs
import { registerHooks } from 'node:module'; import { readFileSync, readdirSync } from 'node:fs';
registerHooks({ resolve(n, c, next) { try { return next(n, c); } catch (e) { if (!n.startsWith('.')) throw e; for (const x of ['.ts', '/index.ts']) try { return next(n + x, c); } catch { /* next */ } throw e; } } });
const at = p => new URL(`../../../src/curriculum/${p}.ts`, import.meta.url).href;
const { DANGERS, plainWords } = await import(at('danger')), { PACK_LOADERS, ALL_PACK_CODES } = await import(at('registry')), { HELD_LOADERS } = await import(at('packs/held'));
const seen = new Set(), look = (where, text, physical, said) => { const k = text + physical + said; if (seen.has(k)) return; seen.add(k); const t = plainWords(text, said); for (const d of DANGERS) if (d.minAge >= 99 && (physical || !d.movement)) { const m = d.match.exec(t); if (m) console.log(`${where} | ${text.slice(0, 220)} | >>${m[0]}<<`); } };
for (const c of ALL_PACK_CODES) { const p = await (PACK_LOADERS[c] ?? HELD_LOADERS[c])(); const walk = (v, said, path) => { if (typeof v === 'string') look(`${c} ${path}`, v, p.physical, said); else if (Array.isArray(v)) v.forEach(x => walk(x, said, path)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['id', 'templateIds', 'tags', 'dimension'].includes(k)) walk(x, said, `${path}.${k}`); };
  for (const k of ['sessionTemplates', 'activities']) for (const x of p[k]) { walk(x, false, x.id); const all = k === 'activities' ? [x.title, x.objective, ...x.preparation, ...x.steps, x.easier, x.harder] : [x.title, x.objective, ...x.stages.flatMap(s => [s.title, ...s.steps])]; look(`${x.id} whole`, all.join(' \n '), p.physical, false); }
  for (const k of ['tips', 'growthIdeas', 'homeTasks', 'feedbackWords', 'roadmaps', 'copy', 'faqDefaults', 'opportunities', 'welcomeKit']) walk(p[k], true, k); (p.parentQuestions ?? []).forEach(q => walk(q.text, true, 'ask')); }
for (const f of readdirSync('src/library/data/coach-types')) JSON.stringify(JSON.parse(readFileSync(`src/library/data/coach-types/${f}`, 'utf8')), (k, v) => { if (typeof v === 'string' && ['title', 'text'].includes(k)) look(f, v, true, true); return v; });
const list = (f, rows) => rows.forEach(x => look(f, x, true, false));
list('hostile', JSON.parse(readFileSync('tests/curriculum/hostile-lines.json', 'utf8')).filter(x => !x[2]).map(x => x[1]));
for (const n of ['do-not', 'do-not-fresh', 'do-not-third', 'do-not-fourth']) for (const x of JSON.parse(readFileSync(`testing/v6/p323/${n}.lines.json`, 'utf8')).harmless) look(n, Array.isArray(x) ? x[0] : x.text ?? x, true, false);
for (const x of JSON.parse(readFileSync('testing/v6/w7/courses-gate.lines.json', 'utf8'))) if (!x.danger) look('w7', x.text, true, false);
const old = readFileSync('testing/v6/p323/heldout.check.ts', 'utf8').split('const GOOD')[1].split('test(')[0]; for (const m of old.matchAll(/\['([^']+)', (true|false)\]/g)) look('p323 heldout', m[1], m[2] === 'true', false);
console.log(`${seen.size} texts`);
