"""Lane RUD: two open fees with a parent's "I have paid" in the academy of rud_seed.py s3. Local only."""
from rud_seed import *
v=json.load(open(D+'s3.json')); O=W(v['owner']); O.ac=v['ac']; own=sql(f"select id from auth.users where email='{v['owner']}'")[0][0]; pr=sql(f"select id from auth.users where email='{v['pr']}'")[0][0]
print(O.rpc('set_academy_payment_settings',target_academy=O.ac,vpa_in='fictional@upi',payee_in='Fictional Studio')[0])
for n in ('Rohan Mehta','Mira Shah','Om Patel'):
    e=sql(f"select id from enrolments where student_id='{v['kids'][n]}' and batch_id='{v['b']}'")[0][0]; i=nid()
    print(O.rpc('set_fee_plan',target_academy=O.ac,target_batch=v['b'],new_fee_paise=150000,from_day='2026-12-24',plan_request=nid())[0], O.rpc('create_fee_invoice',target_academy=O.ac,target_invoice=i,target_enrolment=e,month_start='2026-12-01',due_date='2026-12-28',expected_fee_paise=150000))
    sql(f"insert into fee_payment_claims(academy_id,invoice_id,claimed_by,request_id) values('{O.ac}','{i}','{pr}',gen_random_uuid())")
