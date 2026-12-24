"""Lane RTC: who may change a child's classes and read or write the safety card, with each person's own token. Local services only."""
import json
from priv_api import U, Anon, sql, nid
st=json.load(open('/tmp/claude-0/s/088294314898/scratchpad/rtc/state.json')); A=st['ac']; OUT=[]
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t)
q=lambda t: sql(t)[0][0]
own=U(st['owner']); who=[('owner',own),('coach',U(st['nehaMail'])),('administrator',U(st['rahulMail'])),('assistant',U(st['asstMail'])),('parent',U(st['parent'])),('other owner',U(f"rtc-oth{nid()[:8]}@example.test",True)),('signed out',Anon())]
b=q(f"select id from batches where academy_id='{A}' and name='Beginners'"); ad=q(f"select id from batches where academy_id='{A}' and name='Advanced'"); mira=q(f"select id from students where academy_id='{A}' and name='Mira S'"); s=q(f"select id from students where academy_id='{A}' and name='Aarav'")
state=lambda: sql(f"select count(*),max(coalesce(ends_on::text,'-')),(select count(*) from enrolment_pauses p join enrolments x on x.id=p.enrolment_id where x.student_id='{s}') from enrolments where student_id='{s}'")
say('enrolment of Aarav before',state())
for n,u in who[1:]:
    say(n,'end',u.rpc('end_enrolment',target_student=s,target_batch=b,end_date='2026-12-24')[0],'pause',u.rpc('pause_enrolment',target_student=s,target_batch=b,from_day=None,until_day=None)[0],'resume',u.rpc('resume_enrolment',target_student=s,target_batch=b)[0],'add',u.rpc('add_batch_students',target_academy=A,target_batch=ad,student_ids=[s])[0])
say('after',state())
for kid,c in ((s,'Aarav'),(mira,'Mira S')): say('owner writes card for',c,own.rpc('save_student_safety_card',target_student=kid,contact_text='Aunt Test 90000 00001',pickup_text='Only the aunt PICKWORD')[0], own.rpc('save_student_safety_note',target_student=kid,note_text='NOTEWORD nuts')[0])
for n,u in who:
    r=u.rpc('get_student_safety_card',target_student=mira); w=u.rpc('save_student_safety_card',target_student=mira,contact_text='Changed by '+n,pickup_text='') if n!='owner' else ('-',)
    rows=lambda t:(lambda x: len(x[1]) if isinstance(x[1],list) else x[0])(u.get(t,f'academy_id=eq.{A}'))
    say(n,'reads card',r[0],json.dumps(r[1])[:80],'| writes',w[0],'| cards rows',rows('student_safety_cards'),'| notes rows',rows('student_safety_notes'),'| flags',str(u.rpc('student_safety_flags',target_academy=A))[:110])
say('card now',sql(f"select emergency_contact,pickup from student_safety_cards where student_id='{mira}'"))
for f in ('get_parent_feedback','list_parent_fee_invoices','get_parent_announcements'):
    r=who[4][1].rpc(f); say('parent',f,r[0],'card words in answer:',any(x in json.dumps(r[1]) for x in('PICKWORD','NOTEWORD','90000')))
open('/tmp/claude-0/s/088294314898/scratchpad/rtc/api.txt','w').write('\n'.join(OUT))
