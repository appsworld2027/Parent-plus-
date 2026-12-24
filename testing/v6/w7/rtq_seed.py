"""Lane RTQ: one academy with owner, coach, administrator, assistant, parents, and a second academy. Local services only."""
from rtq_kit import *
O=coach('own','Meera Rao'); b=batch(O,'Beginners'); a2=batch(O,'Advanced'); K={n:kid(O,n,[b]) for n in ('Mira Sen','Kabir Das','Zoya Ali','Dev Nair','Ira Bose','Om Patil','Tara Roy','Neel Jain')}
for d in (3,2,1):
    s=cls(O,b,f'-{d} days'); sql(f"update class_sessions set status='completed' where id='{s}'")
    sql(f"insert into attendance(academy_id,session_id,student_id,batch_id,status) select '{O.ac}','{s}',student_id,'{b}','present' from enrolments where batch_id='{b}'")
sql(f"update enrolments set starts_on=starts_on-10 where academy_id='{O.ac}'")
now=cls(O,b,'-20 min'); sql(f"update class_sessions set ends_at=now()+interval '3 hours' where id='{now}'"); cls(O,b,'1 day'); cls(O,a2,'1 day')
must(O.rpc('set_fee_plan',target_academy=O.ac,target_batch=b,new_fee_paise=150000,from_day=sql("select (now() at time zone 'Asia/Kolkata')::date")[0][0],plan_request=nid()))
e=sql(f"select id from enrolments where batch_id='{b}' and student_id='{K['Kabir Das']}'")[0][0]; i=nid(); print('invoice',O.rpc('create_fee_invoice',target_academy=O.ac,target_invoice=i,target_enrolment=e,month_start='2026-12-01',due_date='2026-12-28',expected_fee_paise=150000)[0]); print(O.rpc('record_manual_fee_payment',target_academy=O.ac,target_invoice=i,payment_request=nid(),payment_amount=50000,payment_date='2026-12-23',payment_method='cash',payment_reference='')[0])
P=parent(O,[(K['Mira Sen'],'Mira')],'pm'); Q=parent(O,[(K['Kabir Das'],'Kabir')],'pk')
def staff(n):
    u=W(f'rtq-{n}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); print(n,u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token'))[0]); return u
c=staff('coa'); a=staff('adm'); sql(f"update academy_staff set role='admin' where user_id='{a.id}'")
u=W(f'rtq-ass{S}@example.test',True); inv=must(O.rpc('create_assistant_invite',target_academy=O.ac,batch_ids=[b])); print('assistant',u.rpc('redeem_assistant_invite',invite_token=inv.get('token') or inv.get('invite_token') if isinstance(inv,dict) else inv)[0])
o2=coach('oth','Bela Sen'); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); g1=W(f'rtq-inv{S}@example.test',True)
for x in (c,a,g1): x.rpc('coach_onboarding_set',p_step='launchpad')
json.dump({'owner':O.email,'ac':O.ac,'coach':c.email,'admin':a.email,'assistant':u.email,'parent':P.email,'parent2':Q.email,'other':o2.email,'otherac':o2.ac,'invited':g1.email,'invite':inv.get('token') or inv.get('invite_token'),'kids':K,'b':b,'a':a2,'now':now},open(D+'main.json','w')); print(open(D+'main.json').read()[:900])
