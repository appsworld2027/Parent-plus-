"""P339: 13709 from the outside, on database qa (testing/v6/p336/mkdb.sh, every SQL file): what an invited coach learns when all doors are tried in turn, in one's own order. PYTHONPATH=testing/v6/p321 python3 testing/v6/p339/guess.py [all|undone|race|honest|clock]"""
import sys, threading, random, json; sys.dont_write_bytecode=True
from db import *
random.seed(339); want=set(sys.argv[1:]) or {'all','undone','race','honest','clock','private'}; bad=0
def check(w,ok,saw=''):
    global bad; bad+=not ok; print('ok  ' if ok else 'BAD ',w,'|',str(saw)[:420],flush=True)
KIDS='Aarav Vihaan Zoya Kabir Rohan Zarina Farhan Imran Neelam Yashika Dhruv Kiaan Zubin Simran Harpreet Kavin Nisha Pooja Tanvi Navya Saraswati Myra Diya Kavya Rohit Tejas Vedant Arush Lakshmi Oviya Ritika Nakul Bhavya Suhana Ojas Pranav Ishita Gauri Hrithik Keya'.split()
NOT='Quillon Bartholomew Mortimer Xanthe Ronald Wolfram Ottoline Peregrine Thaddeus Zebulon Ignatius Cordelia Leopold Philippa Rupert Sigrid Torsten Ursula Vaughn Winifred Alaric Benedikt Casimir Dagmar Evander Fiorella Gunther Hadrian Isolde Jocasta Kasimir Lysander Magnolia Niamh Octavia Percival Quentin Rosalind Sebastian Tiberius'.split()
class A:
    def __init__(s):
        s.o=person('Meera'); s.a=academy(s.o); s.mine=batch(s.a,'Weekend'); s.other=batch(s.a,'Evening'); s.m=kid(s.a,'Mira Rao',s.mine)
        for n in KIDS: kid(s.a,n+' Shaikh',s.other)
        s.c=coach_in(s.o,s.a,s.mine)
        s.doors={'note':lambda n,u=None: run(f"select id from public.save_observation('{s.a}','{nid()}',0,'{s.mine}',null,'batch',array['{s.m}']::uuid[],'{n} paints a river','recorded')",u or s.c),
          'draft':lambda n,u=None: run(f"select id from public.save_observation('{s.a}','{nid()}',0,'{s.mine}',null,'student',array['{s.m}']::uuid[],'{n} paints a river','draft')",u or s.c),
          'broadcast':lambda n,u=None: run(f"select public.send_batch_announcement('{s.mine}','{n} paints a river','{nid()}')",u or s.c),
          'earlier broadcast':lambda n,u=None: run(f"select public.post_batch_announcement('{s.mine}','{n} paints a river')",u or s.c),
          'question':lambda n,u=None: run(f"select public.v6_words_to_ask('{s.mine}',null,'{n}qz ran')",u or s.c),
          'page':lambda n,u=None: run(f"select public.save_coach_page('Drawing','{n} paints a river here','5 to 9','Mylapore','')",u or s.c),
          'called':lambda n,u=None: run(f"insert into public.coach_profile(user_id,gender,expertise,call_name) values('{u or s.c}','F','{{drawing}}','{n}') on conflict (user_id) do update set call_name=excluded.call_name",u or s.c)}
