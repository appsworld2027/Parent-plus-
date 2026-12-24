"""Lane RTC: the safety words and a removed coach; the public page; every other table of the local database."""
import json
from priv_api import U, Anon, sql, nid, must
st=json.load(open('/tmp/claude-0/s/088294314898/scratchpad/rtc/state.json')); A=st['ac']; OUT=[]
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t)
own=U(st['owner']); neha=U(st['nehaMail']); g=Anon(); W=('PICKWORD','NOTEWORD','90000 0')
kid=sql(f"select s.id from students s join enrolments e on e.student_id=s.id join batches b on b.id=e.batch_id where s.academy_id='{A}' and s.name='Dev' and b.name='Beginners'")[0][0]
sql(f"update enrolments set ends_on=null where student_id='{kid}'")
say('owner writes',own.rpc('save_student_safety_card',target_student=kid,contact_text='Aunt 90000 00009',pickup_text='PICKWORD')[0],own.rpc('save_student_safety_note',target_student=kid,note_text='NOTEWORD nuts')[0])
def reads(u): 
    n=u.get('student_safety_notes',f'academy_id=eq.{A}')[1]; c=u.get('student_safety_cards',f'academy_id=eq.{A}')[1]
    return f"card {u.rpc('get_student_safety_card',target_student=kid)[0]} card rows {len(c) if isinstance(c,list) else c.get('code')} note rows {len(n) if isinstance(n,list) else n.get('code')} flags {u.rpc('student_safety_flags',target_academy=A)[0]} students {len(u.get('students',f'academy_id=eq.{A}')[1])}"
say('coach before removal:',reads(neha))
sid=sql(f"select s.user_id from academy_staff s where s.academy_id='{A}' and s.user_id='{neha.id}'")[0][0]
fn=sql("select p.proname||'('||pg_get_function_arguments(p.oid)||')' from pg_proc p where pronamespace='public'::regnamespace and proname ~ 'remove.*staff|staff.*remove|end_staff|revoke_staff'"); say('removal functions',fn)
OUT_REF=must(own.rpc('get_my_coach_page')) if own.rpc('get_my_coach_page')[0]==200 else None
if not OUT_REF: own.rpc('ensure_coach_page_draft',p_activity='Drawing',p_about='',p_age_group='',p_area='',p_price_note=''); OUT_REF=must(own.rpc('get_my_coach_page'))
pub=own.rpc('publish_coach_page'); say('publish',pub[0]); ref=pub[1]['token']; say('REF',ref); st['ref']=ref; json.dump(st,open('/tmp/claude-0/s/088294314898/scratchpad/rtc/state.json','w'),indent=1)
for f,k in (('public_coach_page_v2','p_ref'),('v6_page_extra','p_ref'),('get_shared_coach_faq_by_ref','p_ref'),('get_page_batches_by_ref','p_ref'),('get_shared_coach_page','p_token')):
    r=g.rpc(f,**{k:ref}); t=json.dumps(r[1],ensure_ascii=False); say('public',f,r[0],'safety words',any(w in t for w in W),'child names',any(n in t for n in('Dev','Mira','Aarav')),t[:200])
hits=[]
for t,c in sql("select table_schema||'.'||quote_ident(table_name),quote_ident(column_name) from information_schema.columns where table_schema in ('public','coach_private') and data_type in ('text','jsonb','ARRAY','character varying') and table_name in (select table_name from information_schema.tables where table_type='BASE TABLE')"):
    try: n=sql(f"select count(*) from {t} where {c}::text ~ 'PICKWORD|NOTEWORD|90000 0000'")[0][0]
    except RuntimeError as e: continue
    if n!='0': hits.append(f'{t}.{c}={n}')
say('tables that hold the words:',hits)
import os
if os.environ.get('REMOVE'):
    r=sql(f"select id from academy_staff where academy_id='{A}' and user_id='{neha.id}'")[0][0]; say('owner removes the coach',own.rpc('revoke_staff_role',target_id=r)); say('the same coach, same token, right after:',reads(neha)); say('and signed in again:',reads(U(st['nehaMail'])))
open('/tmp/claude-0/s/088294314898/scratchpad/rtc/api2.txt','w').write('\n'.join(OUT))
