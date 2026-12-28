// QA-DEF-15108: the last day of a child is put back while two phones save words about them, on a real PostgreSQL (testing/v6/p342/pg.sh). Fictional data only.
//   node testing/v6/p342/race-1070.mts <port> <folder with node_modules/pg>
import { createRequire } from 'node:module';
import { academy, art, coach, id, kabir, owner, s2, s9, worldSql } from '../../../tests/v66-database.ts';
const [port, dir] = process.argv.slice(2), { Pool } = createRequire(`${dir}/x.js`)('pg');
const pool = new Pool({ host: '/tmp', port: Number(port), user: 'postgres', database: 'postgres', max: 40, statement_timeout: 20000 }), root = async (q: string) => (await pool.query(q)).rows;
async function as(who: string, q: string, p: unknown[]): Promise<any> { const c = await pool.connect(); try { await c.query('begin'); await c.query(`set local role authenticated; select set_config('request.jwt.claim.sub', '${who}', true)`); const r = await c.query(q, p); await c.query('commit'); return Object.values(r.rows[0])[0]; } catch (e) { await c.query('rollback'); const x = e as { code: string; hint?: string }; return `${x.code}:${x.hint ?? ''}`; } finally { c.release(); } }
const review = (r: string, line: string, s = s2) => as(coach, 'select public.save_class_review($1,$2,$3,$4,0)', [{ id: r, session: s, mode: 'voice' }, JSON.stringify([{ id: line, section: 'student', student: kabir, body: 'Ran', source: 'said' }]), '[]', '[]']);
const moment = (c: string, line: string, s = s2) => as(coach, 'select public.save_capture($1,$2,$3,$4)', [{ id: c, academy, session: s, mode: 'text', purpose: 'student', students: [kabir], title: 'M' }, JSON.stringify([{ id: line, section: 'student', student: kabir, body: 'Jumped', source: 'moment' }]), '[]', '[]']);
const leave = (days: number) => as(owner, 'select public.end_enrolment($1,$2,current_date-$3::int)', [kabir, art, days]), back = () => as(owner, 'select public.add_batch_students($1,$2,$3)', [academy, art, [kabir]]);
let bad = 0; const check = (what: string, ok: boolean, more: unknown = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}  ${JSON.stringify(more)}`); };
if (!(await root(`select 1 from public.academies where id='${academy}'`)).length) await root(worldSql());
const clean = () => root(`truncate public.class_reviews, public.captures, public.class_notes, coach_private.kept_requests cascade; delete from public.enrolment_pauses; set session_replication_role = replica; update public.enrolments set ends_on = null where student_id = '${kabir}'; set session_replication_role = origin`);
let told: Record<string, number> = {}, lost = 0, odd: unknown[] = [];
for (let i = 0; i < 40; i++) {
  await clean(); const r = await Promise.all([review(id(5001), id(5011)), review(id(5002), id(5012)), moment(id(5003), id(5013)), leave(5), review(id(5001), id(5011)), moment(id(5004), id(5014), s9), i % 2 ? back() : 0]);
  for (const x of r) if (typeof x === 'string') { told[x] = (told[x] ?? 0) + 1; if (x !== 'P0409:changed' && x !== '22023:') odd.push(x); }
  const n = await root(`select id from public.class_notes order by id`); if (n.length !== 3 || (await root(`select 1 from public.class_reviews`)).length !== 1) lost++;
}
check('40 times: two phones, a retry, two moments and a last day put back (or a return) at one moment: one review, one line of it, both moments, never "child"', lost === 0 && !odd.length, { lost, told, odd });
await clean(); check('put back first', (await leave(12)) === true); const all = await Promise.all(Array.from({ length: 20 }, () => review(id(5101), id(5111), s9))); check('20 times the same request afterwards: one answer, one line', new Set(all.map(x => JSON.stringify(x))).size === 1 && typeof all[0] === 'object' && (await root('select 1 from public.class_notes')).length === 1, all[0]);
await clean(); console.log(bad ? `${bad} FAILED` : 'ALL PASS'); await pool.end(); process.exit(bad ? 1 : 0);
