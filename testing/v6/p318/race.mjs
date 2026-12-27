// V6-R-71: coaches who publish at the same moment, on a real PostgreSQL with real connections (testing/v6/p318/pg.sh up <port>). Fictional names only.
//   node testing/v6/p318/race.mjs <port> [rounds]
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const PORT = process.argv[2], ROUNDS = Number(process.argv[3] ?? 5); assert.match(PORT ?? '', /^\d{4,5}$/);
const uid = n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`; let next = Number(String(Date.now()).slice(-9));
/** One connection of its own, through the local socket only. */
class Conn {
  constructor() { this.p = spawn('psql', ['-X', '-qAt', '-h', '/tmp', '-p', PORT, '-U', 'postgres'], { stdio: ['pipe', 'pipe', 'pipe'] }); this.out = ''; this.wait = []; this.n = 0;
    const got = d => { this.out += d; for (let w; (w = this.wait[0]) && this.out.includes(w.mark);) { this.wait.shift(); const [a, ...rest] = this.out.split(w.mark); this.out = rest.join(w.mark); w.done(a.trim()); } }; this.p.stdout.on('data', got); this.p.stderr.on('data', got); }
  run(q) { const mark = `<<${++this.n}>>`; return new Promise(done => { this.wait.push({ mark, done }); this.p.stdin.write(`${q}\n;\\echo '${mark}'\n`); }); }
  as(user) { return this.run(`set request.jwt.claim.sub='${user}'; set role authenticated`); }
  end() { this.p.stdin.end(); }
}
const db = new Conn(), pause = ms => new Promise(r => setTimeout(r, ms));
async function coach(call) {
  const user = uid(next++), academy = uid(next++);
  const said = await db.run(`insert into auth.users(id,email,email_confirmed_at) values ('${user}','${user}@example.test',now()); insert into public.profiles(id,display_name) values ('${user}','अनन्या') on conflict (id) do update set display_name = excluded.display_name;
    insert into public.academies(id,owner_id,name) values ('${academy}','${user}','Fictional House'); insert into public.coach_profile(user_id,expertise,call_name,confirmed_at) values ('${user}','{drawing}','${call}',now());
    set request.jwt.claim.sub='${user}'; set role authenticated; select public.save_coach_page('Drawing','Fictional classes for young children, taught my way.','4 to 7','Fictional Area','') is null; reset role; reset request.jwt.claim.sub`);
  assert.equal(said.replace(/\s/g, ''), 'f', said); return { user, academy };
}
const PUBLISH = `select (r->>'published') || ' ' || coalesce(r->'v2'->>'slug','none') from (select public.publish_coach_page() r) x`;
const waits = async c => { const pid = await c.pid; for (let i = 0; i < 100; i++) { if (await db.run(`select count(*) from pg_stat_activity where pid = ${pid} and wait_event_type = 'Lock'`) === '1') return true; await pause(20); } return false; };
const conn = async user => { const c = new Conn(); c.pid = await c.run('select pg_backend_pid()'); if (user) await c.as(user); return c; };
const slugOf = c => db.run(`select coalesce((select slug from public.coach_page_snapshots where user_id='${c.user}'),'none')`);
const letters = n => Array.from({ length: n }, () => 'abcdefghiklmnoprstuvy'[Math.floor(Math.random() * 21)]).join('');
// With 202612254120 the coach's own name in an address stays when such a child joins later.
const STAYS = await db.run(`select to_regprocedure('coach_private.page_address_made(uuid,text)') is not null`) === 't';
let checks = 0; const ok = (name, a, b) => { assert.deepEqual(a, b, name); checks++; };

for (let round = 0; round < ROUNDS; round++) {
  // 1. The second really waits for the first, and gets the next address when the first is done.
  { const name = `Qa${letters(7)}`, low = name.toLowerCase(), [a, b] = [await coach(name), await coach(name)], [x, y] = [await conn(a.user), await conn(b.user)];
    await x.run('begin'); ok('first', await x.run(PUBLISH), `true ${low}-drawing`); const late = y.run(PUBLISH); ok('the second waits', await waits(y), true); await x.run('commit'); ok('second', await late, `true ${low}-drawing-2`);
    ok('public', [await slugOf(a), await slugOf(b)], [`${low}-drawing`, `${low}-drawing-2`]); x.end(); y.end(); }
  // 2. The first gives up: the second gets the address itself.
  { const name = `Qb${letters(7)}`, low = name.toLowerCase(), [a, b] = [await coach(name), await coach(name)], [x, y] = [await conn(a.user), await conn(b.user)];
    await x.run('begin'); await x.run(PUBLISH); const late = y.run(PUBLISH); ok('waits', await waits(y), true); await x.run('rollback'); ok('second', await late, `true ${low}-drawing`); ok('first again', await x.run(PUBLISH), `true ${low}-drawing-2`); x.end(); y.end(); }
  // 3. Twenty at once.
  { const name = `Qc${letters(7)}`, low = name.toLowerCase(), all = []; for (let i = 0; i < 20; i++) all.push(await coach(name)); const cs = await Promise.all(all.map(c => conn(c.user))), at = `select pg_sleep_until(clock_timestamp() + interval '300 ms') is null`;
    const got = await Promise.all(cs.map(c => c.run(at).then(() => c.run(PUBLISH)))); cs.forEach(c => c.end());
    ok('twenty', [...got].sort(), Array.from({ length: 20 }, (_, i) => `true ${low}-drawing${i ? `-${i + 1}` : ''}`).sort()); ok('twenty public', new Set(await Promise.all(all.map(slugOf))).size, 20); }
  // 4. One coach on two phones: one address.
  { const name = `Qd${letters(7)}`, low = name.toLowerCase(), a = await coach(name), [x, y] = [await conn(a.user), await conn(a.user)]; ok('two phones', await Promise.all([x.run(PUBLISH), y.run(PUBLISH)]), [`true ${low}-drawing`, `true ${low}-drawing`]); x.end(); y.end(); }
  // 5. A child of the coach's name is being added: the publish waits and does not name the child.
  { const name = `Qe${letters(7)}`, a = await coach(name); ok('published before', (await (async () => { const c = await conn(a.user), r = await c.run(PUBLISH); c.end(); return r; })()), `true ${name.toLowerCase()}-drawing`);
    const [x, y] = [await conn(), await conn(a.user)]; await x.run(`begin; insert into public.students(id,academy_id,name) values ('${uid(next++)}','${a.academy}','${name} Rao')`); const late = y.run(PUBLISH); ok('waits for the child', await waits(y), true); await x.run('commit');
    const kept = `${name.toLowerCase()}-drawing`; assert.match(await late, STAYS ? new RegExp(`^true ${kept}$`) : /^true coach-drawing-[b-z]{4}$/); checks++; assert.match(await slugOf(a), STAYS ? new RegExp(`^${kept}$`) : /^coach-drawing-/); checks++; x.end(); y.end(); }
  // 5b. A first publish that waits for such a child never names it, with either file.
  { const name = `Qg${letters(7)}`, a = await coach(name), [x, y] = [await conn(), await conn(a.user)]; await x.run(`begin; insert into public.students(id,academy_id,name) values ('${uid(next++)}','${a.academy}','${name} Rao')`); const late = y.run(PUBLISH); ok('first publish waits for the child', await waits(y), true); await x.run('commit');
    assert.match(await late, /^true coach-drawing-[b-z]{4}$/); checks++; x.end(); y.end(); }
  // 6. The other way round: published first, the child a moment later. The address closes with the child's arrival.
  { const name = `Qf${letters(7)}`, a = await coach(name), [x, y] = [await conn(a.user), await conn()]; await x.run('begin'); await x.run(PUBLISH); const late = y.run(`insert into public.students(id,academy_id,name) values ('${uid(next++)}','${a.academy}','${name} Rao')`); ok('the child waits', await waits(y), true); await x.run('commit'); ok('child added', await late, ''); ok(STAYS ? 'stays' : 'closed', await slugOf(a), STAYS ? `${name.toLowerCase()}-drawing` : 'none'); x.end(); y.end(); }
}
ok('no address twice', await db.run('select count(*) - count(distinct slug) from public.coach_page_snapshots where slug is not null'), '0');
db.end(); console.log(`PASS: ${checks} checks in ${ROUNDS} rounds, ${STAYS ? 'with' : 'without'} 202612254120`);
