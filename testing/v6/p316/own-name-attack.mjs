// P316: attacks on 202612254120 (an address from the coach's own name stays), on a disposable PostgreSQL WITH it (testing/v6/p318/pg.sh up <port>). Fictional names only.
//   node testing/v6/p316/own-name-attack.mjs <port> <folder of supabase/candidates>
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const [PORT, DIR, SEC = '20'] = process.argv.slice(2), A = `${DIR}/202612254100_v6_page_address.sql`, F = `${DIR}/202612254120_v6_page_own_name_stays.sql`;
const uid = n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`; let next = Number(String(Date.now()).slice(-9));
class Conn { constructor() { this.p = spawn('psql', ['-X', '-qAt', '-h', '/tmp', '-p', PORT, '-U', 'postgres'], { stdio: ['pipe', 'pipe', 'pipe'] }); this.out = ''; this.wait = []; this.n = 0;
    const got = d => { this.out += d; for (let w; (w = this.wait[0]) && this.out.includes(w.mark);) { this.wait.shift(); const [a, ...r] = this.out.split(w.mark); this.out = r.join(w.mark); w.done(a.trim()); } }; this.p.stdout.on('data', got); this.p.stderr.on('data', got); }
  run(q) { const mark = `<<${++this.n}>>`; return new Promise(done => { this.wait.push({ mark, done }); this.p.stdin.write(`${q}\n;\\echo '${mark}'\n`); }); } end() { this.p.stdin.end(); } }
const db = new Conn(); let bad = 0, n = 0; const say = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'BAD '} ${name}: ${String(got).slice(0, 200)}${ok ? '' : ` | wanted ${want}`}`); };
const file = f => { try { execFileSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-h', '/tmp', '-p', PORT, '-U', 'postgres', '-f', f], { stdio: 'pipe' }); return 'applied'; } catch (e) { return String(e.stderr); } };
const as = (u, q) => db.run(`set request.jwt.claim.sub='${u}'; set role authenticated; ${q}; reset role; reset request.jwt.claim.sub`);
const guest = (q) => db.run(`set role anon; ${q}; reset role`);
async function coach(call, subject = 'drawing', display = call) { const u = uid(next++), ac = uid(next++);
  await db.run(`insert into auth.users(id,email,email_confirmed_at) values ('${u}','${u}@example.test',now()); insert into public.profiles(id,display_name) values ('${u}',$x$${display}$x$) on conflict (id) do update set display_name=excluded.display_name; insert into public.academies(id,owner_id,name) values ('${ac}','${u}','Fictional House'); insert into public.coach_profile(user_id,expertise,call_name,confirmed_at) values ('${u}','{${subject}}',nullif($x$${call}$x$,''),now())`);
  await as(u, `select public.save_coach_page('Drawing','Fictional classes for young children, taught my way.','','','') is null`); return { u, ac }; }
const PUB = `select (r->>'published')||' '||coalesce(r->'v2'->>'slug','none') from (select public.publish_coach_page() r) x`;
const kid = (c, name) => db.run(`insert into public.students(id,academy_id,name) values ('${uid(next++)}','${c.ac}',$x$${name}$x$)`);
const type = (u, s) => as(u, `select public.save_coach_page_v2('{"slug":"${s}"}'::jsonb) is null`);


const open = async s => await guest(`select public.public_coach_page_v2('${s}') is not null`), made = u => as(u, `select public.get_my_coach_page()->>'address_made'`);
// 1. The founder's case, then the coach goes on working on the page.
{ const c = await coach('Rohan', 'chess'); say('made', await as(c.u, PUB), 'true rohan-chess'); await kid(c, 'Rohan Das'); say('stays open', await open('rohan-chess'), 't');
  say('correcting the area still saves', await as(c.u, `select public.save_coach_page('Chess','Fictional classes for young children, taught my way.','4 to 7','New Area','')->'values'->>'area'`), 'New Area');
  say('the older editor sends the address back: saves', await type(c.u, 'rohan-chess'), 'f'); say('still made', await made(c.u), 'true'); say('publish again', await as(c.u, PUB), 'true rohan-chess'); say('FAQ is still to be saved', await as(c.u, `select public.save_coach_faq('{}'::jsonb) is not null`), 't');
  say('typing another address with the child\'s name', await type(c.u, 'rohan-das-fan'), 'f'); say('is not published', await as(c.u, PUB), /^true (?!rohan-das)/); }
// 2. Numbers, other words of the address, a second child.
{ const c = await coach('Rohan', 'chess'); say('number 2', await as(c.u, PUB), /^true rohan-chess-\d$/); await kid(c, 'Chess Kumar'); const s = await db.run(`select slug from public.coach_page_snapshots where user_id='${c.u}'`); console.log('     a child called Chess: open?', await open(s)); }
// 3. A coach who is only on the staff of another academy, where the child joins.
{ const c = await coach('Meera', 'dance'), o = await coach('Olga', 'yoga'); await as(c.u, PUB); const b = uid(next++), k = uid(next++); await db.run(`insert into public.batches(id,academy_id,name) values ('${b}','${o.ac}','Beginners'); set session_replication_role=replica; insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by) values ('${o.ac}','${c.u}','coach',array['${b}']::uuid[],'${o.u}'); set session_replication_role=origin; insert into public.students(id,academy_id,name) values ('${k}','${o.ac}','Meera Iyer'); insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ('${o.ac}','${k}','${b}','2020-01-01')`); say('a child of a class they only teach', await open('meera-dance'), 't'); say('publish', await as(c.u, PUB), 'true meera-dance'); }
// 4. The coach has another name now; a child has the old one.
{ const c = await coach('Tara', 'music'); await as(c.u, PUB); await db.run(`update public.coach_profile set call_name='Vidya' where user_id='${c.u}'`); await kid(c, 'Tara Sen'); console.log('     the coach is Vidya now, a child Tara joins: open?', await open('tara-music')); }
// 5. The child's whole name and surname; the coach's own surname is never in the address.
{ const c = await coach('Dev Anand', 'yoga'); say('first name only', await as(c.u, PUB), 'true dev-yoga'); await kid(c, 'Anand'); say('open', await open('dev-yoga'), 't'); }
// 6. Typed first, taken back, made: record says typed.
{ const c = await coach('Nila', 'craft'); await type(c.u, 'nila-craft'); await as(c.u, PUB); await type(c.u, ''); await as(c.u, PUB); await kid(c, 'Nila P'); say('typed once, never made', await open('nila-craft'), 'f'); }
// 7. Typed as a draft only, never public, then left to the server.
{ const c = await coach('Uma', 'craft'); await type(c.u, 'uma-craft'); await type(c.u, ''); say('draft only', await as(c.u, PUB), 'true uma-craft'); console.log('     made?', await made(c.u)); }
// 8. Another coach's app is not told, a guest neither.
{ const c = await coach('Zoya', 'tennis'), d = await coach('Zoya', 'tennis'); await as(c.u, PUB); await as(d.u, PUB); say('guest cannot ask', await guest(`select coach_private.page_address_made('${c.u}','zoya-tennis')`), /permission denied/); say('no word to a visitor', await guest(`select public.public_coach_page_v2('zoya-tennis')::text ~ 'address_made'`), 'f'); }
// 9. Both at once: publishing for the first time while the child is added.
{ let open_ = 0, shut = 0, odd = 0; for (let i = 0; i < 25; i++) { const c = await coach(`Kavi${'abcdefghijklmnopqrstuvwxyz'[i]}`, 'hindi'), x = new Conn(), name = `Kavi${'abcdefghijklmnopqrstuvwxyz'[i]}`; await x.run(`set request.jwt.claim.sub='${c.u}'; set role authenticated`); const lag = ms => new Promise(d => setTimeout(d, ms)); const [r] = await Promise.all([lag(i % 5 < 2 ? 0 : i % 5).then(() => x.run(PUB)), lag(i % 3 * 3).then(() => kid(c, `${name} Das`))]); const s = r.split(' ').pop(); x.end(); if (!/^true /.test(r)) odd++; else if (/^kavi/.test(s) && await open(s) === 't') open_++; else if (/^coach-/.test(s) && await open(s) === 't') shut++; else odd++; } console.log(`     25 races: own name ${open_}, letters ${shut}, anything else ${odd}`); if (odd) bad++; }
say('twice more', file(F), 'applied'); say('4100 cannot run over it', file(A), /Nothing applied/);
db.end(); console.log(`${n} checks, ${bad} bad`);
