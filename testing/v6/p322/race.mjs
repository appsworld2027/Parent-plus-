// QA-DEF-6207: two phones send a class the same words at the same moment, on a real PostgreSQL with real connections (testing/v6/p318/pg.sh up <port>). Fictional names only.
//   node testing/v6/p322/race.mjs <port> [rounds]      Without 202612254330 it must fail: leave the file out with pg.sh up <port> 202612254330.
import { spawn } from 'node:child_process';
import { randomUUID as uid } from 'node:crypto';
const PORT = process.argv[2], ROUNDS = Number(process.argv[3] ?? 5); if (!/^\d{4,5}$/.test(PORT ?? '')) throw new Error('port?');
/** One connection of its own, through the local socket only. */
class Conn {
  constructor() { this.p = spawn('psql', ['-X', '-qAt', '-h', '/tmp', '-p', PORT, '-U', 'postgres'], { stdio: ['pipe', 'pipe', 'pipe'] }); this.out = ''; this.wait = []; this.n = 0;
    const got = d => { this.out += d; for (let w; (w = this.wait[0]) && this.out.includes(w.mark);) { this.wait.shift(); const [a, ...rest] = this.out.split(w.mark); this.out = rest.join(w.mark); w.done(a.trim()); } }; this.p.stdout.on('data', got); this.p.stderr.on('data', got); }
  run(q) { const mark = `<<${++this.n}>>`; return new Promise(done => { this.wait.push({ mark, done }); this.p.stdin.write(`${q}\n;\\echo '${mark}'\n`); }); }
  end() { this.p.stdin.end(); }
}
const db = new Conn(), pause = ms => new Promise(r => setTimeout(r, ms));
const phone = async user => { const c = new Conn(); c.pid = await c.run('select pg_backend_pid()'); await c.run(`set request.jwt.claim.sub='${user}'; set role authenticated`); return c; };
const waits = async c => { for (let i = 0; i < 100; i++) { if (await db.run(`select count(*) from pg_stat_activity where pid = ${c.pid} and wait_event_type = 'Lock'`) === '1') return true; await pause(20); } return false; };
/** An owner, a second coach of the class, and a class with one child whose parent is in the app. */
async function house() {
  const [owner, coach, parent, academy, batch, kid, family, child, req] = Array.from({ length: 9 }, uid);
  const said = await db.run(`insert into auth.users(id,email,email_confirmed_at) select x::uuid, x||'@example.test', now() from unnest(array['${owner}','${coach}','${parent}']) x;
    insert into public.academies(id,owner_id,name) values ('${academy}','${owner}','Fictional House'); insert into public.batches(id,academy_id,name) values ('${batch}','${academy}','Beginners');
    insert into public.students(id,academy_id,name) values ('${kid}','${academy}','Mira'); insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ('${academy}','${kid}','${batch}','2020-01-01');
    insert into public.parent_families(id,owner_id,parent_name,name) values ('${family}','${parent}','Fictional Parent','Fam'); insert into public.family_children(id,family_id,name) values ('${child}','${family}','Mira');
    set session_replication_role = replica;
    insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by) values ('${academy}','${coach}','coach',array['${batch}']::uuid[],'${owner}');
    insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ('${uid()}','${academy}','${kid}','${family}','${child}','${parent}','p@example.test',now(),'${owner}','${req}');
    set session_replication_role = origin`);
  if (/ERROR/.test(said)) throw new Error(said); return { owner, coach, batch, academy };
}
const send = (h, words) => `select announcement_id || ' ' || duplicate || ' ' || recipients from public.send_batch_announcement('${h.batch}','${words}','${uid()}')`;
const post = (h, words) => `select public.post_batch_announcement('${h.batch}','${words}') is not null`;
const stored = h => db.run(`select (select count(*) from public.batch_announcements where batch_id='${h.batch}') || ' ' || (select count(*) from public.broadcast_log where batch_id='${h.batch}')`);
let good = 0, bad = 0; const ok = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) good++; else { bad++; console.log('FAIL', name, 'got', JSON.stringify(got), 'want', JSON.stringify(want)); } };
for (let r = 0; r < ROUNDS; r++) {
  // 1. The second phone waits for the first and gets its answer. The other phone is the same coach, then another coach of the class.
  for (const who of ['owner', 'coach']) { const h = await house(), [x, y] = [await phone(h.owner), await phone(h[who])];
    await x.run('begin'); const first = await x.run(send(h, 'Bring crayons')); const late = y.run(send(h, 'Bring crayons')); ok(`${who} waits`, await waits(y), true); await x.run('commit');
    ok(`${who}: first`, /^\S+ false 1$/.test(first), true); ok(`${who}: the answer of the first`, await late, first.replace(' false ', ' true ')); ok(`${who}: stored and counted once`, await stored(h), '1 1'); x.end(); y.end(); }
  // 2. The first gives up: the second message goes out itself.
  { const h = await house(), [x, y] = [await phone(h.owner), await phone(h.owner)]; await x.run('begin'); await x.run(send(h, 'Bring crayons')); const late = y.run(send(h, 'Bring crayons')); ok('waits', await waits(y), true); await x.run('rollback'); ok('goes out itself', /^\S+ false 1$/.test(await late), true); ok('one', await stored(h), '1 1'); x.end(); y.end(); }
  // 3. Twelve phones at once: one message, no error (the limit is ten an hour). Other words at the same moment stay a message of their own.
  { const h = await house(), all = await Promise.all(Array.from({ length: 12 }, (_, i) => phone(i % 2 ? h.owner : h.coach))), at = `select pg_sleep_until(clock_timestamp() + interval '200 ms') is null`;
    const got = await Promise.all(all.map(c => c.run(at).then(() => c.run(send(h, 'Bring crayons'))))); ok('twelve, one new', got.filter(g => / false 1$/.test(g)).length, 1); ok('twelve, one id, no error', new Set(got.map(g => g.split(' ')[0])).size, 1); ok('twelve stored', await stored(h), '1 1');
    const two = await Promise.all([all[0].run(send(h, 'Class at five')), all[1].run(send(h, 'Bring an apron'))]); ok('other words', two.map(g => / false 1$/.test(g)), [true, true]); ok('three stored', await stored(h), '3 3'); all.forEach(c => c.end()); }
  // 4. The earlier door: one row, and the other phone reads that it was already sent.
  { const h = await house(), [x, y] = [await phone(h.owner), await phone(h.owner)]; await x.run('begin'); ok('door', await x.run(post(h, 'Bring an apron')), 't'); const late = y.run(post(h, 'Bring an apron')); ok('door waits', await waits(y), true); await x.run('commit'); ok('door says so', /already sent to this class today/.test(await late), true); ok('door stored', await stored(h), '1 1'); x.end(); y.end(); }
}
db.end(); console.log(`${good} checks passed, ${bad} failed, ${ROUNDS} rounds`); process.exitCode = bad ? 1 : 0;
