"""Lane RTL: who may call the new functions of 1835, 1840, 1850, 1980, 1995, 1996, 1997, 3020 and the safety card, and what they get. Expected first: owner and own staff only; a second academy, a parent, an invited (not yet joined) coach and a guest get nothing of this academy."""
import threading
from rtl_kit import *
v=json.load(open(D+'main.json')); u={n:login(v[n]) for n in ('owner','coach','admin','assistant','parent','other','invited')}; u['guest']=Anon(); b,ac,now,kd=v['b'],v['ac'],v['now'],v['kids']; m=kd['Mira Sen']; day=sql("select (now() at time zone 'Asia/Kolkata')::date")[0][0]
must(u['owner'].rpc('save_class_ages',target_batch=b,new_band=sql("select pg_get_constraintdef(oid) from pg_constraint where conrelid='public.class_ages'::regclass and contype='c'")[0][0].split("'")[1]))
say('ages stored',sql(f"select * from class_ages where batch_id='{b}'"))
def sh(r): t=json.dumps(r[1],ensure_ascii=False); return f'{r[0]} {t[:150]}'
C=[('class_teaching',dict(target_academy=ac)),('coach_reminder_inputs',dict(target_academy=ac)),('push_targets',dict(target_batch=b)),('announcement_audience',dict(target_batch=b)),('get_parent_announcements',{}),('get_parent_today_signals',{}),('v6_invited_classes',dict(p_token='0'*64)),('v6_invited_classes',dict(p_token=v['invite'])),('library_course_sync',dict(p_course={'id':'course:rtl','title':'x'})),('get_student_safety_card',dict(target_student=m)),('get_shared_page_batches',dict(p_token=ac)),('v6_page_extra',dict(p_ref=ac)),('coach_saved_item_mark',dict(item='idea-x',new_state='aside',on_date=day)),('v6_academy_members',dict(p_academy=ac)),('v6_waiting_for_owner',dict(target_academy=ac)),('v6_given_back',dict(target_academy=ac)),('v6_role_requests',dict(p_academy=ac))]
for f,a in C:
    for n in u: say(f,'(real invitation)' if a.get('p_token')==v['invite'] else '','|',n,'|',sh(u[n].rpc(f,**a)))
say('--- tables')
for t in ('class_ages','student_safety_cards','enrolment_pauses','enrolments','students','class_kit','class_teaching'):
    for n in ('admin','coach','assistant','parent','other','invited','guest'):
        r=u[n].get(t,f'academy_id=eq.{ac}&select=*&limit=50'); say(t,'|',n,'|',r[0],len(r[1]) if isinstance(r[1],list) else str((r[1] or {}).get('message'))[:80])
say('--- writes nobody else may do')
W=[('save_class_ages',dict(target_batch=b,new_band='6-8')),('add_batch_students',dict(target_academy=ac,target_batch=b,student_ids=[kd['Kabir Das']])),('send_batch_announcement',dict(target_batch=b,message='Bring water',key_in=nid())),('send_parent_signal',dict(target_session=now,target_student=kd['Om Patil'],signal='running_late')),('request_makeup',dict(target_session=now,target_student=kd['Om Patil'])),('offer_makeup',dict(target_session=now,target_student=kd['Om Patil'],proposed_in='Sat 5')),('save_safety_card_checked',dict(target_student=m,contact_text='Hacked',pickup_text='H',was_contact=None,was_pickup=None)),('save_student_safety_card',dict(target_student=m,contact_text='Hacked',pickup_text='H'))]
for f,a in W:
    for n in ('admin','assistant','parent','other','invited','guest'): say(f,'|',n,'|',sh(u[n].rpc(f,**a)))
say('card after',sql(f"select emergency_contact,pickup from student_safety_cards where student_id='{m}'"),'Kabir',sql(f"select ends_on from enrolments where student_id='{kd['Kabir Das']}'"))
say('--- two first cards at one moment, 20 times')
bad=0; k=kd['Tara Roy']; o=u['owner']
for i in range(20):
    sql(f"delete from student_safety_cards where student_id='{k}'"); r=[None,None]
    if i%2: sql(f"insert into student_safety_cards(student_id,academy_id,emergency_contact,pickup,updated_by) values('{k}','{ac}','C','P','{o.id}')")
    def go(j): r[j]=o.rpc('save_safety_card_checked',target_student=k,contact_text=f'N{j}',pickup_text=f'P{j}',was_contact='C' if i%2 else None,was_pickup='P' if i%2 else None)[0]
    t=[threading.Thread(target=go,args=(j,)) for j in (0,1)]; [x.start() for x in t]; [x.join() for x in t]
    if sorted(x<300 for x in r)!=[False,True]: bad+=1
say('pairs not ended as one saved, one refused:',bad); say('older app over a changed card',sh(o.rpc('save_student_safety_card',target_student=k,contact_text='OLD',pickup_text='OLD')),sql(f"select emergency_contact from student_safety_cards where student_id='{k}'"))
save('priv.txt')
