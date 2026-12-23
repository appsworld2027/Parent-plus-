"""W7 PRIV (d): two academies, a removed coach, a guest and a parent against every public table and every function the V6 waves added."""
import sys, time
from priv_api import *
OUT=[]; 
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t[:400])
S=format(int(time.time()),'x')
def coach(n,name):
    u=U(f'priv-{n}{S}@example.test',True); must(u.rpc('save_coach_profile',p_gender='F',p_expertise=['drawing'],p_phone='',p_class_name='',p_lat=None,p_lng=None))
    a=must(u.rpc('create_academy',academy_name=f'{name} {S}',owner_name=name)); u.ac=(a[0] if isinstance(a,list) else a)['id']; must(u.rpc('coach_onboarding_set',p_step='launchpad')); return u
A=coach('ma','Asha Verma'); B=coach('mb','Bela Rao'); R=coach('mr','Rohan Das'); C2=coach('mc','Chitra Nair')
def kid(o,name,batches):
    i=nid(); must(o.rpc('save_student',target_academy=o.ac,target_student=i,student_name=name,age_years=8,guardian_name='G '+name,guardian_email='',guardian_phone='+919800000001',batch_ids=batches)); return i
def batch(o,name):
    i=nid(); must(http('POST','/rest/v1/batches',o.tok,{'id':i,'academy_id':o.ac,'name':name,'show_on_page':False})); return i
def cls(o,b,start,mins=60):
    r=sql(f"insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values(gen_random_uuid(),'{o.ac}','{b}',date_trunc('minute',now())+interval '{start}',date_trunc('minute',now())+interval '{start}'+interval '{mins} min','scheduled') returning id"); return r[0][0]
A.b=batch(A,'Beginners'); A.b2=batch(A,'Advanced'); B.b=batch(B,'B class')
A.k=kid(A,'Mira Sen',[A.b]); A.k2=kid(A,'Om Patil',[A.b]); A.k3=kid(A,'Tara Zed',[A.b2]); B.k=kid(B,'Ved Lal',[B.b])
A.s=cls(A,A.b,'-10 min'); A.s2=cls(A,A.b,'1 day'); A.s3=cls(A,A.b2,'2 days'); B.s=cls(B,B.b,'-10 min')
def staff(o,u,b):
    inv=must(o.rpc('create_coach_invite',target_academy=o.ac,batch_id_in=b)); u.inv=inv.get('token') or inv.get('invite_token'); must(u.rpc('v6_accept_invite',p_token=u.inv)); return must(o.rpc('list_staff',target_academy=o.ac))
def parent(o,k,n):
    p=U(f'priv-{n}{S}@example.test',True); code=must(o.rpc('issue_parent_link_invite',target_academy=o.ac,target_student=k,guardian_email=p.email)); p.fam=nid(); p.child=nid()
    must(http('POST','/rest/v1/parent_families',p.tok,{'id':p.fam,'owner_id':p.id,'name':'Fam','parent_name':'Parent '+n,'timezone':'Asia/Kolkata'})); must(http('POST','/rest/v1/family_children',p.tok,{'id':p.child,'family_id':p.fam,'name':'Child '+n,'color':'sun'}))
    req=must(p.rpc('claim_parent_link',invite_code=code,target_child=p.child)); p.link=must(o.rpc('review_parent_connection_request',target_request=req,approve=True)); return p
