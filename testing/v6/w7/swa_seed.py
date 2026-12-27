"""Lane SWA (QA-DEF-13781, enquiries): owner, invited coach of one class, one connected family, two classes; every child typed in English. Local services only."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/w7/swa/'
class W(V):
    def __init__(s,email,new=False): super().__init__(re.sub(r'^rt[jf]-','swa-',email),new)
K.F.U=W; U=W
def staff(O,b,n):
    u=W(f'swa-{n}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')); u.rpc('coach_onboarding_set',p_step='launchpad'); return u
O=coach('own','Meera Rao'); b=batch(O,'Beginners'); a2=batch(O,'Advanced')
k={n:kid(O,n,[b]) for n in ('Balwinder','Meera','Justin')}
for n in ('Kabir','Zubin'): k[n]=kid(O,n,[a2])
sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'")
for x,d in ((b,'70 min'),(b,'1 day'),(b,'2 days'),(b,'3 days'),(a2,'2 days 1 hour')): cls(O,x,d)
P=parent(O,[(k['Meera'],'Meera')],'pm'); c=staff(O,b,'coa')
json.dump({'owner':O.email,'ac':O.ac,'coach':c.email,'pm':P.email,'kids':k,'b':b,'a':a2},open(D+'main.json','w'),ensure_ascii=False); print(open(D+'main.json').read())
sql(f"begin; select set_config('request.jwt.claims',json_build_object('sub','{O.id}','role','authenticated')::text,true); set local role authenticated; select v6_save_child_spelling('{k['Balwinder']}','Balwinder','devanagari','बल्लू'); commit")
sql(f"update students set archived_at=now() where id='{k['Zubin']}'")
draft(O); publish(O)
for who,child,note in (('Priya','Aarav','Is there a trial class?'),('Anita','Justin','May my child come on Saturday?'),('Sunita','Riya','The mother of Kabir told me about you')):
    sql(f"insert into visitor_requests(coach_user_id,child_name,parent_first_name,guardian_phone,note,child_age) values('{O.id}','{child}','{who}','9000000001','{note}',7)")
