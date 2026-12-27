"""Lane RUC (from rtz_seed.py): the list (Priya, Krunal, Esha) typed in English; the coach writes Hindi, Gujarati and Tamil. Owner, invited coach, three families, one child away three times. Local services only."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/ruc/'
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace('rtj-','ruc-').replace('rtf-','ruc-'),new)
K.F.U=W; U=W
def seed(tag):
    O=coach('own'+tag,'Meera Rao'); b=batch(O,'Beginners'); a2=batch(O,'Advanced')
    k={n:kid(O,n,[b]) for n in ('Asha Kulkarni','Rohan Mehta','Mira Shah','Om Patel','Diya Nair','Priya Desai','Krunal Joshi','Esha Rao')}
    for n in ('Kabir Khan','Zubin Vaz','Isha Pillai'): k[n]=kid(O,n,[a2])
    sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'")
    now=cls(O,b,'-20 min'); sql(f"update class_sessions set ends_at=now()+interval '2 hours' where id='{now}'"); cls(O,b,'150 min')
    for d in ('1 day','2 days','3 days','4 days'): cls(O,b,d)
    cls(O,a2,'1 day')
    past=[cls(O,b,f'-{n} days') for n in (2,4,6)]
    for p in past: sql(f"insert into attendance(academy_id,batch_id,session_id,student_id,status) select '{O.ac}','{b}','{p}',id,'absent' from students where id='{k['Rohan Mehta']}'")
    P=parent(O,[(k['Rohan Mehta'],'Rohan')],'pr'+tag); Q=parent(O,[(k['Mira Shah'],'Mira')],'pm'+tag); R=parent(O,[(k['Om Patel'],'Om')],'po'+tag)
    u=W(f'ruc-coa{tag}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')); u.rpc('coach_onboarding_set',p_step='launchpad')
    json.dump({'owner':O.email,'ac':O.ac,'coach':u.email,'pr':P.email,'pm':Q.email,'po':R.email,'kids':k,'b':b,'a':a2},open(D+tag+'.json','w'),ensure_ascii=False)
if __name__=="__main__":
  for t in sys.argv[1:]: seed(t); print(open(D+t+'.json').read())
