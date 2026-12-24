"""Lane RTF 2 and 3: teaching plan steps that name a child; what a guest may read. Local services only."""
import rtf_kit as K
from rtf_kit import *
K.S=S
A=coach('c2','Ananya Rao'); bs=[batch(A,'Beginners')]
KIDS=['Rhythm Shah','Star','Rose Dsouza','Joy Fernandes','Will Pinto','May Thomas','Zoë Khan','Kabir Rao','मीरा']
for n in KIDS: kid(A,n,bs)
mk=lambda name='Colour play',when='Weeks 1 to 4',acts=('Two colours make a third',),signs=('Mixes a colour',): [{'name':name,'when':when,'acts':list(acts),'signs':list(signs)}]
def pub(st,f='publish_teaching_path',**x): return A.rpc(f,target_batch=bs[0],new_stages=st,**x)
say('== 2 plan steps, children:',', '.join(KIDS))
def one(l,st,bad,**x):
    r=pub(st,**x); ok=(r[0]>=300)==bad; named=any(k.split()[0].lower() in str(r[1]).lower() for k in ('Rhythm','Rose','Zoë','Kabir','मीरा')) if r[0]>=300 else False
    say('ok ' if ok else 'BAD',l,r[0],(r[1] or {}).get('message') if isinstance(r[1],dict) else r[1],'NAMES CHILD IN REFUSAL' if named else '')
for l,st,bad in [('course words',mk(),False),('Kabir in an act',mk(acts=['Kabir leads the warm-up']),True),('Zoe without dots in a sign',mk(signs=['Zoe can sing']),True),('name of stage',mk(name='Kabir week'),True),('the when line',mk(when='When Kabir is ready'),True),('मीरा',mk(acts=['मीरा के साथ गाना']),True),('Rose own words',mk(acts=['Rose shows the turn']),True),('Star own words',mk(acts=['Star shows the jump']),True),
 ('May sentence start',mk(acts=['May shows the jump']),True),('lower-case may, will',mk(acts=['They may try it; it will be slow']),False),('lower-case rhythm in own words',mk(acts=['Keep a steady rhythm']),True),('course line with Rhythm',mk(name='Listening and rhythm',acts=['Serve with rhythm','Read a rhythm']),False),('course line + own line with name',mk(acts=['Serve with rhythm','Kabir serves']),True),('course line with a name glued on',mk(acts=['Serve with rhythm Kabir']),True),('no name',mk(acts=['Paint two blue kites']),False)]: one(l,st,bad)
r=pub(mk(acts=['Kabir leads the warm-up']),f='publish_teaching_path_versioned',new_curriculum_version=1); say('ok ' if r[0]>=300 else 'BAD','the other way of sharing',r[0],(r[1] or {}).get('message') if isinstance(r[1],dict) else r[1])
r=pub(mk(acts=['Kabir leads'],)+[],); d=A.rpc('save_teaching_path_draft',target_batch=bs[0],draft_stages=mk(acts=['Kabir leads']),draft_source='x'); say('a private draft with a name (coach only)',d[0])
L=[l.strip() for l in sql("select unnest(coach_private.course_lines())")[0:]] if False else [x[0] for x in sql('select unnest(coach_private.course_lines())')]
bad=[]
for i in range(0,len(L),6):
    r=pub(mk(name=L[i][:60],acts=[x for x in L[i:i+6]],signs=['Mixes a colour']))
    if r[0]>=300: bad.append((L[i:i+6],r[1].get('message')))
