// P332: what the danger rules cost Postgres (PGlite) over every sentence of one course; the first time a pattern is made ready, the second is what each further text costs. node testing/v6/p332/speed.mjs [rules file]
import { PGlite } from '@electric-sql/pglite'; import { registerHooks } from 'node:module'; import { resolve as path } from 'node:path';
registerHooks({ resolve(n, c, next) { try { return next(n, c); } catch (e) { if (!n.startsWith('.')) throw e; for (const x of ['.ts', '/index.ts']) try { return next(n + x, c); } catch { /* next */ } throw e; } } });
const { DANGERS } = await import(path(process.argv[2] ?? 'src/curriculum/danger.ts')), { football } = await import(path('src/curriculum/packs/football.ts'));
const db = new PGlite(), texts = [], walk = v => { if (typeof v === 'string') texts.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(football);
await db.exec('create table t(x text)'); await db.query('insert into t select jsonb_array_elements_text($1::jsonb)', [JSON.stringify(texts)]); let a = 0, b = 0;
for (const d of DANGERS) { const p = d.match.source.replace(/\\b/g, '\\y'), go = async () => { const t = performance.now(); await db.query('select count(*) from t where x ~* $1', [p]); return performance.now() - t; }, f = await go(), g = await go(); a += f; b += g; console.log(`${f.toFixed(0)} ms, again ${g.toFixed(0)}, ${p.length} letters: ${d.label}`); }
console.log(`${texts.length} texts, ${DANGERS.length} rules: ${a.toFixed(0)} ms, again ${b.toFixed(0)} ms`); await db.close();
