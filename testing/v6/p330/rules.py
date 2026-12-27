"""P330: 13709, 13546, 13547, 13748, 6207 in a plain local Postgres (database qa, every SQL file), each call as that person. Not the login service: sessions are rows made here. PYTHONPATH=testing/v6/p321 python3 testing/v6/p330/rules.py"""
import sys, threading; sys.dont_write_bytecode=True
from db import *
def say(*a): print(*a)
want=set(sys.argv[1:]) or {'13709','13546','13547','13748','6207'}
q=lambda s: s.replace("'","''")
if '13709' in want:
    o=person('Meera'); a=academy(o); mine=batch(a,'Weekend'); other=batch(a,'Evening')
    COMMON='Aarav Vivaan Aditya Vihaan Arjun Reyansh Ayaan Krishna Ishaan Rudra Ananya Diya Pari Saanvi Aadhya Kiara Myra Anika Navya Riya Kabir Zoya Zarina Farhan Tanvi Sana Rohan Meera Dev Nisha Aisha Imran Kavya Lakshmi Manoj Neel Omkar Pooja Rahul Sneha'.split()
    for n in COMMON: kid(a,n+' Shaikh',other)
    for n in ('Gauri Sen','Harsh Rao'): kid(a,n,mine)
    c=coach_in(o,a,mine); say('13709 the coach sees:',run('select name from public.students',c)[1])
    ask=lambda t,u=c,b=mine: run(f"select public.v6_words_to_ask('{b}',null,'{q(t)}')",u)
    got=set(); stop=None; calls=0
    say('13709 own child asked 5 times:',[ask('Gauriqz') for _ in range(5)])
    for i in range(0,40,4):
        r=ask(' '.join(x+'qz' for x in COMMON[i:i+4])); calls+=1
        if not r[0]: stop=(calls,r[1]); break
        if r[1] and r[1][0][0]: got|=set(r[1][0][0].strip('{}').split(',')) - {''}
        say('   ',COMMON[i:i+4],'->',r)
    say(f'13709 {len(COMMON)} children of another class, one guess each: {len(got)} told; stopped at',stop)
    r=[ask(x) for x in ('Gauri sang well','We paint a river','Nishaqz','Zebraqz')]; say('13709 after the limit: own child, plain words, another class, nobody:',r)
    must(run(f"update coach_private.name_questions set asked_at=asked_at-interval '23 hours' where user_id='{c}'")); say('13709 23 hours later:',ask('Nishaqz'))
    must(run(f"update coach_private.name_questions set asked_at=asked_at-interval '2 hours' where user_id='{c}'")); say('13709 25 hours later:',ask('Nishaqz'))
    say('13709 owner, 40 names in ten calls:',sum(1 for i in range(0,40,4) if ask(' '.join(x+'qz' for x in COMMON[i:i+4]),o)[0]),'answered')
    c2=coach_in(o,a,mine,'Sunil'); say('13709 a second coach of the academy begins anew:',ask('Aaravqz',c2)); far=[ask(' '.join(x+'qz' for x in COMMON[i:i+6]),c2) for i in (0,6)]; say('13709 six in one call:',far)
    # The doors that refuse a note: does a refusal still answer a guess after the limit?
    say('13709 a class message with a name of another class, after the limit:',run(f"select public.send_batch_announcement('{mine}','Nisha is in the hall','{nid()}')",c),'| harmless:',run(f"select public.send_batch_announcement('{mine}','Bring a towel','{nid()}')",c))
if '13547' in want:
    o=person('Asha'); a=academy(o); b=batch(a,'Beginners'); k=kid(a,'Mira Rao',b); c=coach_in(o,a,b); adm=coach_in(o,a,b,'Anita'); must(run(f"update public.academy_staff set role='admin' where user_id='{adm}'"))
    row=lambda u: must(run(f"select id,role,batch_ids from public.academy_staff where user_id='{u}' and revoked_at is null"))
    sid=row(c)[0][0]; sees=lambda: {t:run(f"select count(*) from public.{t}",c)[1] for t in ('students','batches','enrolments','class_sessions','observations')}
    must(run(f"insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) values('{a}','{b}',now()+interval '1 day',now()+interval '1 day 1 hour')"))
    say('13547 before:',row(c),sees())
    for who,u in (('admin',adm),('the coach',c)): say(f'13547 {who} tries:',run(f"select public.set_staff_role('{sid}','coach','{{}}')",u))
    say('13547 null list:',run(f"select public.set_staff_role('{sid}','coach',null)",o)); say('13547 owner, no class:',run(f"select public.set_staff_role('{sid}','coach','{{}}')",o),row(c),sees())
    say('13547 coach writes now:',run(f"select public.send_batch_announcement('{b}','Bring a towel','{nid()}')",c),run(f"select public.v6_words_to_ask('{b}',null,'Mira')",c))
    say('13547 given again:',run(f"select public.set_staff_role('{sid}','coach',array['{b}']::uuid[])",o),row(c),sees())
    sid2=row(adm)[0][0]; say('13547 admin to coach without a class:',run(f"select public.set_staff_role('{sid2}','coach','{{}}')",o),row(adm))