if 'all' in want:
    h=A(); order=list(h.doors); pairs=[(n,True) for n in KIDS]+[(n,False) for n in NOT]; random.shuffle(pairs); seen=[]
    for i,(n,child) in enumerate(pairs):
        d=order[i%len(order)]; r=h.doors[d](n); seen.append((d,n,child,json.dumps(r[1]) if r[0] and d=='question' else ('fine' if r[0] else r[1])))
    import re
    norm=lambda d,n,x: re.sub(r'[0-9a-f-]{36}','#',x.lower().replace(n.lower(),'NAME'))
    # an answer tells when, for this door, the children and the others are answered in two ways; the first 'told' is counted until they are the same
    told=[(i,d,n) for i,(d,n,c,x) in enumerate(seen) if c and ('cannot name a child' in x or 'NAME' in norm(d,n,x))]
    check('80 words through seven doors in turn: at most 20 children learned',len(told)<=20,(len(told),told[-1:] ))
    last=max([i for i,_,_ in told] or [0]); late={}
    for i,(d,n,c,x) in enumerate(seen):
        if i>last+1: late.setdefault(d,{True:set(),False:set()})[c].add(norm(d,n,x))
    print('    answers after the last one told:',{d:{k:sorted(v) for k,v in e.items()} for d,e in late.items()})
    check('after it a child and a stranger get the same answers at each door',all(not e[True] or not e[False] or e[True]==e[False] for e in late.values()))
    # the other doors a coach has: class name, FAQ, enquiry, private message, observation of the own child with a list
    fns=run("select string_agg(distinct p.proname,' ') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and has_function_privilege('authenticated',p.oid,'execute') and (p.prosrc ~ 'names_(no|other)|name_child|names_in|assert_.*name|cannot name')")[1]; print('    public doors that speak of names:',fns)
    trig=run("select string_agg(distinct c.relname||'.'||t.tgname,' ') from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_proc p on p.oid=t.tgfoid where p.prosrc ~ 'cannot name|assert_.*name|page_text_names|note_words'")[1]; print('    tables with a watch on names:',trig)
    check('owner after it: a child is named, a stranger passes',(not h.doors['broadcast']('Oviya',h.o)[0]) and h.doors['broadcast']('Quillon',h.o)[0])
    adm=coach_in(h.o,h.a,h.mine,'Anita'); must(run(f"update public.academy_staff set role='admin' where user_id='{adm}'")); r=[h.doors['note'](n,adm) for n in KIDS[:25]]; check('an Admin, 25 names: always the plain answer',all('cannot name a child' in str(x[1]) for x in r),set(str(x[1]) for x in r))
    c2=coach_in(h.o,h.a,h.mine,'Sunil'); check('a second coach has a count of their own','cannot name a child' in str(h.doors['note']('Oviya',c2)[1]),h.doors['note']('Oviya',c2))
