"""Lane RTG: one owner with a connected family, staff, an assistant, a paid and an open invoice, a pause and a planned last day; every time stands at 00:30 or 23:30 in Kolkata."""
from rtg_kit import *
O=coach('d','Meera Rao'); b=batch(O,'Beginners'); k1=kid(O,'Aarav',[b]); k2=kid(O,'Mira',[b]); P=parent(O,[(k1,'Aarav')],'pd')
def staff(n): u=U(f'rtg-{n}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); say(n,u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token'))[0])
staff('sa'); staff('sb'); say(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)[0])
for n in ('aa','ab'):
    u=U(f'rtg-{n}{S}@example.test',True); inv=must(O.rpc('create_assistant_invite',target_academy=O.ac,batch_ids=[b])); say('assistant',u.rpc('redeem_assistant_invite',invite_token=inv.get('token') or inv.get('invite_token') if isinstance(inv,dict) else inv)[0]); O.asst=u.email
E1,L1="2026-12-23T00:30:00+05:30","2026-12-23T23:30:00+05:30"; A=O.ac
def upd(q):
    try: sql(q)
    except Exception as e: say('!!',q[:80],str(e)[:200])
def two(t,col,extra=''): upd(f"with x as (select id,row_number() over(order by id) n from {t} where academy_id='{A}') update {t} t set {col}=case when x.n%2=1 then timestamptz '{E1}' else timestamptz '{L1}' end{extra} from x where x.id=t.id")
two('academy_staff','granted_at')
upd(f"with x as (select id,row_number() over(order by id) n from academy_assistants where academy_id='{A}') update academy_assistants t set expires_at=case when x.n%2=1 then timestamptz '2026-12-30T00:30:00+05:30' else timestamptz '2026-12-30T23:30:00+05:30' end from x where x.id=t.id")
link=sql(f"select id,parent_user_id from parent_coach_links where academy_id='{A}'")[0]
for w,at,who,uid in (('just after midnight',E1,'parent',link[1]),('late at night',L1,'coach',O.id)): upd(f"insert into family_messages(link_id,academy_id,sender,sender_user,body,created_at) values('{link[0]}','{A}','{who}','{uid}','Sent {w}','{at}')")
for k in (k1,k2):
    e=sql(f"select id from enrolments where student_id='{k}'")[0][0]; i=nid(); say(O.rpc('create_fee_invoice',target_academy=A,target_invoice=i,target_enrolment=e,month_start='2026-12-01',due_date='2026-12-28',expected_fee_paise=100000)[0]); 
    for x in (1,2): say(O.rpc('record_manual_fee_payment',target_academy=A,target_invoice=i,payment_request=nid(),payment_amount=20000,payment_date='2026-12-22',payment_method='cash',payment_reference='')[0])
two('fee_payments','recorded_at',', paid_on=null')
cls(O,b,'1 day'); 
upd(f"update class_sessions set starts_at='2026-12-25T00:30:00+05:30', ends_at='2026-12-25T01:30:00+05:30' where academy_id='{A}'"); cls(O,b,'1 day'); upd(f"update class_sessions set starts_at='2026-12-25T23:15:00+05:30', ends_at='2026-12-25T23:59:00+05:30' where academy_id='{A}' and starts_at<>'2026-12-25T00:30:00+05:30'")
upd(f"update students set created_at='{E1}' where id='{k1}'"); upd(f"update students set created_at='{L1}' where id='{k2}'"); upd(f"update enrolments set starts_on='2026-12-20' where student_id='{k1}'")
json.dump({'o':O.email,'ac':A,'asst':O.asst,'p':P.email},open(D+'dates.json','w')); print(sql(f"select timezone from academies where id='{A}'"))