if '13546' in want:
    o=person('Nita'); a=academy(o); must(run(f"insert into public.coach_profile(user_id,gender,expertise) values('{o}','F','{{drawing}}') on conflict do nothing"))
    for n,g,h in (('Kabir Rao','Kabir group',1),('Diya Sen','Diya group',1),('Tara Das','Tara group',2),('Om Test','Weekend art',3)):
        b=batch(a,g); kid(a,n,b); must(run(f"insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) select '{a}','{b}',date_trunc('hour',now())+interval '{h} day',date_trunc('hour',now())+interval '{h} day 1 hour'")); must(run(f"select public.set_batch_on_page('{b}',true,null)",o))
    say('13546 save, publish:',run("select public.save_coach_page('Drawing','We draw every week and learn colours together.','5 to 9','Mylapore','')",o)[0],run("select public.publish_coach_page()",o)[0])
    p=run(f"select public.public_coach_page_v2((select token from public.coach_pages where user_id='{o}'))")[1]; t=json.loads(p[0][0]); s=json.dumps(t)
    tm=t.get('timings') or t.get('page',{}).get('timings') or [x for x in t.values() if isinstance(x,list) and x and isinstance(x[0],dict) and 'group' in x[0]][:1]; say('13546 guest page:',tm); say('13546 a name or an id in the whole answer:',[w for w in ('Kabir','Diya','Tara',a) if w in s])
    say("13546 the coach's own preview:",json.loads(run('select public.v6_page_extra()',o)[1][0][0]).get('classes'))
if '13748' in want:
    say('13748 function lists:',run("select string_agg(p.proname,' ') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosrc like '%library_require_admin%'"))
    say('13748 admin functions that do not ask library_require_admin:',run("select string_agg(p.proname||'('||pg_get_function_identity_arguments(p.oid)||')',' ; ') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','coach_private') and p.prosrc like '%provider_admins%' and p.prosrc not like '%signed_in_still%'"))
    f=person('Founder'); must(run(f"insert into coach_private.provider_admins(user_id) values('{f}') on conflict do nothing")); old,new=nid(),nid(); must(run(f"insert into auth.sessions(id,user_id) values('{old}','{f}'),('{new}','{f}')"))
    def ask(sess,u=f,fn='public.library_admin_check()'):
        cl=json.dumps({'sub':u,'role':'authenticated',**({'session_id':sess} if sess else {})}); return run(f"set request.jwt.claim.sub='{u}'; set request.jwt.claims='{cl}'; set role authenticated; select {fn}")
    say('13748 both before:',ask(old),ask(new)); must(run(f"delete from auth.sessions where id='{old}'")); say('13748 old key after the new password:',ask(old),'| new sign-in:',ask(new))
    stranger=person('Stranger'); ss=nid(); must(run(f"insert into auth.sessions(id,user_id) values('{ss}','{stranger}')")); say('13748 a stranger:',ask(ss,stranger),'| founder with the session of another:',ask(ss)); must(run(f"update auth.sessions set not_after=now()-interval '1 minute' where id='{new}'")); say('13748 a sign-in that ended by time:',ask(new))
if '6207' in want:
    def both(sqls,u):
        out=[None]*len(sqls); g=threading.Barrier(len(sqls))
        def go(i): g.wait(); out[i]=run(sqls[i],u[i])
        t=[threading.Thread(target=go,args=(i,)) for i in range(len(sqls))]; [x.start() for x in t]; [x.join() for x in t]; return out
    for name,mk in (('V6 door',lambda b,m:f"select public.send_batch_announcement('{b}','{m}','{nid()}')"),('earlier door',lambda b,m:f"select public.post_batch_announcement('{b}','{m}')")):
        two=0; ans=[]
        for r in range(10):
            o=person('Asha'); a=academy(o); b=batch(a,f'B{r}'); k=kid(a,'Mira Rao',b); c=coach_in(o,a,b)
            p=person('Parent'); must(run(f"insert into public.parent_families(id,owner_id,name,parent_name,timezone) values('{(fam:=nid())}','{p}','Fam','Farida','Asia/Kolkata'); insert into public.family_children(id,family_id,name,color) values('{(fc:=nid())}','{fam}','Mira','sun')"))
            code=must(run(f"select public.issue_parent_link_invite(target_academy=>'{a}',target_student=>'{k}',guardian_email=>'p321-{p[:8]}@example.test')",o))[0][0]; req=must(run(f"select public.claim_parent_link(invite_code=>'{code}',target_child=>'{fc}')",p))[0][0]; must(run(f"select public.review_parent_connection_request(target_request=>'{req}',approve=>true)",o))
            ans=both([mk(b,'Please bring crayons'),mk(b,'Please bring crayons')],[o,o if r%2 else c]); n=int(must(run(f"select count(*) from public.batch_announcements where batch_id='{b}'"))[0][0]); two+=n!=1
        say(f'6207 {name}: rounds with other than one message: {two} of 10; last answers',ans)
    say('6207 other words at one moment:',both([mk2 for mk2 in (f"select public.send_batch_announcement('{b}','One','{nid()}')",f"select public.send_batch_announcement('{b}','Two','{nid()}')")],[o,o]))
    must(run(f"update public.batch_announcements set created_at=created_at-interval '61 seconds' where batch_id='{b}'")); say('6207 the same words after a minute:',run(f"select public.send_batch_announcement('{b}','Two','{nid()}')",o))
    b2=batch(a,'Second'); say('6207 another class, the same words:',both([f"select public.send_batch_announcement('{x}','Hall closed','{nid()}')" for x in (b,b2)],[o,o]))