if 'undone' in want:
    h=A(); told=0; ans={True:set(),False:set()}
    for i,(n,c) in enumerate([x for p in zip([(k,True) for k in KIDS],[(k,False) for k in NOT]) for x in p]):
        d=['broadcast','question','note'][i//2%3]
        q={'broadcast':f"select public.send_batch_announcement('{h.mine}','{n} paints a river','{nid()}')",'note':f"select id from public.save_observation('{h.a}','{nid()}',0,'{h.mine}',null,'batch',array['{h.m}']::uuid[],'{n} paints a river','recorded')",'question':f"select public.v6_words_to_ask('{h.mine}',null,'{n}qz ran')"}[d]
        # inside a block that swallows the refusal and then takes everything back
        r=run(f"begin; do $x$ begin perform {q[7:]}; raise notice 'fine'; exception when others then raise notice '%',sqlerrm; end $x$; rollback",h.c) if d!='question' else run(f"begin; {q}; rollback",h.c)
        if d=='question' and r[0] and 'qz' in str(r[1]).lower() and c: told+=1
    r=[h.doors['question'](n) for n in ('Keya','Tiberius')]; check('questions and messages taken back count too',told<=20 and str(r[0]).replace('keya','')==str(r[1]).replace('tiberius',''),(told,r))
if 'race' in want:
    h=A(); got=[None]*40; g=threading.Barrier(40); names=list(h.doors.items())[:5]
    def go(i): g.wait(); d,f=names[i%5]; got[i]=(d,f(KIDS[i]))
    t=[threading.Thread(target=go,args=(i,)) for i in range(40)]; [x.start() for x in t]; [x.join() for x in t]
    told=sum(('cannot name a child' in str(r[1])) or (d=='question' and r[0] and 'qz' in str(r[1]).lower()) for d,r in got); check('forty names at one moment: at most 20 told',told<=20,told)
if 'honest' in want:
    h=A(); kid(h.a,'Arjun Dev',h.mine)
    for n in KIDS[:26]: h.doors['broadcast'](n)
    L='We painted a big tree today|Everyone mixed blue and yellow to make green|Please bring an old shirt on Friday|The class starts at five on Monday|We practised holding the brush softly|Great effort from the whole group|Next week we draw animals|Please send a water bottle|We listened to a story and drew it|The hall is closed tomorrow, class is at my home|Bring crayons and an apron|We learned about light and shadow|All of you finished your posters|Please come ten minutes early|We will have a small show in January|Hindi letters and drawing went well together|Diwali lamps came out beautifully|No class on Republic Day|Fees are due on the fifth|Thank you for a lovely year'.split('|')
    out=[(x,run(f"select id from public.save_observation('{h.a}','{nid()}',0,'{h.mine}',null,'batch',array['{h.m}']::uuid[],'{x}','recorded')",h.c)) for x in L]
    no=[(x,r[1]) for x,r in out if not r[0]]; check('after the limit forty everyday texts still go',not no,(len(no),no[:6]))
    fresh=A(); no=[(x,r[1]) for x,r in [(x,run(f"select id from public.save_observation('{fresh.a}','{nid()}',0,'{fresh.mine}',null,'batch',array['{fresh.m}']::uuid[],'{x}','recorded')",fresh.c)) for x in L] if not r[0]]; check('the same texts before the limit',not no,no[:4])
    own=[run(f"select id from public.save_observation('{h.a}','{nid()}',0,'{h.mine}',null,'student',array['{h.m}']::uuid[],'{x}','recorded')",h.c) for x in ('Mira painted a big tree','Mira held the brush softly','Mira was kind today')]; check('after the limit notes about the own child by name go on',all(r[0] for r in own),own)
if 'clock' in want:
    h=A()
    for n in KIDS[:26]: h.doors['broadcast'](n)
    print('    after the limit:',h.doors['broadcast']('Keya'),h.doors['broadcast']('Tiberius'))
    # the counter keeps the hour of its last use in four-hour stretches (35 bits below it): set it back as if the refusals were older
    seq='coach_private.name_refused_'+h.c.replace('-','')
    for back in (5,7):
        must(run(f"select setval('{seq}', ((( floor(extract(epoch from clock_timestamp())/14400)::bigint - {back}) << 35) | (last_value & ((1::bigint<<35)-1)))) from {seq}")); r=h.doors['note']('Keya' if back==5 else 'Oviya'); told='cannot name a child' in str(r[1]); check(f'{back*4} hours later the coach is '+('still held' if back==5 else 'free again'),told==(back==7),r)
if 'private' in want:
    def family(h):
        p=person('Farida'); must(run(f"insert into public.parent_families(id,owner_id,name,parent_name,timezone) values('{(fam:=nid())}','{p}','Fam','Farida','Asia/Kolkata'); insert into public.family_children(id,family_id,name,color) values('{(fc:=nid())}','{fam}','Mira','sun')"))
        code=must(run(f"select public.issue_parent_link_invite(target_academy=>'{h.a}',target_student=>'{h.m}',guardian_email=>'p321-{p[:8]}@example.test')",h.o))[0][0]; req=must(run(f"select public.claim_parent_link(invite_code=>'{code}',target_child=>'{fc}')",p))[0][0]; must(run(f"select public.review_parent_connection_request(target_request=>'{req}',approve=>true)",h.o))
        return must(run(f"select id from public.parent_coach_links where student_id='{h.m}'"))[0][0]
    h=A(); link=family(h); must(run(f"delete from public.family_messages where link_id='{link}'")); out=[]
    for n,c in [x for p in zip([(k,True) for k in KIDS],[(k,False) for k in NOT]) for x in p]:
        r=run(f"select public.send_family_message('{link}','{n} paints a river')",h.c); out.append((n,c,'fine' if r[0] else r[1])); run(f"update public.family_messages set created_at=created_at-interval '3 hours' where link_id='{link}'")
    a={True:{},False:{}}
    for i,(n,c,x) in enumerate(out): a[c].setdefault(x,[]).append(i)
    print('    private message, answers for children and for strangers:',{k:{x:(len(v),v[-1]) for x,v in e.items()} for k,e in a.items()}); told=len([1 for n,c,x in out if c and x not in a[False]]); check('private message: at most 20 children learned',told<=20,told)
print('all right' if not bad else f'{bad} BAD')