say('course lines in the list',len(L),'refused groups',len(bad),bad[:5])
P=parent(A,[(sql(f"select id from students where academy_id='{A.ac}' and name='Kabir Rao'")[0][0],'Kabir')],'p2'); r=P.rpc('get_parent_teaching_paths'); say('parent reads plan',r[0],json.dumps(r[1],ensure_ascii=False)[:300]); say('parent reads drafts',P.rpc('get_teaching_path_draft',target_batch=bs[0]),P.get('batch_teaching_paths')[:2])
b3=batch(A,'Kabir special'); must(A.rpc('add_batch_students',target_academy=A.ac,target_batch=b3,student_ids=[sql(f"select id from students where academy_id='{A.ac}' and name='Star'")[0][0]])); 
Q=parent(A,[(sql(f"select id from students where academy_id='{A.ac}' and name='Star'")[0][0],'Star')],'q2'); say('plan in a class named after a child',A.rpc('publish_teaching_path',target_batch=b3,new_stages=mk())[0],[x['batch_name'] for x in Q.rpc('get_parent_teaching_paths')[1]])
# a child who left
sk=sql(f"select id from students where academy_id='{A.ac}' and name='Kabir Rao'")[0][0]; print(A.rpc('set_student_archived',target_academy=A.ac,target_student=sk)[0])
sql(f"update students set archived_at=now() where id='{sk}'"); say('Kabir has left. plan naming him:',pub(mk(acts=['Kabir leads the warm-up'])),'| message naming him:',A.rpc('send_batch_announcement',target_batch=bs[0],message='Kabir was great today',key_in=nid()))
# 3 guest
g=Anon(); say('== 3 guest'); C=coach('g','Asha Verma'); cb=batch(C,'Kabir and Mira 5pm'); hid=batch(C,'HIDDENCLASS Seniors'); hi=batch(C,'कबीरकी कक्षा'); an=batch(C,'Annemarie group'); mk2=batch(C,'MiraKabir')
for n in ['Kabir Rao','Mira Sen','कबीर','Anne-Marie Roy']: kid(C,n,[cb,hid])
for b in (cb,hi,an,mk2): sql(f"update batches set show_on_page=true where id='{b}'")
for i,b in enumerate((cb,hid,hi,an,mk2)): cls(C,b,f'{i+1} days')
say('draft',C.rpc('ensure_coach_page_draft',p_activity='Drawing',p_about='OLDWORDS about our patient drawing lessons',p_age_group='6 to 10',p_area='Indiranagar, SECONDPLACE',p_price_note='₹1,200 a month')); r=C.rpc('save_coach_page_v2',p={'activity':'Drawing','about':'OLDWORDS about','age_group':'6 to 10','area':'Indiranagar, SECONDPLACE','price_note':'₹1,200 a month','experience':'OLDWORDS experience','qualifications':'OLDWORDS diploma','philosophy':'OLDWORDS play first','teaching_modes':['home','online'],'programmes':[{'name':'OLDWORDS camp','outcomes':['OLDWORDS outcome']}],'contact_channels':['whatsapp']}); say('save',r[0],json.dumps(r[1])[:500])
r=C.rpc('publish_coach_page'); say('publish',r[0],json.dumps(r[1],ensure_ascii=False)[:900])
sql(f"update coach_page_snapshots set about='OLDWORDS about',philosophy='OLDWORDS play first',photo_path='folder/SECRETPHOTO.jpg',theme_key='kathak',contact_channels='{{whatsapp}}' where user_id='{C.id}'")
sql(f"insert into coach_faq_published(user_id,intent,answer) values('{C.id}','fees','OLDWORDS fee answer') on conflict do nothing")
tok=sql(f"select token from coach_pages where user_id='{C.id}'")[0][0]
fs=[('public_coach_page_v2','p_ref'),('v6_page_extra','p_ref'),('get_shared_coach_faq_by_ref','p_ref'),('get_page_batches_by_ref','p_ref'),('get_shared_coach_page','p_token'),('get_shared_coach_faq','p_token'),('get_shared_page_batches','p_token')]
def allg(l,ref,full=True):
    for f,k in fs:
        r=g.rpc(f,**{k:ref}); say(l,f,r[0],json.dumps(r[1],ensure_ascii=False)[:1100] if full else json.dumps(r[1],ensure_ascii=False)[:80])
allg('published',tok)
say('a signed-in stranger reads the same:',[(f,P.rpc(f,**{k:tok})[1]==g.rpc(f,**{k:tok})[1]) for f,k in fs])
rows=[]
for t in [x[0] for x in sql("select relname from pg_class where relnamespace='public'::regnamespace and relkind in('r','v','m') order by 1")]:
    s,d=g.get(t,'select=*&limit=3'); rows.append((t,s,len(d) if isinstance(d,list) else 0))
say('tables asked as a guest',len(rows),'answered',[r for r in rows if r[1]<300],'others',sorted({r[1] for r in rows if r[1]>=300}))
fns=[x[0] for x in sql("select distinct proname from pg_proc where pronamespace='public'::regnamespace and prorettype<>'trigger'::regtype")]; open_=[]
for f in fns:
    s,d=g.rpc(f)
    if s not in(401,404): open_.append((f,s,str(d)[:80]))
say('functions asked as a guest without arguments',len(fns),'not refused:',open_)
allg('wrong link','a'*64,False); allg('coach id as link',C.id,False); allg('empty','',False); allg('sql in link',"' or 1=1 --",False)
say('writes by a guest',[ (t,http('PATCH',f'/rest/v1/{t}?user_id=eq.{C.id}',None,{'user_id':C.id})[0]) for t in('coach_pages','coach_page_snapshots','coach_look','coach_faq_published')])
# a child who joins after publishing
sql(f"update coach_page_snapshots set price_note=price_note where true and user_id='{C.id}'"); kid(C,'Diploma Das',[cb]); say('child joins later whose name is in a published word:',json.dumps(g.rpc('public_coach_page_v2',p_ref=tok)[1],ensure_ascii=False)[:500])
C.rpc('unpublish_coach_page'); allg('unpublished',tok,False); must(C.rpc('publish_coach_page')); t2=sql(f"select token from coach_pages where user_id='{C.id}'")[0][0]; say('new address differs',t2!=tok); allg('old link after publishing again',tok,False)
say('photo rules',sql("select policyname||' '||cmd||' '||roles::text||' '||coalesce(qual,'') from pg_policies where schemaname='storage' and policyname ~ 'photo'"))
sql(f"update coach_pages set status='shared' where user_id='{C.id}'"); json.dump({'g':C.email,'tok':t2,'plan':A.email,'planp':P.email},open(D+'s2.json','w')); open(D+'api2.txt','w').write('\n'.join(OUT))
