"""Lane RTC: past classes with attendance, a fee with a payment and an approved update for the academy of rtc-1. Local database only."""
import json
from priv_api import U, sql, nid, must
st=json.load(open('/tmp/claude-0/s/088294314898/scratchpad/rtc/state.json')); A=st['ac']; o=U(st['owner'])
b=sql(f"select id from batches where academy_id='{A}' and name='Beginners'")[0][0]
for d in (3,2,1):
    s=nid(); src=sql(f"select id from class_sessions where batch_id='{b}' limit 1")[0][0]
    sql(f"insert into class_sessions select (jsonb_populate_record(c,jsonb_build_object('id','{s}','status','completed','starts_at',now()-interval '{d} days 2 hours','ends_at',now()-interval '{d} days 1 hours'))).* from class_sessions c where id='{src}'")
    if d>1: sql(f"insert into attendance(academy_id,session_id,student_id,batch_id,status) select '{A}','{s}',e.student_id,'{b}','present' from enrolments e where e.batch_id='{b}'")
print('plan',o.rpc('set_fee_plan',target_academy=A,target_batch=b,new_fee_paise=150000,from_day='2026-12-24',plan_request=nid()))
for n in ('Mira S','Kabir','Zoya'):
    e=sql(f"select e.id from enrolments e join students s on s.id=e.student_id where e.batch_id='{b}' and s.name='{n}'")[0][0]; i=nid()
    print(n,o.rpc('create_fee_invoice',target_academy=A,target_invoice=i,target_enrolment=e,month_start='2026-12-01',due_date='2026-12-28',expected_fee_paise=150000)[0:2])
    if n!='Zoya': print(o.rpc('record_manual_fee_payment',target_academy=A,target_invoice=i,payment_request=nid(),payment_amount=50000,payment_date='2026-12-23',payment_method='cash',payment_reference='')[0])
