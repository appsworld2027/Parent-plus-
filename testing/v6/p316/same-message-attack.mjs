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

const at=(h,w,k)=>`select announcement_id||' '||duplicate||' '||recipients from public.send_batch_announcement('${h.batch}','${w}','${k}')`;
const age=(h,sec)=>db.run(`update public.batch_announcements set created_at=created_at-interval '${sec} seconds' where batch_id='${h.batch}'`);
{ const h=await house(),a=await phone(h.owner),b=await phone(h.coach),k=uid(); const f=(await a.run(at(h,'Hi',k))).split(' ')[0];
  ok('spaces around are the same words',(await b.run(at(h,'  Hi  ',uid()))),f+' true 1'); ok('capitals are other words',/ false 1$/.test(await b.run(at(h,'HI',uid()))),true);
  ok('after other words: new',/ false 1$/.test(await a.run(at(h,'Hi',uid()))),true); ok('own key still the first',await a.run(at(h,'Hi',k)),f+' true 1');
  await age(h,61); ok('own key after a minute',await a.run(at(h,'Hi',k)),f+' true 1'); ok('new key after a minute: new',/ false 1$/.test(await a.run(at(h,'Hi',uid()))),true); a.end();b.end(); }
{ const h=await house(),a=await phone(h.owner); await a.run(at(h,'x',uid())); await age(h,58); ok('58 s: the same',/ true 1$/.test(await a.run(at(h,'x',uid()))),true); 
  const o=await house(),z=await phone(o.owner); ok('another academy cannot',/Not available/.test(await z.run(at(h,'x',uid()))),true); ok('another academy, same words: own',/ false 1$/.test(await z.run(at(o,'x',uid()))),true);
  await db.run(`update public.academy_staff set batch_ids='{}' where user_id='${h.coach}'`); const c=await phone(h.coach); ok('a coach no longer in the class cannot',/Not available/.test(await c.run(at(h,'x',uid()))),true);
  ok('empty',/1 to 500/.test(await a.run(at(h,'  ',uid()))),true); ok('no key',/Request key/.test(await a.run(`select * from public.send_batch_announcement('${h.batch}','x',null)`)),true); a.end();z.end();c.end(); }
{ const h=await house(),a=await phone(h.owner); await db.run(`update public.parent_coach_links set active=false where academy_id='${h.academy}'`); const f=await a.run(at(h,'n',uid())); const s=await a.run(at(h,'n',uid())); ok('reached nobody: again',[/ false 0$/.test(f),/ false 0$/.test(s)],[true,true]); a.end(); }
{ const h=await house(),a=await phone(h.owner); for(let i=0;i<10;i++) await a.run(at(h,'m'+i,uid())); ok('limit 11',/Too many/.test(await a.run(at(h,'m10',uid()))),true); ok('limit reached, the last words again: the answer, no error',/ true 1$/.test(await a.run(at(h,'m9',uid()))),true); a.end(); }
{ // both doors
  const h=await house(),a=await phone(h.owner),b=await phone(h.coach); await a.run('begin'); await a.run(at(h,'q',uid())); const l=b.run(post(h,'q')); ok('old door waits for new',await waits(b),true); await a.run('commit'); ok('old door refuses',/already sent/.test(await l),true);
  ok('old then new',await a.run(post(h,'r')),'t'); console.log('new door after old door:',(await b.run(at(h,'r',uid()))).slice(37)); a.end();b.end(); }
{ // order turned round: the later transaction started earlier
  const h=await house(),a=await phone(h.owner),b=await phone(h.coach); await b.run('begin'); await b.run('select 1'); await pause(50); await a.run(at(h,'Cancelled',uid())); console.log('b, started earlier, sends the same:',(await b.run(at(h,'Cancelled',uid()))).slice(37)); await b.run('commit');
  await b.run('begin');await b.run('select 1');await pause(50); await a.run(at(h,'Cancelled again',uid())); await b.run(at(h,'Back on',uid())); await b.run('commit'); console.log('cancelled again, after a back on whose stamp is older:',(await a.run(at(h,'Cancelled again',uid()))).slice(37)); a.end();b.end(); }
{ // many classes, 10 phones each, both directions
  const h=await house(),g=await house(); const g2=uid();console.log('setup:',await db.run(`insert into public.batches(id,academy_id,name) values ('${g2}','${h.academy}','Second'); insert into public.enrolments(academy_id,student_id,batch_id,starts_on) select academy_id, student_id, '${g2}', starts_on from public.enrolments where batch_id='${h.batch}'`));g.batch=g2; const ph=await Promise.all(Array.from({length:10},()=>phone(h.owner)));
  const r=await Promise.all(ph.map(async(c,i)=>{const o=i%2?[h,g]:[g,h];return [await c.run(at(o[0],'z',uid())),await c.run(at(o[1],'z',uid()))].join('|')})); console.log('two classes errors:',r.filter(x=>/ERROR/.test(x)).length, 'new:', r.join('|').split('|').filter(x=>/ false /.test(x)).length); ph.forEach(c=>c.end()); }
db.end(); console.log(`${good} ok, ${bad} bad`);