staff(A,R,A.b); staff(A,C2,A.b2)
row=sql(f"select id from academy_staff where academy_id='{A.ac}' and user_id='{R.id}' and revoked_at is null")[0][0]
A.staff=sql(f"select id from academy_staff where academy_id='{A.ac}' and user_id='{C2.id}' and revoked_at is null")[0][0]
P=parent(A,A.k,'pm'); Q=parent(A,A.k2,'po')
must(R.rpc('v6_ask_role_change',p_token=R.inv)); must(C2.rpc('v6_ask_role_change',p_token=C2.inv))
# data in the tables the V6 waves added
must(A.rpc('start_class',target_session=A.s)); obs=nid()
def fb(o,kids,note,batch_id,aud,oid,status='recorded'): return o.rpc('save_observation',target_academy=A.ac,target_observation=oid,expected_revision=0,target_batch=batch_id,target_session=None,audience_kind=aud,recipient_ids=kids,note_text=note,desired_status=status)
def q(o,kids,oid,rev=1): return o.rpc('queue_parent_feedback',target_academy=A.ac,target_observation=oid,expected_revision=rev,target_request=oid,selected_students=kids,selected_media=[])
must(fb(A,[A.k],'Mira mixed three greens.',A.b,'student',obs)); H=must(q(A,[A.k],obs))[0]; must(A.rpc('v6_save_feedback_facts',target_observation=obs,seen_skills=['Focus'],reached_milestone='First still life'))
dr=nid(); must(fb(A,[A.k],'DRAFT Mira secret',A.b,'student',dr,'draft'))
must(A.rpc('save_teaching_path_draft',target_batch=A.b,draft_stages=[],draft_source='x')); must(http('POST','/rest/v1/coach_look',A.tok,{'user_id':A.id}))
must(A.rpc('academy_set_discovery',p_discoverable=True,p_area=f'Zone {S}')); nm=sql(f"select name,area from academies where id='{A.ac}'")[0]
say('link request by B:',B.rpc('request_academy_link',p_name=nm[0],p_area=nm[1]))
must(A.rpc('send_batch_announcement',target_batch=A.b,message='Bring a water bottle',key_in=nid()))
sql(f"insert into week_voice_uses(academy_id,user_id) values('{A.ac}','{A.id}')")
must(A.rpc('revoke_staff_role',target_id=row))
LR=sql(f"select id from academy_link_requests where academy_id='{A.ac}'")[0][0]; RR=sql(f"select id from coach_role_requests where academy_id='{A.ac}' and coach_user_id='{C2.id}'")[0][0]
MINE={x for x in [A.ac,A.id,A.b,A.b2,A.k,A.k2,A.k3,A.s,A.s2,A.s3,A.staff,obs,dr,H,P.link,Q.link,P.id,Q.id,P.fam,Q.fam,P.child,Q.child,LR,RR,C2.id]}
tables=[r[0] for r in sql("select relname from pg_class where relnamespace='public'::regnamespace and relkind in ('r','v') order by 1")]
cols={}
for t,c in sql("select table_name,column_name from information_schema.columns where table_schema='public'"): cols.setdefault(t,[]).append(c)
own_cols=['academy_id','user_id','coach_user_id','owner_id','coach_id']
def where(t):
    w=[f"{c}='{A.ac}'" for c in cols[t] if c=='academy_id']+[f"{c}='{A.id}'" for c in cols[t] if c in own_cols[1:]]+([f"id='{A.ac}'"] if t=='academies' else [])+([f"id='{A.id}'"] if t=='profiles' else [])+([f"family_id in ('{P.fam}','{Q.fam}')"] if 'family_id' in cols[t] else [])
    return ' or '.join(w)
filled={t:int(sql(f'select count(*) from public.{t} where {where(t)}')[0][0]) if where(t) else None for t in tables}
def digest(): return {t:sql(f"select coalesce(md5(string_agg(x::text,'|' order by x::text)),'') from public.{t} x where {where(t)}")[0][0] for t in tables if where(t) and filled[t]}
before=digest()
allowed={ # what a connected parent or a searcher may legitimately see
 'Parent P':{P.id,P.fam,P.child,P.link,H,obs}, 'Coach B':set(),'Removed coach R':set(),'Guest':set()}
who={'Coach B':B,'Removed coach R':R,'Guest':Anon(),'Parent P':P}
say('== TABLE READS (every table; rows holding any id of academy A)')
for n,u in who.items():
    leaks=[];denied=0
    for t in tables:
        s,d=u.get(t,'select=*&limit=2000')
        if s>=400: denied+=1; continue
        if not isinstance(d,list): leaks.append((t,s,d)); continue
        for x in d:
            hit={i for i in MINE if i in json.dumps(x)}
            if hit: leaks.append((t,sorted(k for k in x if any(i in json.dumps(x[k]) for i in hit)),json.dumps(x)[:260]))
    say(f'{n}: {len(tables)} tables, {denied} refused outright, rows holding an id of A: {len(leaks)}')
    for l in leaks: say('   ',*l)
say('== filled for A:',{t:c for t,c in filled.items() if c}); say('== not filled (reads prove less):',[t for t,c in filled.items() if not c])
say('== DIRECT WRITES with ids of A')
samples={t:(sql(f"select to_jsonb(x) from public.{t} x where {where(t)} limit 1") or [[None]])[0] for t in tables if where(t) and filled[t]}
for n,u in who.items():
    ok=[];tally={}
    for t in samples:
        r=json.loads('\t'.join(samples[t])); 
        for m,path,body in (('POST',t,r),('PATCH',f'{t}?'+('academy_id=eq.'+A.ac if 'academy_id' in cols[t] else 'user_id=eq.'+A.id if 'user_id' in cols[t] else 'id=eq.'+str(r.get('id'))),{next((c for c in ('name','note','body','updated_at','created_at','display_name') if c in cols[t]),cols[t][0]):r.get(next((c for c in ('name','note','body','updated_at','created_at','display_name') if c in cols[t]),cols[t][0]))}),('DELETE',f'{t}?'+('academy_id=eq.'+A.ac if 'academy_id' in cols[t] else 'user_id=eq.'+A.id if 'user_id' in cols[t] else 'id=eq.'+str(r.get('id'))),None)):
            s,d=http(m,'/rest/v1/'+path,u.tok,body,{'prefer':'return=representation'}); tally[(m,s)]=tally.get((m,s),0)+1
            if s<300 and d: ok.append((m,t,s,json.dumps(d)[:200]))
    say(n,{f'{m} {s}':c for (m,s),c in sorted(tally.items())},'took effect:',ok)
