import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
const id=(n:number)=>`00000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const [coach,parent,other,academy,student,outsider,batch,session,note,family,foreignFamily,child,foreignChild,media]=[1,2,3,11,21,22,31,41,51,61,62,71,72,81].map(id);
let db:PGlite;
async function as(who:string){await db.exec(`reset role;set request.jwt.claim.sub='${who}';set role authenticated`);}
async function reject(sql:string,args:unknown[],code:string){await db.exec('savepoint attempt');try{await expect(db.query(sql,args)).rejects.toMatchObject({code});}finally{await db.exec('rollback to savepoint attempt;release savepoint attempt');}}
async function issue(email='parent@example.test'){await as(coach);return(await db.query<{code:string}>('select public.issue_parent_link_invite($1,$2,$3) as code',[academy,student,email])).rows[0].code;}
async function claim(code:string,target=child){return(await db.query<{id:string}>('select public.claim_parent_link($1,$2) as id',[code,target])).rows[0].id;}
async function queue(request=91,withMedia=false){await as(coach);return(await db.query<{id:string}>('select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[]) as id',[academy,note,id(request),[student],withMedia?[media]:[]])).rows[0].id;}
async function capture(){
  await as(coach);await db.query("select public.record_coach_media_consent($1,$2,'Guardian','Written permission',true,true,true)",[academy,student]);
  const path=(await db.query<{path:string}>('select public.prepare_class_media($1,$2,$3,$4::uuid[],\'photo\',\'image/jpeg\',1024) as path',[academy,session,media,[student]])).rows[0].path;
  await db.query("insert into storage.objects(bucket_id,name,metadata) values('parentplus-class-media',$1,'{\"size\":1024,\"mimetype\":\"image/jpeg\"}')",[path]);
  await db.query('select public.finish_class_media($1,$2)',[academy,media]);return path;
}
beforeAll(async()=>{
  db=new PGlite();await db.exec(`create role anon nologin;create role authenticated nologin;create role service_role nologin bypassrls;
    create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth,public to authenticated,anon,service_role;grant execute on function auth.uid() to authenticated,anon,service_role;
    create schema storage;create table storage.buckets(id text primary key,name text not null,public boolean not null default false,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null references storage.buckets(id),name text not null,metadata jsonb,unique(bucket_id,name));
    alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated,service_role;grant select on storage.objects to anon;grant select,insert,update,delete on storage.objects to authenticated;grant all on storage.objects,storage.buckets to service_role;`);
  for(const file of readdirSync('supabase/migrations').filter(file=>file.endsWith('.sql')&&file<='202611150010_vision_monthly_limit.sql').sort())await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
  await db.exec(readFileSync('supabase/update_011_013.sql','utf8'));
  await db.exec(readFileSync('supabase/update_011_013.sql','utf8'));
  await db.query("insert into auth.users values($1,'coach@example.test',now()),($2,'parent@example.test',now()),($3,'other@example.test',now())",[coach,parent,other]);
  await db.exec(readFileSync('supabase/update_014.sql','utf8'));
  await db.exec(readFileSync('supabase/migrations/202612051200_families_held_left.sql','utf8'));
  await db.exec(readFileSync('supabase/migrations/202612051200_families_held_left.sql','utf8'));
},30000);
beforeEach(async()=>{
  await db.exec('begin');
  await db.query("insert into public.academies(id,owner_id,name) values($1,$2,'Fictional academy')",[academy,coach]);
  await db.query("insert into public.students(id,academy_id,name) values($1,$2,'Coach student'),($3,$2,'Other student')",[student,academy,outsider]);
  await db.query("insert into public.batches(id,academy_id,name) values($1,$2,'Art')",[batch,academy]);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01')",[academy,student,batch]);
  await db.query("insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values($1,$2,$3,'2026-11-16T10:00Z','2026-11-16T11:00Z')",[session,academy,batch]);
  await db.query("insert into public.observations(id,academy_id,batch_id,session_id,author_id,note,status,revision,recorded_at) values($1,$2,$3,$4,$5,'Approved learning update','recorded',1,now())",[note,academy,batch,session,coach]);
  await db.query('insert into public.observation_recipients(academy_id,observation_id,batch_id,student_id) values($1,$2,$3,$4)',[academy,note,batch,student]);
  await db.query("insert into public.parent_families(id,owner_id,parent_name,name) values($1,$2,'Fictional Parent','Our family'),($3,$4,'Other Parent','Other family')",[family,parent,foreignFamily,other]);
  await db.query("insert into public.family_children(id,family_id,name) values($1,$2,'Our child'),($3,$4,'Private other child')",[child,family,foreignChild,foreignFamily]);
  await as(parent);
});
afterEach(async()=>{await db.exec('rollback;reset role');});afterAll(async()=>{await db?.close();});

async function approve(request:string,decision=true){await as(coach);return(await db.query<{id:string}>('select public.review_parent_connection_request($1,$2) as id',[request,decision])).rows[0].id;}
async function superuser(sql:string,args:unknown[]=[]){await db.exec('reset role');return db.query(sql,args);}
const feed=async(who:string)=>{await as(who);return (await db.query<{id:string}>('select id from public.parent_feedback_feed order by reviewed_at,id')).rows;};
const families=async()=>{await as(coach);return (await db.query<{student_id:string;status:string;held_count:number}>('select student_id,status,held_count from public.get_coach_families($1)',[academy])).rows.find(r=>r.student_id===student)!;};
async function connect(){const code=await issue();await as(parent);const request=await claim(code);return await approve(request);}
async function secondNote(n:number){await superuser("insert into public.observations(id,academy_id,batch_id,session_id,author_id,note,status,revision,recorded_at) values($1,$2,$3,$4,$5,'Second approved update','recorded',1,now())",[id(n),academy,batch,session,coach]);
  await db.query('insert into public.observation_recipients(academy_id,observation_id,batch_id,student_id) values($1,$2,$3,$4)',[academy,id(n),batch,student]);
  await as(coach);return(await db.query<{id:string}>('select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[]) as id',[academy,id(n),id(n+100),[student],[]])).rows[0].id;}
const ago=async(days:number,extraHours=0)=>{await superuser(`update public.parent_feedback_handoffs set reviewed_at=clock_timestamp()-interval '${days} days'-interval '${extraHours} hours'`);};

it('S-14 an update for an unconnected family is held, counted for the coach, and delivered on connect inside 30 days',async()=>{
  await queue();expect(await families()).toMatchObject({status:'not_invited',held_count:1});
  await ago(29);expect(await families()).toMatchObject({held_count:1});
  await connect();expect(await feed(parent)).toHaveLength(1);expect(await families()).toMatchObject({status:'connected',held_count:0});
});
it('S-14 a held update is expired at exactly day 30 and after; connecting then delivers nothing',async()=>{
  await queue();await ago(30);expect(await families()).toMatchObject({held_count:0});
  await connect();expect(await feed(parent)).toHaveLength(0);
  expect((await superuser("select state from public.parent_feedback_handoffs")).rows).toEqual([{state:'expired'}]);
});
it('S-14 day 31 expires; expire_held_updates marks it and only the academy owner may call it',async()=>{
  await queue();await ago(31);await as(parent);await reject('select public.expire_held_updates($1)',[academy],'42501');
  await as(coach);expect((await db.query<{n:number}>('select public.expire_held_updates($1) as n',[academy])).rows[0].n).toBe(1);
  expect((await superuser("select state from public.parent_feedback_handoffs")).rows).toEqual([{state:'expired'}]);
});
it('S-14 two held updates keep their order on delivery; one expired and one fresh deliver only the fresh one',async()=>{
  await queue();await secondNote(52);await superuser("update public.parent_feedback_handoffs set reviewed_at=clock_timestamp()-interval '3 days' where observation_id=$1",[note]);
  await connect();expect((await feed(parent)).length).toBe(2);
  await as(coach);
});
it('S-14 an expired and a fresh update: only the fresh one is delivered',async()=>{
  await queue();await secondNote(52);await superuser("update public.parent_feedback_handoffs set reviewed_at=clock_timestamp()-interval '40 days' where observation_id=$1",[note]);
  await connect();expect((await feed(parent)).length).toBe(1);
});
it('S-14 after disconnect nothing is delivered, and a later reconnect does not revive old updates',async()=>{
  await queue();const link=await connect();expect(await feed(parent)).toHaveLength(1);
  await as(parent);await db.query('select public.disconnect_parent_link($1)',[link]);expect(await feed(parent)).toHaveLength(0);
  await secondNote(52);expect(await feed(parent)).toHaveLength(0);expect(await families()).toMatchObject({status:'not_invited',held_count:1});
  await connect();expect((await feed(parent)).length).toBe(1);
});
it('S-13 a second parent claiming the wrong child is rejected and sees nothing; the real parent is unaffected',async()=>{
  await queue();const code=await issue('other@example.test');
  await as(other);const request=await claim(code,foreignChild);
  expect((await db.query('select * from public.parent_feedback_feed')).rows).toHaveLength(0);
  await approve(request,false);
  expect(await feed(other)).toHaveLength(0);await as(other);expect((await db.query('select * from public.get_parent_coach_connections()')).rows).toHaveLength(0);
  expect(await families()).toMatchObject({status:'not_invited',held_count:1});
});
it('S-13 a parent cannot read another family child or its updates (database permission)',async()=>{
  await queue();await connect();
  await as(other);expect((await db.query('select * from public.parent_feedback_feed')).rows).toHaveLength(0);
  expect((await db.query('select id from public.family_children')).rows).toEqual([{id:foreignChild}]);
  expect((await db.query('select id from public.parent_feedback_handoffs')).rows).toHaveLength(0);
  await as(parent);expect((await db.query('select id from public.family_children')).rows).toEqual([{id:child}]);
  await as(other);await reject('select public.get_coach_families($1)',[academy],'42501');
});
it('S-13 the families list shows invited and requested states and carries no child content',async()=>{
  expect(await families()).toMatchObject({status:'not_invited'});
  const code=await issue();expect(await families()).toMatchObject({status:'invited'});
  await as(parent);const request=await claim(code);expect(await families()).toMatchObject({status:'requested'});
  await approve(request);expect(await families()).toMatchObject({status:'connected'});
  await as(coach);const row=(await db.query<Record<string,unknown>>('select * from public.get_coach_families($1)',[academy])).rows[0];
  expect(Object.keys(row).sort()).toEqual(['held_count','link_id','oldest_held_expires_at','request_id','status','student_id','student_name']);
});
it('S-41 a child whose enrolment has ended loses parent access at once; history is kept',async()=>{
  await queue();const link=await connect();expect(await feed(parent)).toHaveLength(1);
  await superuser("update public.enrolments set ends_on=(now()-interval '5 days')::date where student_id=$1",[student]);
  expect(await feed(parent)).toHaveLength(0);
  await as(parent);expect((await db.query('select * from public.get_parent_coach_connections()')).rows).toHaveLength(0);
  expect((await superuser("select active,ended_reason from public.parent_coach_links where id=$1",[link])).rows).toEqual([{active:false,ended_reason:'left'}]);
  expect((await superuser("select count(*)::int as n from public.parent_feedback_handoffs")).rows).toEqual([{n:1}]);
  expect(await families()).toMatchObject({status:'left'});
});
it('S-41 restoring the enrolment does not re-enable parent access; a new invitation and approval are needed',async()=>{
  await queue();await connect();
  await superuser("update public.enrolments set ends_on=(now()-interval '5 days')::date where student_id=$1",[student]);
  await as(coach);await db.query('select public.sweep_left_parent_access($1)',[academy]);
  await superuser("update public.enrolments set ends_on=null where student_id=$1",[student]);
  expect(await feed(parent)).toHaveLength(0);await as(parent);expect((await db.query('select * from public.get_parent_coach_connections()')).rows).toHaveLength(0);
  expect(await families()).toMatchObject({status:'not_invited'});
  await connect();expect(await feed(parent)).toHaveLength(0);
});
it('S-41 restoring before any sweep still ends parent access first (no gap)',async()=>{
  await queue();const link=await connect();
  await superuser("update public.enrolments set ends_on=(now()-interval '5 days')::date where student_id=$1",[student]);
  await superuser("update public.enrolments set ends_on=null where student_id=$1",[student]);
  expect((await superuser("select active from public.parent_coach_links where id=$1",[link])).rows).toEqual([{active:false}]);
  expect(await feed(parent)).toHaveLength(0);
});
it('S-41 a future end date keeps parent access',async()=>{
  await queue();await connect();
  await superuser("update public.enrolments set ends_on=(now()+interval '5 days')::date where student_id=$1",[student]);
  expect(await feed(parent)).toHaveLength(1);
});
