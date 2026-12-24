"""Lane RUD, follow-up on 9a43fa247: a family with a child who has an update, two connected ones without, one not connected; a family with nothing; classes at 18:00, 23:30 and 00:20 in India. Local only."""
from rud_seed import *
D='/tmp/claude-0/s/088294314898/scratchpad/rud/r2/'
O=coach('zone','Meera Rao'); b=batch(O,'Beginners'); e=batch(O,'Quiet group')
R=kid(O,'Rohan Mehta',[b]); M=kid(O,'Mira Mehta',[b]); N=kid(O,'Nita Mehta',[e]); sql(f"update enrolments set starts_on=starts_on-30 where academy_id='{O.ac}'")
for t in ('18:00','23:30','00:20'):
    sql(f"insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) select gen_random_uuid(),'{O.ac}','{b}',(d::date+time '{t}') at time zone 'Asia/Kolkata',(d::date+time '{t}') at time zone 'Asia/Kolkata'+interval '25 min','scheduled' from (select generate_series((now() at time zone 'Asia/Kolkata')::date-2,(now() at time zone 'Asia/Kolkata')::date+9,'1 day') d union all select generate_series('2027-03-12'::date,'2027-04-07'::date,'1 day')) x")
P=parent(O,[(R,'Rohan'),(M,'Mira'),(N,'Nita')],'zf'); z=nid(); must(http('POST','/rest/v1/family_children',P.tok,{'id':z,'family_id':P.fam,'name':'Zoya','color':'sun'}))
E_=parent(O,[],'none'); must(http('POST','/rest/v1/family_children',E_.tok,{'id':nid(),'family_id':E_.fam,'name':'Asha','color':'sun'}))
o=nid(); must(O.rpc('save_observation',target_academy=O.ac,target_observation=o,expected_revision=0,target_batch=b,target_session=None,audience_kind='student',recipient_ids=[R],note_text='Kept a steady pace today',desired_status='recorded')); print('update',O.rpc('queue_parent_feedback',target_academy=O.ac,target_observation=o,expected_revision=1,target_request=nid(),selected_students=[R],selected_media=[]))
en=sql(f"select id from enrolments where student_id='{R}'")[0][0]; i=nid(); print('invoice',O.rpc('create_fee_invoice',target_academy=O.ac,target_invoice=i,target_enrolment=en,month_start='2026-12-01',due_date='2026-12-28',expected_fee_paise=100000)[0]); print('paid',O.rpc('record_manual_fee_payment',target_academy=O.ac,target_invoice=i,payment_request=nid(),payment_amount=100000,payment_date='2026-12-24',payment_method='cash',payment_reference=''))
json.dump({'owner':O.email,'ac':O.ac,'b':b,'fam':P.fam,'pr':P.email,'none':E_.email},open(D+'zone.json','w'))
