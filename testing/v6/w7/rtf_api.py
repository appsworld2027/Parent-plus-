"""Lane RTF 1: class names that name children, read with each parent's own token (raw server answers). Local services only."""
import rtf_kit as K
from rtf_kit import *
PATH=[{'name':'Colour play','when':'Weeks 1 to 4','acts':['Two colours make a third'],'signs':['Mixes a colour']}]
NAMES=['Mira and Kabir',"Om's group",'Zoë mornings','Kabir Rao 5pm','मीरा और कबीर','Beginners','Rhythm','Joyful painters']
A=coach('c','Ananya Rao'); bs={n:batch(A,n) for n in NAMES}; al=list(bs.values())
k={n:kid(A,n,al) for n in ['Mira Sen','Kabir Rao','Om Patil','Zoë Khan','Rhythm Shah','Joy Fernandes','मीरा','कबीर']}
k['Tara Sen']=kid(A,'Tara Sen',al)
P=parent(A,[(k['Mira Sen'],'Mira'),(k['Tara Sen'],'Tara')],'p'); Q=parent(A,[(k['Om Patil'],'Om')],'q')
mins=-1
for i,(n,b) in enumerate(bs.items()): cls(A,b,f'{-3*i} min')
sql(f"insert into academy_payment_settings(academy_id,upi_vpa,payee_name,updated_by) values('{A.ac}','rtf@upi','Ananya','{A.id}') on conflict do nothing")
day=sql("select (now() at time zone 'Asia/Kolkata')::date")[0][0]
en=sql(f"select e.id,s.name,b.name,b.id from enrolments e join students s on s.id=e.student_id join batches b on b.id=e.batch_id where e.academy_id='{A.ac}' and s.name in('Mira Sen','Tara Sen','Om Patil')"); inv={}
for e,s,b,_ in en:
    i=nid(); r=A.rpc('create_fee_invoice',target_academy=A.ac,target_invoice=i,target_enrolment=e,month_start=day[:8]+'01',due_date=day,expected_fee_paise=100000); inv[(s,b)]=i
    if r[0]>=300: say('invoice',r)
if en: r=A.rpc('record_manual_fee_payment',target_academy=A.ac,target_invoice=inv[('Mira Sen','Mira and Kabir')],payment_request=nid(),payment_amount=50000,payment_date=day,payment_method='cash',payment_reference=''); say('payment',r[0],str(r[1])[:150])
for n,b in bs.items():
    r=A.rpc('send_batch_announcement',target_batch=b,message='Bring crayons from home',key_in=nid()); r2=A.rpc('publish_teaching_path',target_batch=b,new_stages=PATH) if n in('Mira and Kabir','Beginners') else (0,'')
    if r[0]>=300: say('announce',n,r)
    if r2[0]>=300: say('path',r2)
def raw(p):
    a={f:p.rpc(f) for f in ('get_parent_today_signals','get_parent_announcements','get_parent_teaching_paths','list_parent_fee_invoices','list_parent_fee_receipts','get_parent_coach_connections','get_parent_connection_requests','get_parent_media_permissions','get_parent_feedback')}
    for c in p.kids: a['attendance '+c[:4]]=p.rpc('get_parent_attendance_sessions',target_child=c,target_day=day)
    for (s,b),i in inv.items(): a[f'pay {s} {b}']=p.rpc('get_fee_payment_target',target_invoice=i)
    for t in [x[0] for x in sql("select relname from pg_class where relnamespace='public'::regnamespace and relkind in('r','v') and has_any_column_privilege('authenticated',oid,'select') order by 1")]:
        if t.startswith('library'): continue
        s,d=p.get(t,'select=*&limit=500')
        if s<300 and d: a['table '+t]=(s,d)
    return a
OTHER={'P':r'Kabir|Om\b|Patil|Zo[eë]|Khan|Rhythm|Joy|Fernandes|मीरा|कबीर|Rao','Q':r'Mira|Tara|Sen\b|Kabir|Zo[eë]|Khan|Rhythm|Joy|Fernandes|मीरा|कबीर|Rao'}
def read(label):
    for l,p in (('P',P),('Q',Q)):
        a=raw(p); say(f'== {label}: family {l}; answers {len(a)}; statuses',sorted({x[0] for x in a.values()}))
        for f in ('get_parent_today_signals','get_parent_announcements','get_parent_teaching_paths'): d=a[f][1]; say('  ',f,a[f][0],sorted((x['batch_name'] for x in d)) if isinstance(d,list) else d)
        say('   attendance',[(x['batch_name']) for f in a if f.startswith('attendance') for x in (a[f][1] or [])] )
        say('   pay notes',[(f[4:],a[f][1].get('note') if isinstance(a[f][1],dict) and 'note' in a[f][1] else a[f][0]) for f in a if f.startswith('pay ')])
        for f,(s,d) in a.items():
            t=json.dumps(d,ensure_ascii=False); h=sorted(set(re.findall(OTHER[l],t)));
            if h: say('   HIT',f,h,t[:300])
        say('   tables answering',[f[6:]+f"={len(d)}" for f,(s,d) in a.items() if f.startswith('table')])
read('all there')
say('coach reads',sorted(x['name'] for x in A.get('batches',f'academy_id=eq.{A.ac}&select=name')[1]))
r=A.rpc('archive_student',target_student=k['Kabir Rao']); say('Kabir leaves',r[0],str(r[1])[:200])
if r[0]>=300: sql(f"update students set archived_at=now() where id='{k['Kabir Rao']}'")
read('Kabir left')
say('Kabir left; message naming him',A.rpc('send_batch_announcement',target_batch=bs['Beginners'],message='Kabir was brilliant today',key_in=nid()),'family Q reads',[x['body'] for x in Q.rpc('get_parent_announcements')[1] if 'Kabir' in x['body']]); say('Kabir left; plan naming him',A.rpc('publish_teaching_path',target_batch=bs['Beginners'],new_stages=[{**PATH[0],'acts':['Kabir leads the warm-up']}]),'family Q reads',[x['stages'][0]['acts'] for x in Q.rpc('get_parent_teaching_paths')[1]])
b2=batch(A,'Leela and friends'); must(A.rpc('add_batch_students',target_academy=A.ac,target_batch=b2,student_ids=[k['Mira Sen'],k['Om Patil']])); cls(A,b2,'-40 min')
an=lambda: [x['batch_name'] for x in P.rpc('get_parent_today_signals')[1]]
say('before Leela joins',an()); say('message before she joins',A.rpc('send_batch_announcement',target_batch=b2,message='Class update: Leela and friends is cancelled.',key_in=nid())[0]); kid(A,'Leela Das',[b2]); say('after Leela joins',an())
say('old message now',[(x['batch_name'],x['body']) for x in P.rpc('get_parent_announcements')[1] if 'Leela' in x['body']])
json.dump({'coach':A.email,'p':P.email,'q':Q.email,'ac':A.ac,'b':bs,'k':k},open(D+'state.json','w'),ensure_ascii=False)
open(D+'api.txt','w').write('\n'.join(OUT))