now=digest(); say('rows of A changed by direct writes:',[t for t in before if before[t]!=now[t]])
say('== FUNCTIONS with ids of A')
oid=nid()
CALLS=[('v6_invite_state',dict(p_token=C2.inv)),('v6_accept_invite',dict(p_token=C2.inv)),('v6_invited_step',dict(p_token=C2.inv,p_step='done')),('v6_invited_classes',dict(p_token=C2.inv)),('v6_ask_role_change',dict(p_token=C2.inv)),('v6_role_requests',dict(p_academy=A.ac)),('v6_role_request_seen',dict(p_request=RR)),
('invite_preview',dict(p_token=C2.inv)),('list_academy_link_requests',dict(target_academy=A.ac)),('decide_academy_link_request',dict(target_request=LR,p_approve=True)),('my_academy_link_requests',{}),('reserve_week_voice',dict(p_academy=A.ac,p_user=A.id)),
('start_class',dict(target_session=A.s)),('end_class',dict(target_session=A.s)),('move_class',dict(target_session=A.s2,begins_at='2027-01-05T10:00:00Z',finishes_at='2027-01-05T11:00:00Z')),('cancel_class',dict(target_session=A.s2,reason='not yours')),('mark_class_notice_sent',dict(target_session=A.s2)),
('v6_save_feedback_facts',dict(target_observation=obs,seen_skills=['x'],reached_milestone='x')),('queue_parent_feedback',dict(target_academy=A.ac,target_observation=dr,expected_revision=1,target_request=nid(),selected_students=[A.k],selected_media=[])),
('save_observation',dict(target_academy=A.ac,target_observation=oid,expected_revision=0,target_batch=A.b,target_session=None,audience_kind='student',recipient_ids=[A.k],note_text='x',desired_status='recorded')),
('v6_academy_members',dict(p_academy=A.ac)),('set_staff_role',dict(target_id=A.staff,role_in='admin',batches_in=[])),('grant_staff_role',dict(target_academy=A.ac,email_in=B.email,role_in='admin',batches_in=[])),('grant_assistant',dict(target_academy=A.ac,assistant_email=B.email,batch_ids=[A.b])),
('get_teaching_path_draft',dict(target_batch=A.b)),('save_teaching_path_draft',dict(target_batch=A.b,draft_stages=[],draft_source='h')),('clear_teaching_path_draft',dict(target_batch=A.b)),
('library_admin_check',{}),('library_copy_list',{}),('library_copy_history',{}),('library_copy_publish',dict(p_note='x')),('library_copy_restore',dict(p_version=1)),('library_copy_save',dict(p_id='app|x',p_options=['a'],p_live=1,p_seen=None)),('library_copy_sync',dict(rows=[])),
('send_batch_announcement',dict(target_batch=A.b,message='x',key_in=nid())),('announcement_audience',dict(target_batch=A.b)),('set_batch_on_page',dict(p_batch=A.b,p_show=True,p_seats=None)),('list_staff',dict(target_academy=A.ac)),('get_coach_families',dict(target_academy=A.ac)),('issue_parent_link_invite',dict(target_academy=A.ac,target_student=A.k3,guardian_email='x@example.test')),('get_coach_parent_requests',dict(target_academy=A.ac)),('v6_page_extra',dict(p_ref=A.id)),('coach_home_ready',{}),('coach_onboarding_get',{}),('get_parent_announcements',{}),('get_parent_coach_connections',{})]
for f,a in CALLS:
    r=[]
    for n,u in who.items():
        s,d=u.rpc(f,**a); r.append(f"{n}: {s} {json.dumps(d,ensure_ascii=False)[:170]}")
    say(f,'\n     '+'\n     '.join(r))
now=digest(); say('rows of A changed by functions:',[t for t in before if before[t]!=now[t]])
say('== Coach C2 (still in A, class Advanced only) reads'); 
for t in ('students','observations','class_runs','feedback_facts','parent_feedback_handoffs','class_sessions','student_contacts','batches','fee_invoices','visitor_requests'): s,d=C2.get(t); say('  ',t,s,len(d) if isinstance(d,list) else d,[x for x in (d if isinstance(d,list) else []) if A.k in json.dumps(x) or A.k2 in json.dumps(x)][:1])
json.dump({k:{a:b for a,b in v.__dict__.items() if isinstance(b,str)} for k,v in dict(A=A,B=B,R=R,C2=C2,P=P,Q=Q).items()}|{'obs':obs,'dr':dr,'H':H},open('/tmp/claude-0/s/088294314898/scratchpad/shots/priv-matrix.json','w'))
open('/tmp/claude-0/s/088294314898/scratchpad/priv-matrix.txt','w').write('\n'.join(OUT))
